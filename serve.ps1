<#
  CashBook local server
  ---------------------
  Serves this folder over http://localhost:<port> with no dependencies.
  Service workers (offline support, install prompt) need http://localhost
  rather than file://, which is why this little server exists.

  Usage:
    powershell -ExecutionPolicy Bypass -File .\serve.ps1
    powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080 -Open
#>
param(
  [int]$Port = 5173,
  [switch]$Open
)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))

$mime = @{
  '.html'        = 'text/html; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.js'          = 'text/javascript; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg'         = 'image/svg+xml'
  '.png'         = 'image/png'
  '.ico'         = 'image/x-icon'
  '.woff2'       = 'font/woff2'
  '.txt'         = 'text/plain; charset=utf-8'
  '.md'          = 'text/markdown; charset=utf-8'
}

function Send-Response {
  param($Stream, [int]$Status, [string]$StatusText, [string]$ContentType, [byte[]]$Body, [bool]$HeadOnly)
  $header = "HTTP/1.1 $Status $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if (-not $HeadOnly -and $Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
  $Stream.Flush()
}

$listener = $null
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  try {
    $candidate = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    $candidate.Start()
    $listener = $candidate
    break
  } catch {
    $listener = $null
    $Port++
  }
}
if (-not $listener) {
  Write-Host 'CashBook could not find a free local port to listen on.' -ForegroundColor Red
  exit 1
}

$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  CashBook is running' -ForegroundColor Green
Write-Host "  $url" -ForegroundColor Cyan
Write-Host '  Press Ctrl+C in this window to stop the server.'
Write-Host ''
if ($Open) { try { Start-Process $url } catch { Write-Host "Open $url in your browser." } }

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 2500
      $client.SendTimeout = 8000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { $client.Close(); continue }
      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) { break }
      }

      $parts = $requestLine.Split(' ')
      $method = $parts[0].ToUpperInvariant()
      $target = if ($parts.Length -gt 1) { $parts[1] } else { '/' }
      $headOnly = ($method -eq 'HEAD')

      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Method not allowed')
        Send-Response $stream 405 'Method Not Allowed' 'text/plain; charset=utf-8' $body $false
        $client.Close(); continue
      }

      if ($target -match '^https?://') {
        try { $target = ([System.Uri]$target).AbsolutePath } catch { $target = '/' }
      }
      $pathOnly = ($target -split '\?')[0]
      $decoded = $pathOnly
      try { $decoded = [System.Uri]::UnescapeDataString($pathOnly) } catch { }
      $rel = $decoded.TrimStart('/')
      if ($rel -eq '') { $rel = 'index.html' }
      if ($rel.EndsWith('/')) { $rel = $rel + 'index.html' }
      $rel = $rel -replace '/', '\'

      $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
      $inRoot = $full.StartsWith($root + '\', [System.StringComparison]::OrdinalIgnoreCase) -or ($full.Equals($root, [System.StringComparison]::OrdinalIgnoreCase))

      if (-not $inRoot) {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Forbidden')
        Send-Response $stream 403 'Forbidden' 'text/plain; charset=utf-8' $body $headOnly
      } elseif (-not [System.IO.File]::Exists($full)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not found: $($decoded)")
        Send-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' $body $headOnly
      } else {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $type = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
        $body = [System.IO.File]::ReadAllBytes($full)
        Send-Response $stream 200 'OK' $type $body $headOnly
      }
    } catch {
      # Browsers open speculative connections that send nothing; just drop them quietly.
    } finally {
      try { $client.Close() } catch { }
    }
  }
} finally {
  try { $listener.Stop() } catch { }
  Write-Host ''
  Write-Host '  CashBook server stopped.' -ForegroundColor DarkGray
}
