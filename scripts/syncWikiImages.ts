import fs from 'node:fs/promises';
import path from 'node:path';
import { allSpots } from '../src/data/spots/index.ts';
import { WikiImageMapSchema, type WikiImageEntry } from '../src/types/spot.ts';
import { fetchWithRetry, isSafeHttpUrl, sleep, stripHtml } from './lib/utils.ts';

interface WikiApiPage {
  fullurl?: string;
  thumbnail?: { source?: string };
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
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

function getFirstPage(data: WikiApiResponse): WikiApiPage | undefined {
  const pages = data.query?.pages;
  if (!pages) return undefined;
  return Object.values(pages)[0];
}

async function fetchCommonsFile(commonsFile: string): Promise<WikiImageEntry | null> {
  const fileTitle = commonsFile.startsWith('File:') ? commonsFile : `File:${commonsFile}`;
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&redirects=1` +
    `&titles=${encodeURIComponent(fileTitle)}` +
    `&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`;

  const res = await fetchWithRetry(url);
  if (!res.ok) return null;

  const data = (await res.json()) as WikiApiResponse;
  const info = getFirstPage(data)?.imageinfo?.[0];
  const imgUrl = isSafeHttpUrl(info?.thumburl)
    ? info.thumburl
    : isSafeHttpUrl(info?.url)
      ? info.url
      : null;

  if (!imgUrl) return null;

  const meta = info?.extmetadata;
  const fallbackPage = `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle)}`;
  const sourcePage = isSafeHttpUrl(info?.descriptionurl) ? info.descriptionurl : fallbackPage;
  const licenseUrl = isSafeHttpUrl(meta?.LicenseUrl?.value) ? meta.LicenseUrl.value : undefined;

  return {
    url: imgUrl,
    artist: stripHtml(meta?.Artist?.value),
    license: stripHtml(meta?.LicenseShortName?.value, 'CC BY-SA'),
    ...(licenseUrl ? { licenseUrl } : {}),
    sourcePage,
  };
}

async function fetchWikipediaTitle(wikiTitle: string): Promise<WikiImageEntry | null> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&redirects=1` +
    `&titles=${encodeURIComponent(wikiTitle)}` +
    `&prop=pageimages|info&inprop=url&pithumbsize=960&pilicense=free&format=json`;

  const res = await fetchWithRetry(url);
  if (!res.ok) return null;

  const data = (await res.json()) as WikiApiResponse;
  const page = getFirstPage(data);
  const imgUrl = page?.thumbnail?.source;
  if (!isSafeHttpUrl(imgUrl)) return null;

  const fallbackPage = `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`;
  const sourcePage = isSafeHttpUrl(page?.fullurl) ? page.fullurl : fallbackPage;

  return {
    url: imgUrl,
    artist: 'Wikimedia Commons Contributor',
    license: 'Free License (check source)',
    sourcePage,
  };
}

async function run(): Promise<void> {
  const targets = allSpots.filter((s) => !s.localImage && (s.commonsFile || s.wikiTitle));
  const output: Record<string, WikiImageEntry> = {};

  for (const spot of targets) {
    try {
      const entry = spot.commonsFile
        ? await fetchCommonsFile(spot.commonsFile)
        : spot.wikiTitle
          ? await fetchWikipediaTitle(spot.wikiTitle)
          : null;

      if (entry) {
        output[spot.id] = entry;
        console.log(`OK   ${spot.id}`);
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