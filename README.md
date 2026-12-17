# Ledger — eBay Sales Tracker

A mobile-friendly, black-and-gold family resale dashboard. Google Sheets remains the source of truth, so the existing email-triggered sales sync doesn't need to change.

## Quick preview (no account credentials needed)

Requires Node.js 20 or newer. No npm dependencies.

```sh
npm test
npm run preview
```

Open http://127.0.0.1:4173/?demo=1. All demo records are fictional. Demo edits are saved only in your browser.

## Connect the live app on Netlify

1. Import this GitHub repository into Netlify when you are ready to deploy. The repository includes `netlify.toml`; the publish folder is `public`, with no build command.
2. In Google Cloud Console, create/select a Google Cloud project, enable the **Google Sheets API**, and configure an OAuth consent screen. Use External audience for personal Gmail accounts. Add your two authorized Gmail accounts as test users if your app is in testing.
3. Create a **Web application** OAuth client. Add the exact authorized redirect URI: `https://YOUR-SITE.netlify.app/api/callback` (or your actual custom domain).
4. In Netlify's environment variables, configure the following values privately. Do not put these in GitHub or the frontend:

| Variable | Value |
|---|---|
| `APP_ORIGIN` | Your exact HTTPS site origin, without a trailing slash |
| `GOOGLE_CLIENT_ID` | Google Web OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google Web OAuth client secret |
| `GOOGLE_SHEET_ID` | Existing spreadsheet ID (between /d/ and /edit in its URL) |
| `ALLOWED_EMAILS` | Your two authorized Google email addresses, comma-separated |
| `SESSION_SECRET` | Random secret of at least 32 characters, e.g. output of `openssl rand -hex 32` |

5. Ensure both email addresses have Editor permission on your existing spreadsheet. Sign in with Google and authorize Sheets access. This version uses each user's Google authorization rather than a service-account key. If Google OAuth is in test mode, test users may have to sign in again after seven days. The API rejects anyone not on the server-side allowlist.
6. Deploy once the required configuration is in place. Verify the dashboard against the actual spreadsheet and test edits on a nonessential order.

## Features

- Overview, owner-specific views, order search and status/owner filters.
- Edit order ownership, item acquisition costs, delivery status/date, and notes.
- Log owner payouts and additional expenses separately from eBay payouts.
- Refreshes on request, when the page becomes visible, and once per minute while open (no background polling if the page is hidden).
- Signed-in sessions use encrypted, HttpOnly, Secure cookies. Google access is limited in the code to the configured sheet. Input is validated, writes target specific cells, and Google Sheets values are written in RAW mode. No buyer personal data is loaded.
- Live access fails closed until configured. No genuine sales data or credentials are committed to this repository.

## Required sheet schema

The app expects the existing tabs `Orders & Tracking` (columns A:Y), `Payouts & Expenses` (A:G), and `Dashboard` (A25:B29 for the historical balance snapshot). Exact order and transaction headers are checked before edits. Keep the same headers and existing formulas; don't sort the source sheet simultaneously with an edit.

Owner values: Me (primary seller), Dad, Shared, or blank. Shared amounts are not automatically split.

Net proceeds are recorded order credits minus known label costs and ad fees plus received refunds. Pending refunds are not cash. Unknown proceeds remain blank, and account balances on the dashboard are historical snapshots, not a live eBay balance. Owner payments are records only, not money transfers.

Direct eBay API integration is not included yet. The existing email-based sync remains responsible for incoming sales and label updates.
