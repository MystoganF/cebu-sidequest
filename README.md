# Cebu Sidequest

A curated, weather-aware Cebu field guide covering **50 spots across 7 zones**, interactive OpenFreeMap pins, trip-planning tools (Laag List, Quick Compare, Sidequest Passport, Sidequest Poster, AI Assistant), and 12 original editorial travel guides.

## Local Development

Use `npm.cmd` in PowerShell if script execution policy blocks `npm.ps1`.

```bash
npm.cmd install
npm.cmd run dev        # Vite dev server
npm.cmd run lint       # Oxlint (0 errors, 0 warnings gate)
npm.cmd run build      # tsc -b && vite build && tsx scripts/prerender.ts
npm.cmd run preview    # Preview built dist/ output
```

## Environment Variables

| Variable | Scope | Default / Format | Purpose |
| --- | --- | --- | --- |
| `VITE_SITE_URL` | Client (build-time) | `https://cebu-sidequest.vercel.app` | Canonical root URL for `<link rel="canonical">`, Open Graph, `dist/sitemap.xml`, and `dist/robots.txt`. |
| `VITE_ADSENSE_CLIENT_ID` | Client (build-time) | Unset (inert) / `ca-pub-\d{10,20}` | Enables AdSense `<script>`, `<AdSlot />`, and `dist/ads.txt` only when valid. |
| `VITE_ADSENSE_SLOT_HOME_MID` | Client (build-time) | Unset (inert) / numeric | Slot ID between Highlights and Map on `/`. |
| `VITE_ADSENSE_SLOT_DIRECTORY` | Client (build-time) | Unset (inert) / numeric | Single in-feed slot after card #12 on `/` when ≥ 12 spots match. |
| `VITE_ADSENSE_SLOT_GUIDE` | Client (build-time) | Unset (inert) / numeric | End-of-article slot on `/guides/:slug`. |
| `VITE_ADSENSE_SLOT_DETAIL` | Client (build-time) | Unset (inert) / numeric | Below main editorial content on `/zone/:slug` and `/spot/:slug`. |
| `GEMINI_API_KEY` | Server ONLY | Required for `/api/ai` | Google Gemini API key (never `VITE_`-prefixed). |
| `GEMINI_MODEL` | Server ONLY | `gemini-3.5-flash-lite` | Optional Gemini model override. |
| `ALLOWED_ORIGINS` | Server ONLY | Empty (same-origin/localhost) | Comma-separated origins allowed by `/api/ai`. |
| `ORS_API_KEY` | Server ONLY | Unset (Haversine fallback) | Optional OpenRouteService key for `/api/route`. |

### `ads.txt` & AdSense Dry-Run Test

When `VITE_ADSENSE_CLIENT_ID` is valid at build time, `vite.config.ts` injects `adsbygoogle.js` into `<head>` and `scripts/prerender.ts` emits `dist/ads.txt` (converting `ca-pub-XXXX` → `google.com, pub-XXXX, DIRECT, f08c47fec0942fa0`). See `public/ads.txt.example`.

To dry-run the enabled state locally in PowerShell (always unset and rebuild cleanly afterward):

```powershell
$env:VITE_ADSENSE_CLIENT_ID='ca-pub-0000000000000000'
$env:VITE_ADSENSE_SLOT_HOME_MID='1234567890'
npm.cmd run build
Remove-Item Env:VITE_ADSENSE_CLIENT_ID, Env:VITE_ADSENSE_SLOT_HOME_MID
npm.cmd run build
```

## Security Headers & CSP

`vercel.json` sets `cleanUrls: true`, `trailingSlash: false`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, and a scoped **`Content-Security-Policy-Report-Only`** header covering OpenFreeMap, Open-Meteo, Photon, Wikimedia Commons, Google Fonts, MapLibre `blob:` workers, and AdSense domains.

After deploying and verifying **zero CSP violation reports** in browser DevTools across `/`, map interaction, weather cards, spot pages, and (when enabled) AdSense, rename `Content-Security-Policy-Report-Only` to `Content-Security-Policy` to enforce it.

## Static Prerendering & Hosting Portability

`npm.cmd run build` compiles the client bundle, builds `src/entry-server.tsx` via Vite SSR, emits **76 static HTML files** (**75** indexable routes in `dist/sitemap.xml` + `dist/404.html`), and generates `dist/robots.txt`.

`dist/` is pure static output compatible with both **Vercel** and **Cloudflare Pages**:
- On **Vercel**, `vercel.json` handles headers and clean URLs automatically while keeping `/api/*` active.
- On **Cloudflare Pages** (recommended free commercial-friendly option for AdSense): deploy `dist/` directly, copy the header rules from `vercel.json` into `public/_headers`, and wrap the existing Web-standard `src/lib/ai/sidequestAiCore.ts` inside `functions/api/ai.ts` (and port `api/route.ts` to `functions/api/route.ts`).

## Pre-Launch AdSense Submission Checklist

- [ ] Attach a custom root domain on a commercial-friendly host (Cloudflare Pages Free or Vercel Pro) and set `VITE_SITE_URL`.
- [ ] Submit `${VITE_SITE_URL}/sitemap.xml` in Google Search Console and verify key routes return HTTP 200.
- [ ] If using Cloudflare, verify Bot Fight Mode / WAF rules do **not** block `Googlebot` or `Mediapartners-Google`.
- [ ] Fact-check all 22 `TODO: verify` fare, ferry, and fee items inside `src/data/guides/` (`verifyTodos`).
- [ ] Finalize `CONTACT_EMAIL` in `src/config/site.ts` (custom domain email or personal inbox).
- [ ] Complete Google's June 2026 **`$0` identity verification** (legal name matching government ID, within the 45-day window).
- [ ] Enable a **TCF v2.3 certified CMP** (e.g., Google Privacy & messaging) if serving personalized ads to EEA/UK/CH visitors.
- [ ] Promote `Content-Security-Policy-Report-Only` to `Content-Security-Policy` after checking browser DevTools reports.
- [ ] Set `VITE_ADSENSE_CLIENT_ID` and slot IDs only after approval, then rebuild so `dist/ads.txt` and `<AdSlot />` activate.
