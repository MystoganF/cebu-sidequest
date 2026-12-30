# cebu-sidequest — Execution Plan & Pending Tasks

## Ground Rules (Read First)
1. **Audit before editing:** Inspect `package.json` (especially `maplibre-gl`, `react`, `vite` versions), `tsconfig*.json`, `vercel.json`, and the full `src/` tree before making changes. Do NOT guess filenames—adapt tasks to the actual repo structure.
2. **Preserve existing architecture & design tokens:** Keep CSS Modules / existing design variables (`--border-subtle`, `--ink-muted`, etc.), clean minimalist UI, `lucide-react` icons only (no raw emojis), custom confirmation modals (never native `alert()`/`confirm()`), and skeleton loading states.
3. **Security & modularity:** Keep business logic modular, validate all inputs, prevent XSS (no unsafe HTML injection), keep API keys strictly server-side (never `VITE_`-prefixed), and minimize unnecessary dependencies.
4. **Verify after every phase:** Run `npm run lint` and `npm run build`, fix all errors and warnings before moving to the next phase, and summarize changed files at each checkpoint.
5. **AdSense feature-flag rule:** Keep ALL Google AdSense code inert/disabled when `VITE_ADSENSE_CLIENT_ID` is unset so the `.vercel.app` preview stays completely clean until a custom root domain is live and approved. Do NOT hardcode fake publisher IDs in active `<script>` tags.

---

## Phase 1 — Fix Remaining Build & Lint Issues (Blocking)
Current state: `tsc -b` passes with 0 errors (`OriginPicker.tsx` warning is cleared and `reportLinks.ts` is in place). One lint warning and one Vite/Rolldown build error remain in `src/components/map/CebuMapSection.tsx`.

- [x] Check installed `maplibre-gl` version and inspect `node_modules/maplibre-gl/dist/` for the exact worker filename.
  - **If v6.x:** Replace the broken `maplibre-gl-csp-worker.js?url` import with:
    ```ts
    import * as maplibregl from 'maplibre-gl';
    import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
    maplibregl.setWorkerUrl(workerUrl);
    ```
    Verify Vite bundles the sibling `maplibre-gl-shared.mjs` chunk properly; if `optimizeDeps` breaks dev mode, exclude `maplibre-gl` in `vite.config.ts`.
  - **If v5.x or worker is inlined:** Update the import to match the existing file in `dist/` (or remove `setWorkerUrl` if unnecessary) and confirm vector tiles load without worker errors.
- [x] Fix the `oxlint` `react(set-state-in-effect)` warning in `CebuMapSection.tsx` (around line 149) by wrapping `setMapError(...)` in `queueMicrotask(() => { ... })` or moving fallback detection out of the synchronous effect path.
- [~] Smoke-test `npm run preview` to confirm OpenFreeMap tiles, pins, and origin picker render cleanly in the production bundle (HTTP 200 verified for `/`, entry JS, and worker JS; headless WebGL/external tile check unavailable in sandbox).
- [x] **Gate:** `npm run lint` → 0 errors, 0 warnings. `npm run build` → green.

---

## Phase 2 — Complete Core Features
Inspect what is already scaffolded before building so nothing is duplicated.

- [x] **AI Trip / Sidequest Assistant (`/api/ai` Vercel Serverless Function + UI):**
  - Read `GEMINI_API_KEY` and optional `GEMINI_MODEL` strictly on the server (default model: `gemini-3.5-flash-lite` — do NOT use `gemini-3.8-flash`, deprecated `gemini-2.5-*`, or shut down `gemini-2.0-flash`).
  - Constrain prompts strictly to Cebu spot recommendations / itineraries grounded in the repo's curated spot dataset (reduce hallucinations & token waste).
  - Add strict input schema validation (max prompt length, allowed fields), request timeout, origin check, safe rate-limiting / friendly HTTP 429 fallback UI, and clear error states with skeleton loading.
  - Ensure any returned markdown/text is rendered safely (no raw HTML injection).
- [x] **Sidequest Poster (Shareable Export Card):**
  - Build/finish the shareable itinerary or spot poster component (clean editorial layout, spot summary, budget/zone badge, subtle site watermark) using the existing export library (`modern-screenshot`).
  - Handle CORS-safe image loading for exported images and provide clear loading/error feedback + mobile download/share support.
- [x] **Sidequest Passport (Local Progress & Stamps):**
  - Store visited/saved spots, zone completion stamps, and progress badges in `localStorage` with versioned schema validation and safe `try/catch` fallbacks.
  - Add JSON export/import (or safe reset) protected by a **custom confirmation modal** (no `window.confirm`).
  - Keep Passport strictly additive and lightweight with `lucide-react` icons.

---

## Phase 3 — SEO & Crawlable Architecture (Required for AdSense Approval)
Pure client-side SPAs get rejected for "Low Value Content" when all text sits behind modals/drawers. Make real content crawlable as static HTML.

- [x] **Centralized Site Config (`src/config/site.ts`):**
  - Single source of truth for `SITE_NAME`, `SITE_URL` (driven by `import.meta.env.VITE_SITE_URL`, defaulting cleanly for previews), `CONTACT_EMAIL` (placeholder constant ready for `keansaligue@gmail.com` or a future custom domain email), `GITHUB_ISSUES_URL`, and `ADSENSE_CLIENT_ID` (`import.meta.env.VITE_ADSENSE_CLIENT_ID`, kept inert until Phase 4).
- [x] **Real Client + Static Routes:**
  - Add clean URL routing using **`react-router`** (NOT `react-router-dom`; resolved `7.18.8`) while keeping interactive drawer UX snappy on `/`, gating `CebuMapSection` behind a client-only `React.lazy` + hydrated mount guard, and deferring `localStorage` reads until after mount for clean React 19 hydration:
    - `/` — Main explorer (map, highlights, directory)
    - `/zone/:slug` — Dedicated landing page for each Cebu zone (intro copy, transit tips, budget overview, spot cards)
    - `/spot/:slug` — Dedicated indexable spot page (full notes, road conditions, commute/access guide, verified date, nearby spots, map link)
    - `/guides` and `/guides/:slug` — Long-form editorial travel guides index & article pages
    - `/about` — Who runs `cebu-sidequest`, editorial mission, and how `VERIFIED YYYY-MM` road/budget notes are checked
    - `/contact` — Working contact email (from `site.ts`), spot correction/suggestion links, and expected response timeframe
    - `/privacy-policy` — Explicit disclosures for `localStorage` (Passport), Open-Meteo, OpenFreeMap, AI endpoint data handling, **Google AdSense / third-party vendor cookies (including DoubleClick DART cookie notice and opt-out links such as Google Ads Settings / AboutAds)**
    - `/terms` — Lightweight terms of use + disclaimer that road conditions, ferry schedules, and fees can change
    - `*` — Clean 404 page with navigation back to `/`
  - Add a **consistent semantic header & footer** linking to Zones, Guides, About, Contact, Privacy Policy, and Terms on every page. Ensure one `<h1>` per page with clean heading hierarchy.
- [x] **Original Editorial Guides Content (High-Signal, Not Filler):**
  - Created 12 original Cebu guides in `src/data/guides/` with concrete commute/fare notes, realistic budgets, safety/road notes, and internal links to real `/spot/:slug` and `/zone/:slug` pages.
  - Flagged specific fares, schedules, and fees needing owner fact-checking inside each guide's `verifyTodos` (`TODO: verify`) metadata.
- [x] **Build-Time Static HTML Prerendering + Sitemap + Robots:**
  - Added `scripts/prerender.ts` (`vite build --ssr` + React 19 `renderToString` via `StaticRouter`) outputting real static HTML files (unique `<title>`, `<meta name="description">`, Open Graph tags, canonical URL, visible body HTML inside `#root`, and JSON-LD `WebSite` / `TouristAttraction` / `Article`) for every route + `dist/404.html`.
  - Generates `dist/sitemap.xml` dynamically from real zones, spots, guides, and trust pages (excluding 404/API routes; driven by `VITE_SITE_URL`).
  - Added `public/robots.txt` + dynamic `dist/robots.txt` allowing `Googlebot` and `Mediapartners-Google`, leaving JS/CSS/images unblocked, referencing `${SITE_URL}/sitemap.xml`.
  - Updated `vercel.json` (`cleanUrls: true`, `trailingSlash: false`, security headers, no catch-all swallowing static files or `/api/*`).
  - Pre-launch AdSense readiness noted in `README.md`: June 2026 `$0` identity verification (legal name matching gov ID, 45-day window) and TCF v2.3 certified CMP for EEA/UK/CH personalized ads.

---

## Phase 4 — AdSense Integration (Gated & Policy-Safe)
- [x] **Conditional AdSense Loader:**
  - Inject the `pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=...` tag in `index.html` (via `csq-adsense-html` `transformIndexHtml` plugin in `vite.config.ts`) **ONLY** when `VITE_ADSENSE_CLIENT_ID` matches `/^ca-pub-\d{10,20}$/` at build time.
- [x] **StrictMode- & SPA-Safe `<AdSlot />` (`src/components/common/AdSlot.tsx`):**
  - Returns `null` if `ADSENSE_CLIENT_ID` or `slotId` is missing (zero empty boxes or console errors on preview deploys).
  - Guards `(window.adsbygoogle = window.adsbygoogle || []).push({})` with `useRef(false)` AND checks `data-adsbygoogle-status` to avoid React StrictMode double-push and SPA remount errors.
  - Includes a subtle `Advertisement` label, responsive container styling matching site tokens, and a reserved `min-height` to prevent Cumulative Layout Shift (CLS).
  - Handles ad-blockers silently inside `try/catch`; SSR-safe.
- [x] **Safe Placement Rules (No Accidental Clicks):**
  - Allowed placements: `/` between `HighlightsSection` and `CebuMapSection` (`homeMid`), `/` directory grid single slot after card #12 when `matchedSpots.length >= 12` (`directory`), end of `/guides/:slug` articles (`guide`), and `/zone/:slug` + `/spot/:slug` below main editorial content (`detail`).
  - **Forbidden placements:** Never inside drawers (`SpotDetailDrawer`, `LaagListDrawer`, `AiAssistantDrawer`, `SidequestPassportDrawer`), never overlapping `CebuMapSection` controls, never on `/about`, `/contact`, `/privacy-policy`, `/terms`, or `404.html`.
- [x] **`ads.txt` Readiness:**
  - Created `public/ads.txt.example` and conditionally emit `dist/ads.txt` inside `scripts/prerender.ts` when `VITE_ADSENSE_CLIENT_ID` passes validation (`ca-pub-XXXX` → `google.com, pub-XXXX, DIRECT, f08c47fec0942fa0`). Documented format & dry-run test in `README.md`.
- [x] **Optional Affiliate Slot Architecture (Non-Intrusive):**
  - Added optional metadata fields (`bookingUrl?`, `affiliateLabel?`) to `src/types/spot.ts` and `src/data/guides/types.ts`, plus `isSafeHttpsUrl` in `src/lib/seo/safeUrl.ts` for future Klook/Agoda/12Go links (`rel="sponsored noopener noreferrer"` + disclosure). Zero fake affiliate URLs added.

---

## Phase 5 — Performance, Security & Final Polish
- [x] **Fix SSR / Date-Time Hydration Caveats:**
  - Gated `nextHoliday` (`getManilaDateIso()`) behind `hydrated` in `src/pages/HomePage.tsx` (matching `currentSlot`).
  - Replaced module-level `new Date().getFullYear()` in `src/components/layout/SiteLayout.tsx` with a pinned default year updated via `useEffect` + `queueMicrotask` after mount.
  - Audited all SSR-reachable route pages; confirmed `sun.ts` remains strictly client-only (inside `SpotDetailDrawer`).
- [x] **Fix Large Bundle Warning (`> 500 kB`) Without Breaking SSR:**
  - Kept route pages synchronous/eager so `renderToString` prerendering retains full body HTML inside `#root`.
  - Lazy-loaded `CebuMapSection` and all 8 client-only drawers/modals (`SpotDetailDrawer`, `LaagListDrawer`, `QuickCompareDrawer`, `PocketBisayaModal`, `CreditsModal`, `AiAssistantDrawer`, `SidequestPosterModal`, `SidequestPassportDrawer`) via `React.lazy` + `Suspense`.
  - Configured Vite 8 Rolldown `codeSplitting` groups (`vendor-react`, `data-spots`).
- [x] **Security & Headers (`vercel.json`):**
  - Kept `cleanUrls: true`, `trailingSlash: false`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Permissions-Policy`.
  - Added scoped `Content-Security-Policy-Report-Only` covering OpenFreeMap, Open-Meteo, Photon, Wikimedia Commons, Google Fonts, MapLibre `blob:` workers, and AdSense domains. Promotion to enforced CSP documented in `README.md`.
- [x] **Accessibility & UX Audit:**
  - Verified all drawers/modals support `Escape` close, backdrop close, `role="dialog"` / `aria-modal`, and `aria-label`s on icon-only buttons; added missing dialog attributes + `Escape` handler to the slide-over navigation menu in `HomePage.tsx`.
  - Confirmed 1 `<h1>` per prerendered route, attribution links on `SpotPage` / `SpotDetailDrawer` / `CreditsModal`, zero native `alert()`/`confirm()`, and responsive layout classes.
- [x] **Documentation (`README.md`):**
  - Documented complete env var table, dev/preview/build commands, CSP promotion note, Cloudflare Pages portability (`_headers` + Pages Functions), and Pre-Launch AdSense Submission Checklist.

---

## Final Verification Gate
- [x] `npm.cmd run lint` passes with **0 errors, 0 warnings**
- [x] `npm.cmd run build` passes cleanly (chunk sizes recorded before vs. after code-splitting)
- [x] Verified generated `dist/sitemap.xml` (75 `<loc>`), `dist/robots.txt`, `dist/404.html` (`noindex,nofollow`), and all 76 prerendered HTML files
- [x] Verified clean default state (`dist/ads.txt` absent, 0 `adsbygoogle` references)
- [x] Concise summary of changed files, bundle sizes, and manual steps left before deploying & applying for AdSense