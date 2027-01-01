# Missing Spot Photos Checklist (20 Spots)

All 20 spots below currently render the styled `SpotImage` topographic/category fallback until a verified photo is added.

## How to Add Local Photos
1. Drop your `.jpg`, `.jpeg`, `.png`, or `.webp` source file into `raw-images/` using the `spot-<slug>` prefix (for example `raw-images/spot-mactan-shrine.jpg`).
2. Run `npm.cmd run images:convert` to generate the `900×1125` WebP inside `public/images/highlights/spot-<slug>.webp`.
3. Add `localImage: '/images/highlights/spot-<slug>.webp'` and `photoCredit: '...'` to the spot entry in `src/data/spots/*.ts`. Once `localImage` is set, it automatically overrides both `SpotImage` and `wikiImages.json`.

---

## Priority Batch (6 Spots)

- [ ] `mactan-shrine` — **Mactan Shrine** (`mactan` · Lapu-Lapu City)
  - Source file: `raw-images/spot-mactan-shrine.jpg` → `public/images/highlights/spot-mactan-shrine.webp`
- [ ] `ten-thousand-roses` — **10,000 Roses Cafe & Cordova Pier** (`mactan` · Cordova)
  - Source file: `raw-images/spot-ten-thousand-roses.jpg` → `public/images/highlights/spot-ten-thousand-roses.webp`
- [ ] `la-vie-in-the-sky` — **La Vie in the Sky** (`busay-tch` · Cebu City)
  - Source file: `raw-images/spot-la-vie-in-the-sky.jpg` → `public/images/highlights/spot-la-vie-in-the-sky.webp`
- [ ] `kandungaw-peak` — **Kandungaw Peak** (`south` · Dalaguete)
  - Source file: `raw-images/spot-kandungaw-peak.jpg` → `public/images/highlights/spot-kandungaw-peak.webp`
- [ ] `aguinid-falls` — **Aguinid Falls** (`south` · Samboan)
  - Source file: `raw-images/spot-aguinid-falls.jpg` → `public/images/highlights/spot-aguinid-falls.webp`
- [ ] `maravilla-beach-tabuelan` — **Maravilla Beach** (`west` · Tabuelan)
  - Source file: `raw-images/spot-maravilla-beach-tabuelan.jpg` → `public/images/highlights/spot-maravilla-beach-tabuelan.webp`

---

## Remaining Queue (14 Spots)

- [ ] `mountain-view-park` — **Mountain View Nature's Park** (`busay-tch` · Cebu City) — *(cleared off-topic Wikimedia match)*
- [ ] `buwakan-ni-alejandra` — **Buwakan ni Alejandra** (`busay-tch` · Balamban) — *(cleared off-topic Wikimedia match)*
- [ ] `west-35-balamban` — **West 35 Eco Mountain Resort** (`busay-tch` · Balamban)
- [ ] `marigondon-beach-strip` — **Marigondon Coast & Resort Strip** (`mactan` · Lapu-Lapu City) — *(cleared off-topic Wikimedia match)*
- [ ] `carcar-heritage-rotunda` — **Carcar Heritage Plaza & Rotunda** (`south` · Carcar City) — *(cleared off-topic Wikimedia match)*
- [ ] `danasan-eco-park` — **Danasan Eco Adventure Park** (`north` · Danao City)
- [ ] `sogod-coast-stops` — **Sogod Coastal Viewpoints** (`north` · Sogod)
- [ ] `san-remigio-lapyahan` — **Lapyahan sa San Remigio** (`north` · San Remigio)
- [ ] `bogo-plaza-coast` — **Bogo City Baywalk & Heritage Plaza** (`north` · Bogo City)
- [ ] `maya-port-daanbantayan` — **Maya Port & Bagay Coast** (`north` · Daanbantayan)
- [ ] `hermits-cove-aloguinsan` — **Hermit's Cove** (`west` · Aloguinsan)
- [ ] `hidden-beach-aloguinsan` — **Hidden Beach Aloguinsan** (`west` · Aloguinsan)
- [ ] `molobolo-spring-tuburan` — **Molobolo Cold Spring** (`west` · Tuburan)
- [ ] `camotes-lake-danao` — **Lake Danao Park** (`islands` · San Francisco)
