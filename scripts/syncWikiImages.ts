import fs from 'node:fs/promises';
import path from 'node:path';
import { allSpots } from '../src/data/spots/index.ts';
import { WikiImageMapSchema, type WikiImageEntry } from '../src/types/spot.ts';
import { fetchWithRetry, isSafeHttpUrl, sleep, stripHtml } from './lib/utils.ts';

interface WikiApiPage {
  title?: string;
  fullurl?: string;
  thumbnail?: { source?: string };
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    mime?: string;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
      LicenseUrl?: { value?: string };
    };
  }>;
}

interface WikiApiResponse {
  query?: {
    pages?: Record<string, WikiApiPage>;
  };
}

// Ordered short-to-broad Wikimedia Commons search queries for spots lacking a direct photo
const COMMONS_SEARCH_QUERIES: Record<string, readonly string[]> = {
  'mactan-shrine': ['Mactan Shrine', 'Lapu-Lapu monument Mactan'],
  'yap-sandiego-house': ['Yap-Sandiego', 'Yap Sandiego house Cebu'],
  'boljoon-patrocinio-church': ['Patrocinio de Maria Boljoon', 'Boljoon church'],
  'inambakan-falls': ['Inambakan Falls', 'Inambakan Ginatilan'],
  'aguinid-falls': ['Aguinid Falls', 'Aguinid Samboan'],
  'tumalog-falls': ['Tumalog Falls', 'Tumalog Oslob'],
  'kandungaw-peak': ['Kandungaw Peak', 'Kandungaw Dalaguete'],
  'bojo-river-aloguinsan': ['Bojo River Aloguinsan', 'Bojo River'],
  'hermits-cove-aloguinsan': ["Hermit's Cove Aloguinsan", 'Hermits Cove Cebu'],
  'hidden-beach-aloguinsan': ['Hidden Beach Aloguinsan', 'Aloguinsan beach'],
  'molobolo-spring-tuburan': ['Molobolo Spring', 'Tuburan Cebu spring'],
  'maravilla-beach-tabuelan': ['Maravilla Beach Tabuelan', 'Tabuelan beach Cebu'],
  'white-beach-moalboal': ['Basdaku Moalboal', 'White Beach Moalboal'],
  'camotes-lake-danao': ['Lake Danao Camotes', 'Lake Danao Pacijan'],
  'ten-thousand-roses': ['10000 Roses Cordova', 'Cordova Cebu roses'],
  'mountain-view-park': ['Mountain View Busay', 'Busay Cebu view'],
  'la-vie-in-the-sky': ['La Vie in the Sky Cebu', 'Busay Cebu City'],
  'buwakan-ni-alejandra': ['Buwakan ni Alejandra', 'Balamban Cebu garden'],
  'west-35-balamban': ['West 35 Balamban', 'Transcentral Highway Balamban'],
  'danasan-eco-park': ['Danasan Eco Adventure', 'Danao Cebu'],
  'san-remigio-lapyahan': ['San Remigio Cebu beach', 'Lapyahan San Remigio'],
  'maya-port-daanbantayan': ['Maya Port Daanbantayan', 'Daanbantayan Cebu coast'],
  'bogo-plaza-coast': ['Bogo City Cebu', 'Bogo Cebu bay'],
  'sogod-coast-stops': ['Sogod Cebu', 'Sogod highway Cebu'],
  'san-vicente-marine-sanctuary': ['Olango Island sanctuary', 'Olango Island Cebu'],
  'marigondon-beach-strip': ['Marigondon Lapu-Lapu', 'Lapu-Lapu beach Cebu'],
};

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PHOTO_EXT_RE = /\.(jpe?g|png|webp)(\?|$)/i;
const SKIP_TITLE_RE =
  /map|logo|icon|coat[_\s]of[_\s]arms|flag|plaque|seal|diagram|chart|signature|stamp|locator/i;

// Known off-topic Wikimedia files that should never be matched by sync:wiki
const DENIED_COMMONS_FILES = new Set(
  [
    'Basak-Marigondon_Road_in_Lapu-Lapu_City_(2023-12-03).jpg',
    'Carcar_New_City_Hall.jpg',
    'Chixboy_Busay_June_2025_001.jpg',
    'Felixbertos_2022_04_001.jpg',
  ].map((name) => name.toLowerCase().replace(/_/g, ' '))
);

function isDeniedCommonsResult(titleOrUrl: string): boolean {
  let decoded = titleOrUrl;
  try {
    decoded = decodeURIComponent(titleOrUrl);
  } catch {
    // Keep raw string if malformed URI
  }
  const normalized = decoded
    .replace(/^File:/i, '')
    .toLowerCase()
    .replace(/_/g, ' ');
  for (const denied of DENIED_COMMONS_FILES) {
    if (normalized.includes(denied)) return true;
  }
  return false;
}

function getFirstPage(data: WikiApiResponse): WikiApiPage | undefined {
  const pages = data.query?.pages;
  if (!pages) return undefined;
  return Object.values(pages)[0];
}

function toEntryFromImageInfo(
  page: WikiApiPage,
  fallbackTitle: string
): WikiImageEntry | null {
  const info = page.imageinfo?.[0];
  if (info?.mime && !ALLOWED_MIMES.has(info.mime)) return null;

  const imgUrl = isSafeHttpUrl(info?.thumburl)
    ? info.thumburl
    : isSafeHttpUrl(info?.url)
      ? info.url
      : null;

  if (!imgUrl || (!info?.mime && !PHOTO_EXT_RE.test(imgUrl))) return null;

  const meta = info?.extmetadata;
  const fallbackPage = `https://commons.wikimedia.org/wiki/${encodeURIComponent(
    page.title ?? fallbackTitle
  )}`;
  const sourcePage = isSafeHttpUrl(info?.descriptionurl)
    ? info.descriptionurl
    : fallbackPage;
  const licenseUrl = isSafeHttpUrl(meta?.LicenseUrl?.value)
    ? meta.LicenseUrl.value
    : undefined;

  return {
    url: imgUrl,
    artist: stripHtml(meta?.Artist?.value),
    license: stripHtml(meta?.LicenseShortName?.value, 'CC BY-SA'),
    ...(licenseUrl ? { licenseUrl } : {}),
    sourcePage,
  };
}

async function fetchCommonsFile(
  commonsFile: string
): Promise<{ entry: WikiImageEntry; matchedTitle: string } | null> {
  const fileTitle = commonsFile.startsWith('File:') ? commonsFile : `File:${commonsFile}`;
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&redirects=1` +
    `&titles=${encodeURIComponent(fileTitle)}` +
    `&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=960&format=json&origin=*`;

  const res = await fetchWithRetry(url);
  if (!res.ok) {
    console.warn(`  [commons file HTTP ${res.status}] ${fileTitle}`);
    return null;
  }

  const data = (await res.json()) as WikiApiResponse;
  const page = getFirstPage(data);
  if (!page) return null;
  const entry = toEntryFromImageInfo(page, fileTitle);
  return entry ? { entry, matchedTitle: page.title ?? fileTitle } : null;
}

async function fetchWikipediaTitle(
  wikiTitle: string
): Promise<{ entry: WikiImageEntry; matchedTitle: string } | null> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&redirects=1` +
    `&titles=${encodeURIComponent(wikiTitle)}` +
    `&prop=pageimages|info&inprop=url&pithumbsize=960&pilicense=free&format=json&origin=*`;

  const res = await fetchWithRetry(url);
  if (!res.ok) {
    console.warn(`  [wiki title HTTP ${res.status}] ${wikiTitle}`);
    return null;
  }

  const data = (await res.json()) as WikiApiResponse;
  const page = getFirstPage(data);
  const imgUrl = page?.thumbnail?.source;
  if (!isSafeHttpUrl(imgUrl)) return null;

  const fallbackPage = `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`;
  const sourcePage = isSafeHttpUrl(page?.fullurl) ? page.fullurl : fallbackPage;

  return {
    entry: {
      url: imgUrl,
      artist: 'Wikimedia Commons Contributor',
      license: 'Free License (check source)',
      sourcePage,
    },
    matchedTitle: `wp:${wikiTitle}`,
  };
}

async function searchCommonsPhoto(
  queries: readonly string[]
): Promise<{ entry: WikiImageEntry; matchedTitle: string } | null> {
  for (const query of queries) {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query` +
      `&generator=search&gsrnamespace=6&gsrlimit=8` +
      `&gsrsearch=${encodeURIComponent(query)}` +
      `&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=960&format=json&origin=*`;

    const res = await fetchWithRetry(url);
    if (!res.ok) {
      console.warn(`  [commons search HTTP ${res.status}] "${query}"`);
      continue;
    }

    const data = (await res.json()) as WikiApiResponse;
    const pages = Object.values(data.query?.pages ?? {});
    for (const page of pages) {
      const title = page.title ?? '';
      if (SKIP_TITLE_RE.test(title) || isDeniedCommonsResult(title)) continue;
      const entry = toEntryFromImageInfo(page, query);
      if (entry && !isDeniedCommonsResult(entry.url)) {
        return { entry, matchedTitle: title };
      }
    }

    await sleep(250);
  }

  return null;
}

async function run(): Promise<void> {
  const targets = allSpots.filter(
    (s) =>
      !s.localImage &&
      (s.commonsFile || s.wikiTitle || Boolean(COMMONS_SEARCH_QUERIES[s.id]))
  );
  const output: Record<string, WikiImageEntry> = {};

  for (const spot of targets) {
    try {
      let result: { entry: WikiImageEntry; matchedTitle: string } | null = null;
      if (spot.commonsFile) {
        result = await fetchCommonsFile(spot.commonsFile);
      }
      if (!result && spot.wikiTitle) {
        result = await fetchWikipediaTitle(spot.wikiTitle);
      }
      if (!result && COMMONS_SEARCH_QUERIES[spot.id]) {
        result = await searchCommonsPhoto(COMMONS_SEARCH_QUERIES[spot.id]!);
      }

      if (
        result &&
        !isDeniedCommonsResult(result.matchedTitle) &&
        !isDeniedCommonsResult(result.entry.url)
      ) {
        output[spot.id] = result.entry;
        console.log(`OK   ${spot.id}  -> ${result.matchedTitle}`);
      } else {
        console.log(`MISS ${spot.id}`);
      }
    } catch (err) {
      console.warn(`ERR  ${spot.id}:`, err instanceof Error ? err.message : err);
    }

    await sleep(350);
  }

  const validated = WikiImageMapSchema.parse(output);
  const outPath = path.resolve(process.cwd(), 'src', 'data', 'wikiImages.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(validated, null, 2), 'utf-8');
  console.log(`\nSaved ${Object.keys(validated).length}/${targets.length} Wikimedia images.`);
}

run().catch((err: unknown) => {
  console.error('syncWikiImages failed:', err);
  process.exitCode = 1;
});
