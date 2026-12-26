@echo off
setlocal
set "PORT=%~1"
if "%PORT%"=="" set "PORT=5173"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port %PORT% -Open
