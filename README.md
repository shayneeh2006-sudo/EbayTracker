# Ledger — eBay Sales Tracker

A mobile-friendly, black-and-gold family resale dashboard. Google Sheets remains the source of truth, so the existing email-triggered sales sync doesn't need to change.

## Quick preview (no account credentials needed)

Requires Node.js 20 or newer. No npm dependencies.

```sh
npm test
npm run preview
```

Open http://127.0.0.1:4173/?demo=1. All demo records are fictional. Demo edits are saved only in your browser.

## Connect the live app on Netlify (no Google login on the website)

The dashboard has one shared access password. Both family members can use it on any device; their browser retains a secure session for 30 days. Google authorization is needed once by the spreadsheet owner, not by every dashboard user. The existing email automation can continue updating the original spreadsheet.

### 1. Deploy a private Google Sheets bridge

1. Open [Google Apps Script](https://script.google.com/) as the spreadsheet owner and create a **New project**. Paste the contents of [google-apps-script/Code.gs](google-apps-script/Code.gs) into the editor.
2. In the editor, click **Services +**, choose **Google Sheets API**, and click Add. If using a custom Cloud project, also enable the Sheets API there.
3. Open Project Settings → Script properties. Add `SHEET_ID` (the original spreadsheet ID between /d/ and /edit in its URL) and `BRIDGE_SECRET` (a newly generated random secret of at least 32 characters; e.g. output of `openssl rand -hex 32`). Keep both out of the repository.
4. Deploy → New deployment → Web app. Choose **Execute as: Me** and **Who has access: Anyone**. Authorize Google once, then copy the web app URL ending in `/exec`. The bridge rejects unsigned requests before reading any data. Never share its secret or make the Spreadsheet public.

### 2. Set the Netlify environment variables

In your existing project, open **Project configuration → Environment variables**. Add these values for production, with Functions scope (or all scopes if Functions cannot be selected), and mark secrets as secret. Do not commit them to this repository.

| Variable | Value |
|---|---|
| `APP_ORIGIN` | Exact HTTPS site origin, no trailing slash |
| `TRACKER_PASSWORD` | Your chosen strong shared password (12 characters minimum; use a longer random password) |
| `SESSION_SECRET` | Independent random secret at least 32 characters |
| `SHEETS_BRIDGE_URL` | Your Apps Script web app URL ending in /exec |
| `SHEETS_BRIDGE_SECRET` | Exact same random secret as BRIDGE_SECRET in Apps Script |

Old GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_SHEET_ID and ALLOWED_EMAILS variables are no longer needed. Remove them if unused. Deploy once after the settings are saved; environment values are captured per deploy. Enter the shared password on the website to access the live dashboard. Changing the password invalidates previous sessions.

Before connecting the Sheets bridge, the production dashboard can display an authenticated, read-only import from a compressed JSON snapshot in the private production-only TRACKER_SNAPSHOT_PROD environment variable. The snapshot contains actual imported orders, transactions and a dated balance snapshot. Live tracking, automatic refresh and shared editing are not available in snapshot mode; the Sheets bridge takes precedence when connected. No customer names, private sale records or credentials are committed in this repository.

Shipment refreshes reconcile by existing eBay order ID rather than by shipping label. A manifest without a carrier acceptance scan is recorded as `Label created`, with the original manifest status noted. Imported shipment changes do not imply that a payout was released; historical balance and payout records retain their own dates and evidence.

## Features

- Overview, owner-specific views, order search and status/owner filters.
- Edit order ownership, item acquisition costs, delivery status/date, and notes.
- Log owner payouts and additional expenses separately from eBay payouts.
- Refreshes on request, when the page becomes visible, and once per minute while open (no background polling if the page is hidden).
- Signed-in sessions use encrypted, HttpOnly, Secure cookies. The bridge verifies HMAC signatures, timestamps and replay nonces; Google access is limited in the code to the configured sheet. Input is validated, writes target specific cells, and Google Sheets values are written in RAW mode. No buyer personal data is loaded.
- Live access fails closed until configured. No genuine sales data or credentials are committed to this repository.

## Required sheet schema

The app expects the existing tabs `Orders & Tracking` (columns A:Y), `Payouts & Expenses` (A:G), and `Dashboard` (A25:B29 for the historical balance snapshot). Exact order and transaction headers are checked before edits. Keep the same headers and existing formulas; don't sort the source sheet simultaneously with an edit.

Owner values: Me (primary seller), Dad, Shared, or blank. Shared amounts are not automatically split.

Net proceeds are recorded order credits minus known label costs and ad fees plus received refunds. Pending refunds are not cash. Unknown proceeds remain blank, and account balances on the dashboard are historical snapshots, not a live eBay balance. Owner payments are records only, not money transfers.

Direct eBay API integration is not included yet. The existing email-based sync remains responsible for incoming sales and label updates.
