import fs from 'node:fs/promises';
import path from 'node:path';
import { allSpots } from '../src/data/spots/index.ts';
import {
  EssentialsMapSchema,
  type EssentialKind,
  type EssentialPin,
  type LaagSpot,
} from '../src/types/spot.ts';
import { fetchWithRetry, haversineKm, sleep } from './lib/utils.ts';

const OVERPASS_URL = 'https://overpass.private.coffee/api/interpreter';
const MAX_DISTANCE_KM = 10;
const MAX_PER_KIND = 2;
const BBOX_PAD_DEG = 0.09; // ~10 km padding around each latitude band

const KINDS: readonly EssentialKind[] = [
  'fuel',
  'atm',
  'pharmacy',
  'clinic',
  'convenience',
];

const DEFAULT_LABELS: Record<EssentialKind, string> = {
  fuel: 'Fuel station',
  atm: 'ATM',
  pharmacy: 'Pharmacy',
  clinic: 'Clinic',
  convenience: 'Convenience store',
};

interface OverpassElement {
  id?: number;
  type?: string;
  lat?: number;
  lon?: number;
  tags?: Record<string, string | undefined>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
  remark?: string;
}

interface PoiPoint {
  kind: EssentialKind;
  name: string;
  lat: number;
  lng: number;
}

interface BandDef {
  label: string;
  match: (spot: LaagSpot) => boolean;
}

const BANDS: readonly BandDef[] = [
  { label: 'south', match: (s) => s.coords.lat < 10.05 },
  { label: 'metro', match: (s) => s.coords.lat >= 10.05 && s.coords.lat < 10.5 },
  { label: 'mid', match: (s) => s.coords.lat >= 10.5 && s.coords.lat < 10.9 },
  { label: 'north', match: (s) => s.coords.lat >= 10.9 },
];

const QUERY_GROUPS: ReadonlyArray<{
  label: string;
  buildBody: (bbox: string) => string;
}> = [
  {
    label: 'fuel-pharmacy-clinic',
    buildBody: (bbox) =>
      [
        `node["amenity"="fuel"](${bbox});`,
        `node["amenity"="pharmacy"](${bbox});`,
        `node["amenity"="clinic"](${bbox});`,
      ].join('\n  '),
  },
  {
    label: 'atm',
    buildBody: (bbox) => `node["amenity"="atm"](${bbox});`,
  },
  {
    label: 'convenience',
    buildBody: (bbox) => `node["shop"="convenience"](${bbox});`,
  },
];

function resolveKind(tags?: Record<string, string | undefined>): EssentialKind | null {
  if (!tags) return null;
  if (tags.amenity === 'fuel') return 'fuel';
  if (tags.amenity === 'atm') return 'atm';
  if (tags.amenity === 'pharmacy') return 'pharmacy';
  if (tags.amenity === 'clinic') return 'clinic';
  if (tags.shop === 'convenience') return 'convenience';
  return null;
}

function computeBbox(spots: readonly LaagSpot[]): string {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const spot of spots) {
    if (spot.coords.lat < minLat) minLat = spot.coords.lat;
    if (spot.coords.lat > maxLat) maxLat = spot.coords.lat;
    if (spot.coords.lng < minLng) minLng = spot.coords.lng;
    if (spot.coords.lng > maxLng) maxLng = spot.coords.lng;
  }

  return [
    (minLat - BBOX_PAD_DEG).toFixed(4),
    (minLng - BBOX_PAD_DEG).toFixed(4),
    (maxLat + BBOX_PAD_DEG).toFixed(4),
    (maxLng + BBOX_PAD_DEG).toFixed(4),
  ].join(',');
}

async function run(): Promise<void> {
  const buckets: Record<EssentialKind, PoiPoint[]> = {
    fuel: [],
    atm: [],
    pharmacy: [],
    clinic: [],
    convenience: [],
  };
  const seenKeys = new Set<string>();
  const failedChunks: string[] = [];

  for (const band of BANDS) {
    const bandSpots = allSpots.filter(band.match);
    if (bandSpots.length === 0) continue;
    const bbox = computeBbox(bandSpots);

    for (const group of QUERY_GROUPS) {
      const chunkLabel = `${band.label}/${group.label}`;
      const query = `
[out:json][timeout:35];
(
  ${group.buildBody(bbox)}
);
out body;
`.trim();

      try {
        const res = await fetchWithRetry(
          OVERPASS_URL,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            },
            body: new URLSearchParams({ data: query }).toString(),
          },
          { retries: 2, timeoutMs: 45_000, baseDelayMs: 3_000 }
        );

        if (!res.ok) {
          console.warn(`WARN ${chunkLabel}: Overpass returned HTTP ${res.status}`);
          failedChunks.push(chunkLabel);
        } else {
          const data = (await res.json()) as OverpassResponse;
          if (data.remark) {
            console.warn(`WARN ${chunkLabel}: Overpass remark — ${data.remark}`);
            failedChunks.push(chunkLabel);
          }

          const elements = data.elements ?? [];
          let added = 0;

          for (const el of elements) {
            const kind = resolveKind(el.tags);
            if (!kind || typeof el.lat !== 'number' || typeof el.lon !== 'number') {
              continue;
            }
            const dedupeKey =
              typeof el.id === 'number'
                ? `${el.type ?? 'node'}/${el.id}`
                : `${kind}:${el.lat.toFixed(5)},${el.lon.toFixed(5)}`;
            if (seenKeys.has(dedupeKey)) continue;
            seenKeys.add(dedupeKey);

            const rawName = el.tags?.name ?? el.tags?.brand ?? el.tags?.operator;
            const name = rawName?.trim() || DEFAULT_LABELS[kind];
            buckets[kind].push({ kind, name, lat: el.lat, lng: el.lon });
            added += 1;
          }

          console.log(`OK   ${chunkLabel} (raw=${elements.length}, +${added} POIs)`);
        }
      } catch (err) {
        console.warn(
          `WARN ${chunkLabel}:`,
          err instanceof Error ? err.message : err
        );
        failedChunks.push(chunkLabel);
      }

      await sleep(1_500);
    }
  }

  const output: Record<string, EssentialPin[]> = {};

  for (const spot of allSpots) {
    const pins: EssentialPin[] = [];

    for (const kind of KINDS) {
      const nearest = buckets[kind]
        .map((poi) => ({
          kind: poi.kind,
          name: poi.name,
          lat: Number(poi.lat.toFixed(5)),
          lng: Number(poi.lng.toFixed(5)),
          distanceKm: Number(
            haversineKm(spot.coords.lat, spot.coords.lng, poi.lat, poi.lng).toFixed(2)
          ),
        }))
        .filter((pin) => pin.distanceKm <= MAX_DISTANCE_KM)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, MAX_PER_KIND);

      pins.push(...nearest);
    }

    output[spot.id] = pins.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  const validated = EssentialsMapSchema.parse(output);
  const outPath = path.resolve(process.cwd(), 'src', 'data', 'essentials.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(validated, null, 2), 'utf-8');

  const totalIndexed = KINDS.reduce((acc, k) => acc + buckets[k].length, 0);
  const withPins = Object.values(validated).filter((pins) => pins.length > 0).length;
  console.log(
    `\nIndexed ${totalIndexed} Cebu POIs -> essentials populated for ${withPins}/${allSpots.length} spots.`
  );
  if (failedChunks.length > 0) {
    console.warn(`Partial run — failed chunks: ${failedChunks.join(', ')}`);
  }
}

run().catch((err: unknown) => {
  console.error('syncEssentials failed:', err);
  process.exitCode = 1;
});