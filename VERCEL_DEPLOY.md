# Deploying Baker Bookkeeping & Tax to Vercel

## 1. Prerequisites
- Node.js `>= 20` (configured in `package.json` `engines`)
- A Vercel account connected to your GitHub repository (or the Vercel CLI)

## 2. Deploy to Vercel
### Option A — Import via Vercel Dashboard (Recommended)
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In the Vercel dashboard, click **Add New → Project** and import the repository.
3. Vercel automatically detects `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add the environment variables below under **Environment Variables**, then click **Deploy**.

### Option B — Deploy via CLI
```bash
npm install
npm run lint && npm test && npm run build
npx vercel --prod
```

## 3. Environment Variables (Vercel Project Settings)
Add these variables under **Settings → Environment Variables**:
- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps JavaScript API key restricted to your production domain (HTTP referrers) and limited strictly to the **Maps JavaScript API**. If omitted, the location section automatically falls back to a visitor-friendly "Get Directions on Google Maps" card.
- `VITE_APPS_SCRIPT_URL` *(optional)* — Deployed Google Apps Script Web App URL from `/google-apps-script/Code.gs` for live Google Calendar free/busy lookups, exact-time event creation, Sheets logging, and email confirmations.
- `VITE_BOOKING_URL` *(optional)* — Direct external booking fallback link (`https://...`).

## 4. Connecting Google Apps Script (Optional Live Calendar Sync)
1. Create a Google Sheet for **Baker Bookkeeping & Tax** appointments and open **Extensions → Apps Script**.
2. Paste `/google-apps-script/Code.gs` into `Code.gs` and verify `CONFIG.OWNER_EMAIL` and `CONFIG.CALENDAR_ID`.
3. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy the generated Web App URL into `VITE_APPS_SCRIPT_URL` in Vercel and redeploy.

## 5. Before Publishing Live
Update `src/config/business.ts` once Julia Baker confirms:
- Exact street address and map coordinates (currently set to Northeast Indiana / 260 area code by appointment)
- Any updates to phone hours or service durations
