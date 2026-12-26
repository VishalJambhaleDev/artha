# CashBook — Personal Ledger

A private, local-first personal finance tracker for the browser. Log expenses and income, plan monthly budgets, manage accounts and transfers, and read clear reports — all without an account, a server, or a build step.

Everything is plain HTML, CSS and JavaScript. Your data stays in this browser's `localStorage`.

## Run it

**Windows (easiest):** double-click `start.cmd`. It starts a tiny local server and opens `http://localhost:5173/` in your default browser.

**Manually (any OS with PowerShell):**

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 5173 -Open
```

The server binds to `localhost` only and serves this folder. Press `Ctrl+C` in that window to stop it.

> You can also open `index.html` directly from the file system. The app works, but browsers only allow service workers (offline mode and the install prompt) over `http://localhost` or `https://`, so use the local server to get the full PWA experience.

### Install as an app

While running on `localhost` (or any HTTPS host), Chrome or Edge shows an install icon in the address bar. Installing adds CashBook to your Start menu / Dock and runs it in its own window. On a phone, deploy the folder to any HTTPS static host and use **Add to Home Screen**.

## What's inside

| Area | What you can do |
| --- | --- |
| **Overview** | Total balance with a 6-month sparkline, this month's income, expenses and net saved, budget snapshot, cash-flow chart, spending donut, recent transactions and account balances. |
| **Transactions** | Add, edit and delete expenses, income and transfers. Filter by type, search notes/categories/accounts, and browse grouped-by-day history for any month. |
| **Budgets** | Set a recurring monthly limit per expense category. See progress bars, remaining amounts, over-budget warnings, daily spend hints and a list of spending not yet covered by a budget. |
| **Accounts** | Checking, savings, cash, credit card and investment accounts with live balances, net worth, assets vs. liabilities, and transfers between accounts. |
| **Reports** | Income, expenses, net saved and savings rate versus the previous month; six-month cash-flow chart; category donut; ranked spending; automatic insights (biggest expense, top category, budget status, no-spend days). |
| **Settings** | Name, display currency (24 currencies via `Intl`), light / dark / system theme, JSON export, JSON import, demo data reset, and "Start fresh". |

### How the numbers work

- **Account balance** = starting balance + income − expenses − outgoing transfers + incoming transfers.
- **Transfers** move money between two of your own accounts. They never count as income or spending, and never change your total balance.
- **Total balance / net worth** is the sum of all account balances (negative credit card or loan balances reduce it).
- **Budgets** repeat every month. "Spent" is the total of expenses in that category during the selected month; editing a limit changes it for every month.
- The **month picker** on Overview, Transactions, Budgets and Reports changes which month you are looking at. Click the month label to jump back to the current month.

## Your data

- Stored under the `cashbook.state.v1` key in this browser's `localStorage`.
- Nothing is sent anywhere. There is no analytics, no account system and no network request after the app has loaded.
- **Export backup** downloads a JSON file with your profile, settings, accounts, categories, budgets and every transaction.
- **Import backup** validates a CashBook backup file and replaces the current ledger after confirmation.
- **Reset demo data** reloads the sample ledger (profile "Alex Morgan", USD, four accounts, eight budgets and six months of deterministic sample transactions generated relative to today's month).
- **Start fresh** deletes everything and leaves one empty account.
- Clearing this site's data in your browser also clears your ledger — export a backup from time to time.

### Offline support

`sw.js` precaches the app shell (HTML, CSS, JS, fonts, icons, manifest). On a second visit, or once the service worker has activated, CashBook opens and works with no network at all. The service worker only registers on `localhost`, `127.0.0.1` or HTTPS.

## Project structure

```
CashBook/
├─ index.html              App shell + mount points
├─ styles.css              Design tokens, light/dark themes, components, responsive layout
├─ app.js                  All application logic (state, rendering, actions, PWA)
├─ sw.js                   Service worker (offline cache)
├─ manifest.webmanifest    PWA metadata
├─ serve.ps1               Zero-dependency local static server (TcpListener)
├─ start.cmd               Windows one-click launcher
└─ assets/
   ├─ fonts/               Self-hosted Plus Jakarta Sans & Fraunces (WOFF2)
   └─ icons/               SVG logo and generated PNG app icons (192, 512, maskable)
```

- No dependencies, no build step, no framework. Edit a file and refresh.
- Routing uses hashes: `#/overview`, `#/transactions`, `#/budgets`, `#/accounts`, `#/reports`, `#/settings`.
- User-entered text (notes, names) is HTML-escaped on render, and imported backups are sanitised and validated before use.

## Browser support

Tested in current Chrome and Edge on desktop and mobile viewports. Uses modern CSS (`color-mix`, `:has`-free selectors, container-less responsive grids) and ES2020 JavaScript, so any recent evergreen browser works. Light, dark and system themes are supported throughout.

## Good to know

- Data is per browser and per device; there is no sync between devices. Use Export/Import to move it.
- Demo transactions are generated relative to the current month, so the dashboard is populated as soon as you open it. Use **Start fresh** in Settings for a clean empty ledger.
- The sample data includes occasional travel and education spending; those categories have no budget by default, so they show up under "Not in your plan yet" on the Budgets page.
