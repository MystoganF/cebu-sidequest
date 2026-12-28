# Cebu Sidequest — Full Project Plan & Technical Spec

**Version:** 1.0 (Locked Specification)  
**Date:** December 2026  
**Target Audience:** Locals, domestic travelers from other provinces, and international visitors  
**Core Concept:** A fast, editorial, frontend-first repository of Cebu *laaganan* / hangout spots—solving what Google Maps and TikTok saves don't with structured Cebu-specific filtering (commute vs. motor/car access, budget tier, weather & marine safety, golden hour, road notes, and verified dates), paired with a hybrid local + conversational AI matcher.

---

## 1. Brand Identity & Visual System

**Brand Name:** Cebu Sidequest (`cebu-sidequest`)  
**Inspiration:** BC Trail editorial layout (pale gray-mint outer frame, rounded inner containers, full-bleed serif hero, frosted-glass bottom filter dock, staggered 3-card highlights carousel, zero baked-in text on photos).

### Typography
* **Display Serif (Hero & Spot Titles):** `Instrument Serif` or `Newsreader`
* **UI Sans (Filters, Body, Cards):** `Plus Jakarta Sans`
* **Utility Mono (Coordinates, Elevation, `VERIFIED` Stamps):** `JetBrains Mono`

### Color Tokens (`src/index.css`)
```css
:root {
  --bg-frame: #e6ece9;        /* Pale gray-mint outer shell */
  --bg-surface: #f8faf9;      /* Main canvas */
  --bg-card: #ffffff;         /* Elevated cards & drawers */
  --ink-primary: #111c1a;     /* Deep charcoal-pine text */
  --ink-muted: #52635f;       /* Metadata & secondary copy */
  --border-subtle: #d4dfda;   /* Crisp 1px structural hairlines */
  --accent-primary: #0f766e;  /* Coastal Teal (CTAs, active pills, map pins) */
  --accent-soft: #ccfbf1;     /* Subtle active chip fill */
  --accent-sun: #c2410c;      /* Sunset / golden-hour / weather advisory */
}
```

### Core UI Sections
* **Hero Section → Option A Smart Filter:** Full-bleed Cebu backdrop carousel (Osmeña Peak, Bantayan Aerial, Kawasan Falls, TOPS Lookout), live category counts on the left, subtle **"Best right now"** ambient cue, rotating preview thumbnail bottom-right, and frosted-glass bottom dock (`Zone` · `Best Time` · `Vibe` · `Transpo / Group` + **Find my sidequest**).
* **Highlights Section → Unified Search + Option B AI Bar:** Bottom-left capsule input (`Search spots or ask AI... →`) paired with the staggered 3-card portrait carousel of featured Cebu spots on the right.
* **Directory Cards (Two Variants):**
  * **Photo Card:** Used for homepage highlights and any spot with a local or resolved Wikimedia Commons / Wikipedia image.
  * **Field-Guide Card (No Photo Needed):** Clean minimalist card with zone color accent, **Lucide React** category icon, coordinates (`10.36°N`), budget/transpo pills, `VERIFIED YYYY-MM` badge, and a **"View Photos on Google Maps"** deep link inside the detail drawer.

---

## 2. Tech Stack & Repository Architecture

* **Frontend:** React + Vite + TypeScript + Tailwind CSS + **Lucide React**
* **Validation:** **Zod** (build-time validation for spot datasets & passport backup imports)
* **Mapping:** **MapLibre GL JS** + **OpenFreeMap** vector tiles (`Positron` / `Liberty` styles — free, zero API key, configure Vite worker with `setWorkerUrl`)
* **Offline Solar Math:** `suncalc` (`Asia/Manila` / `utcOffset: 480`)
* **Poster Capture:** `modern-screenshot` (`domToPng` / `domToBlob`)
* **Hosting & Serverless:** **Vercel** (static SPA + two thin `api/` serverless routes)
* **Zero-Database Persistence:** `localStorage` + shareable URL query strings (`?zone=busay-tch&vibe=sunset&budget=budget`) + pre-filled Google Form / GitHub Issue template for community submissions & closed-spot reports.

### Folder Layout
```text
cebu-sidequest/
├── api/
│   ├── ai.ts                     # Option B Gemini proxy (rate-limited, JSON-ID grounded, model fallback)
│   └── route.ts                  # OpenRouteService proxy (key hidden, validated, Haversine fallback)
├── public/
│   └── images/
│       ├── hero/                 # hero-01-osmena-peak.webp ... hero-04-tops-city-view.webp
│       └── highlights/           # spot-virgin-island.webp ... spot-cebu-night.webp
├── scripts/
│   ├── convertImages.ts          # Sharp script: raw JPG/PNG -> optimized WebP
│   ├── syncWikiImages.ts         # Wikimedia / Wikipedia image URLs + CC attribution metadata
│   ├── syncElevation.ts          # Open-Meteo batched 90m elevation -> src/data/elevation.json
│   ├── syncEssentials.ts         # Overpass (private.coffee) nearby gas/ATM/pharmacy pins
│   └── syncHolidays.ts           # Nager.Date v4 (PH 2027) + Proclamation 1427 lunar notes
├── src/
│   ├── types/
│   │   └── spot.ts               # Zod schema + inferred TypeScript types
│   ├── data/
│   │   ├── spots/                # metroCebu.ts, busayTch.ts, mactan.ts, southCebu.ts,
│   │   │                         # northCebu.ts, westCebu.ts, islands.ts, index.ts
│   │   ├── bisayaPhrases.ts      # 5–6 polite survival phrases + local transport term glossary
│   │   ├── wikiImages.json
│   │   ├── elevation.json
│   │   ├── essentials.json
│   │   └── holidays.json
│   ├── lib/
│   │   ├── matcher/              # Option A pre-normalized index & weighted scoring engine
│   │   ├── weather/              # Grid-cached Open-Meteo Weather + Marine client (30-min TTL)
│   │   ├── solar/                # Offline suncalc golden-hour & moon helpers
│   │   ├── routing/              # Debounced Photon origin search + /api/route client + Haversine fallback
│   │   └── sidequest/
│   │       ├── rollSidequest.ts  # Weather-, time-, and filter-aware random spot picker
│   │       ├── contextSort.ts    # "Right Now" ranking & opt-in Haversine distance sort
│   │       └── passportStorage.ts# localStorage stamp log + Zod-validated Base64/JSON backup
│   └── components/
│       ├── hero/                 # Full-bleed carousel, category counters, preview card, frosted dock
│       ├── highlights/           # Capsule AI/search bar + staggered 3-card spotlight carousel
│       ├── cards/                # PhotoCard.tsx & FieldGuideCard.tsx
│       ├── drawer/               # Spot detail drawer (weather, suncalc, essentials, Maps/Waze links)
│       ├── map/                  # MapLibre GL + OpenFreeMap interactive view
│       ├── poster/               # SidequestPosterModal.tsx (9:16 & 4:5 PNG card builder)
│       ├── passport/             # SidequestPassport.tsx (7-zone stamp tracker & backup code modal)
│       ├── compare/              # QuickCompareDrawer.tsx (2-spot side-by-side tie-breaker)
│       └── common/               # TermTooltip.tsx (tap/hover glossary pills + pocket Bisaya popover)
├── vercel.json                   # Security headers + SPA rewrites
└── package.json
```

---

## 3. Data Schema (`src/types/spot.ts`)

```ts
import { z } from 'zod';

export const CebuZoneSchema = z.enum([
  'metro-cebu',
  'busay-tch',
  'mactan',
  'south',
  'north',
  'west',
  'islands',
]);

export const LaagSpotSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  zone: CebuZoneSchema,
  municipality: z.string().min(2),
  categories: z.array(
    z.enum(['cafe', 'beach', 'mountain', 'viewpoint', 'heritage', 'food-trip', 'nature', 'nightlife', 'activity'])
  ).min(1),
  vibes: z.array(
    z.enum(['chill', 'scenic', 'romantic', 'adventurous', 'aesthetic', 'crowded-lively', 'quiet'])
  ).min(1),
  groupFit: z.array(z.enum(['solo', 'couple', 'barkada', 'family'])).min(1),
  budgetTier: z.enum(['free', 'budget', 'mid', 'splurge']),
  budgetNote: z.string().min(2),
  transpoAccess: z.array(
    z.enum(['commute-easy', 'commute-transfer', 'motorcycle-friendly', 'car-recommended', 'boat-needed'])
  ).min(1),
  roadNote: z.string().optional(),
  bestTime: z.array(z.enum(['sunrise', 'morning', 'afternoon', 'sunset', 'night', 'anytime'])).min(1),
  durationRange: z.string(),
  weatherFit: z.enum(['rain-friendly', 'best-dry', 'mixed']),
  coords: z.object({
    lat: z.number().min(9.3).max(11.6),   // Cebu province bounds guard
    lng: z.number().min(123.2).max(124.7),
  }),
  googleMapsUrl: z.string().url(),
  highlights: z.array(z.string()).min(1),
  practicalTips: z.array(z.string()).min(1),
  // Image resolution priority: localImage -> wikiImages.json -> Field-Guide Card
  localImage: z.string().optional(),
  photoCredit: z.string().optional(),
  wikiTitle: z.string().optional(),
  commonsFile: z.string().optional(),
  status: z.enum(['active', 'temporarily-closed', 'needs-recheck']),
  lastVerified: z.string().regex(/^\d{4}-\d{2}$/),
});

export type CebuZone = z.infer<typeof CebuZoneSchema>;
export type LaagSpot = z.infer<typeof LaagSpotSchema>;
```

---

## 4. Hybrid AI Architecture (Option A + Option B)

1. **Option A — Smart Local Matcher (100% Frontend, Always-On):**
   * Pre-normalized search strings, guided filter chips, and weighted scoring over `allSpots`.
   * Zero API cost, zero key exposure, instant on slow PH mobile data, offline-friendly, never hallucinates fake spots.
   * Serves as the automatic fallback if `/api/ai` is unavailable or rate-limited.
2. **Option B — Thin Serverless AI Proxy (`api/ai.ts`):**
   * `POST`-only endpoint enforcing max prompt length (`300` chars) and lightweight per-IP rate limiting.
   * Pre-filters `allSpots` using Option A keyword extraction and sends only the top ~15–20 candidate spots (`id`, `name`, `zone`, `vibes`, `budgetTier`, `transpoAccess`, `bestTime`, `roadNote`) to keep tokens low and prevent hallucinations.
   * Requires strict structured JSON output: `{ reply: string, recommendedIds: string[], routeTip?: string }` so the UI renders real clickable **Photo / Field-Guide Cards**.
   * Matches the visitor's prompt language (English, Tagalog, or Cebuano) automatically.
   * **Safe Fallback Chain:** Avoid rotating multiple free keys from the same provider to bypass quotas. Instead use: *Primary Gemini model → Lighter Gemini model → Optional OpenRouter `:free` backup env var → Normalized prompt cache → Option A local matcher.*

---

## 5. Photo & External API Integrations

### Image Strategy
* **Homepage (Curated Local WebP):** Your downloaded 4 hero shots (`16:9`, ~150–250 KB) and 8–9 highlight shots (`4:5`, ~60–120 KB) converted to `.webp` in `public/images/`, with photographer names and license links in `photoCredit` and the Credits modal.
* **Directory Spots (Wikimedia Commons / Wikipedia API):** Build-time sync script (`scripts/syncWikiImages.ts`) queries `prop=pageimages` or `prop=imageinfo` with a compliant `User-Agent`, strips HTML from `extmetadata.Artist` before rendering to prevent XSS, respects rate limits (~350 ms delay), and writes `src/data/wikiImages.json`. Missing entries cleanly render the **Field-Guide Card** + **View Photos on Google Maps** link.

### APIs & Libraries Matrix

| Layer | Service / Library | Where It Runs | Caching, Limits & Guardrails |
| :--- | :--- | :--- | :--- |
| **Weather & Rain** | **Open-Meteo Weather API** | Client (direct GET) | `localStorage` ~30 min TTL keyed by rounded lat/lng grid. Free non-commercial tier (600/min, 10K/day, CC BY 4.0 credit). |
| **Sea & Waves** | **Open-Meteo Marine API** | Client (direct GET) | Same tier/cache. Wave height, swell period/direction, ocean temp for island/coastal spots. |
| **Terrain Elevation** | **Open-Meteo Elevation API** | Build-time (`syncElevation.ts`) | Batched up to 100 coords/call into `src/data/elevation.json` (90 m DEM). Zero runtime calls. |
| **Golden Hour & Moon** | **`suncalc`** | Client (offline npm) | Exact sunrise, golden hour, sunset, dusk, and moon phase in `Asia/Manila`. Zero cost. |
| **Nearby Essentials** | **Overpass API** (`overpass.private.coffee`) | Build-time (`syncEssentials.ts`) | Descriptive `User-Agent`; saves nearby gas/ATM/pharmacy pins into `src/data/essentials.json`. OSM ODbL credit required. |
| **PH Long Weekends** | **Nager.Date v4** (`nagerholidays.com/api/v4/Holidays/PH/2027`) | Build-time (`syncHolidays.ts`) | Cached in `src/data/holidays.json`. Cross-check against Proclamation No. 1427 for lunar Eid dates. |
| **Origin Autocomplete** | **Photon** (`photon.komoot.io`) | Client (debounced 300–400 ms) | Biased to Cebu coords; falls back to zone presets if fair-use demo instance throttles. |
| **Drive Time & Routes** | **OpenRouteService** | Vercel proxy (`api/route.ts`) | Key hidden server-side; Cebu bounds validation; 2,000/day free cap; falls back instantly to Haversine straight-line distance. Display ferry/steep-climb disclaimers. |
| **Weather Safety Link** | **PAGASA** (`pagasa.dost.gov.ph`) | Static external link | Shown inside coastal/mountain advisories whenever Open-Meteo flags heavy rain or high waves. |

---

## 6. Signature "Sidequest" Features (Zero-Backend)

1. **Exportable Sidequest Poster (`SidequestPosterModal.tsx`):** Turns a saved day-trip list into a `9:16` (IG Story) or `4:5` (GC/feed) PNG using `modern-screenshot` (`domToPng` / `domToBlob`). Strictly uses local `/public/images/` thumbnails or pure typography/SVG contours so third-party CORS never taints the canvas.
2. **Sidequest Passport (`SidequestPassport.tsx`):** Tracks visited spots across all 7 zones in `localStorage` (*e.g., "Busay/TCH · 4/9 cleared"*), unlocks minimalist zone stamps, and includes a **Zod-validated Base64/JSON Backup Code** export/import.
3. **"Roll a Sidequest" (`rollSidequest.ts`):** Weather-, time-, and filter-aware randomizer reusing already-cached Open-Meteo + `suncalc` data so it skips muddy ridges in rain and daytime hikes at night.
4. **Spot-vs-Spot Quick Compare (`QuickCompareDrawer.tsx`):** Side-by-side 2-spot drawer comparing budget tier, drive time, transpo access, rain-friendliness, road note, and golden hour to break group-chat ties.
5. **Local Decoder Tooltips & Pocket Bisaya Bar (`TermTooltip.tsx` + `bisayaPhrases.ts`):** Accessible tap/focus tooltips explaining *habal-habal*, *pakyaw*, jeepney codes, and ferry cutoffs, plus 5–6 polite survival phrases for non-Cebuanos.
6. **Ambient "Right Now" Cue & Opt-In "Near Me" Sort (`contextSort.ts`):** Ranks spots matching the current `Asia/Manila` hour, golden-hour window, and rain chance. Browser Geolocation is requested **only** when the user taps *Near Me* and calculated locally via Haversine.

---

## 7. Attribution & Legal Checklist

Place a clean **Credits & Data Sources** modal/footer link crediting:
* **Wikimedia Commons / Wikipedia** (CC BY / CC BY-SA author, license name, license URL, modification notice)
* **Open-Meteo** (CC BY 4.0)
* **OpenStreetMap / Overpass** (ODbL)
* **OpenFreeMap / MapLibre** (automatic map attribution control)
* **OpenRouteService**

---

## 8. Phased Build Roadmap

### Phase 1 — Visual Shell, Zero-Key Data & Instant Context
* Initialize **React + Vite + TypeScript + Tailwind CSS + Lucide React + Zod + `suncalc` + `modern-screenshot`**.
* Convert downloaded homepage images to `.webp` inside `public/images/`.
* Build BC Trail-inspired **Hero** (Option A dock + "Best right now" pill) and **Highlights Carousel** (unified search / AI capsule bar).
* Seed ~40–60 starter spots across all 7 zones (`metroCebu.ts`, `busayTch.ts`, `mactan.ts`, `southCebu.ts`, `northCebu.ts`, `westCebu.ts`, `islands.ts`).
* Wire all 4 build-time scripts (`syncWikiImages`, `syncElevation`, `syncEssentials`, `syncHolidays`).
* Ship **Open-Meteo Weather + Marine**, `suncalc`, **Photo / Field-Guide Cards**, **"Roll a Sidequest"**, and **Local Decoder Tooltips + Pocket Bisaya Bar**.

### Phase 2 — Map, Routing & Tie-Breakers
* Add filter-synced **MapLibre GL + OpenFreeMap** interactive map.
* Wire **Photon** debounced origin search + **`/api/route`** OpenRouteService proxy (with Haversine fallback) + opt-in **"Near Me"** distance sort.
* Ship `localStorage` **Laag List** with shareable URL query strings and **Spot-vs-Spot Quick Compare** drawer.
* Add **Suggest / Report Closed Spot** links.

### Phase 3 — Conversational AI & Shareable Layer
* Deploy **`/api/ai`** (Option B Gemini proxy with model fallback, optional OpenRouter fallback, prompt caching, strict JSON-ID grounding, and Option A fallback).
* Ship **Exportable Sidequest Poster** (`9:16` / `4:5` PNG download & clipboard copy).
* Ship **Sidequest Passport** (7-zone stamp progress + Zod-validated backup code).
* Expand spot entries across all 7 Cebu zones beyond the initial launch set.

---

## 9. Quick-Start Bootstrap Commands

```bash
npm create vite@latest cebu-sidequest -- --template react-ts
cd cebu-sidequest
npm install lucide-react maplibre-gl suncalc zod modern-screenshot
npm install -D tailwindcss @tailwindcss/vite sharp tsx @types/node
```