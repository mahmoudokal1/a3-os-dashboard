# A³ OS — Glass Intelligence Dashboard

Private React/Vite dashboard for A³ JEANS. The browser never receives Shopify credentials or the Apps Script signing secret.

## Architecture

1. Shopify synchronizes into Google Sheets through the existing Apps Script project.
2. `A3_OS_API.gs` exposes signed server actions from that same Apps Script project.
3. Vercel serverless functions authenticate the dashboard user and sign requests to Apps Script.
4. React calls only same-origin `/api/*` endpoints.

## 1. Add the API to Apps Script

1. Open the existing A³ OS Apps Script project.
2. Click **+** beside Files, then **Script**.
3. Name the new script file `API`.
4. Paste the complete contents of `A3_OS_API.gs` into it.
5. Save the project.

Do not replace the working Shopify synchronization code. `API.gs` is an additional file in the same project.

## 2. Add the API secret

Create a long random secret in a password manager. Do not send it through chat or commit it to GitHub.

In **Apps Script → Project Settings → Script Properties**, add:

```text
A3_API_SECRET = your-long-random-secret
```

The same value will later be stored in Vercel as `A3_API_SECRET`.

## 3. Deploy Apps Script as a Web App

1. Click **Deploy → New deployment**.
2. Select **Web app**.
3. Description: `A3 OS API v1`.
4. Execute as: **Me**.
5. Who has access: **Anyone**.
6. Click **Deploy** and approve permissions.
7. Copy the Web App URL ending in `/exec`.

The endpoint is public at the network layer but rejects every unsigned or replayed POST request.

## 4. Create the GitHub repository

Create a private repository named `a3-os-dashboard` and upload this directory. Never upload a `.env` file.

## 5. Deploy through Vercel

1. Import the private GitHub repository into Vercel.
2. Framework preset: **Vite**.
3. Add these Environment Variables for Production, Preview and Development:

```text
A3_APPS_SCRIPT_URL = the Apps Script /exec URL
A3_API_SECRET = the exact secret stored in Apps Script
A3_DASHBOARD_PASSWORD = a strong password used to enter the dashboard
A3_SESSION_SECRET = a second long random secret, different from A3_API_SECRET
```

4. Deploy.

## 6. Local development

Vercel serverless functions are required for authentication and signing. Install the Vercel CLI, create `.env.local` from `.env.example`, then run:

```bash
npm install
vercel dev
```

Do not use plain `npm run dev` when testing live API calls because Vite alone does not run the `/api` functions.

## API actions

| Action | Purpose |
|---|---|
| `health` | Backend availability |
| `dashboard.overview` | Executive KPIs, daily series and recent orders |
| `orders.list` | Paginated order list |
| `sync.status` | Automatic synchronization status |
| `sync.orders` | Manual order synchronization |
| `sync.catalog` | Manual catalog synchronization |

## Current limitations

- Only Shopify-backed overview metrics are enabled.
- `Shopify reported received` is not treated as confirmed cash.
- Physical inventory, shipping, cash flow, profitability and marketing remain disabled until their ledgers and integrations are implemented.
- The dashboard reads only the orders currently available in `Shopify_Orders`.
