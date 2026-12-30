import { z } from 'zod';
import type { OriginSelection } from './originPresets';

const PHOTON_ENDPOINT = 'https://photon.komoot.io/api/';
const CEBU_BIAS_LAT = 10.3157;
const CEBU_BIAS_LNG = 123.8854;
const CEBU_BBOX = '123.2,9.3,124.7,11.6';
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6000;

const PhotonResponseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z.object({
        name: z.string().optional(),
        street: z.string().optional(),
        district: z.string().optional(),
        city: z.string().optional(),
        county: z.string().optional(),
        state: z.string().optional(),
      }),
    })
  ),
});

interface CacheEntry {
  ts: number;
  items: OriginSelection[];
}

const searchCache = new Map<string, CacheEntry>();

function isWithinCebuBounds(lat: number, lng: number): boolean {
  return lat >= 9.3 && lat <= 11.6 && lng >= 123.2 && lng <= 124.7;
}

export async function searchCebuOrigins(
  rawQuery: string,
  signal?: AbortSignal
): Promise<OriginSelection[]> {
  const query = rawQuery.trim().slice(0, 80);
  if (query.length < 2) return [];

  const cacheKey = query.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.items;
  }

  const params = new URLSearchParams({
    q: query,
    limit: '6',
    lang: 'en',
    lat: String(CEBU_BIAS_LAT),
    lon: String(CEBU_BIAS_LNG),
    bbox: CEBU_BBOX,
  });

  const timeoutController = new AbortController();
  const timer = window.setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetch(`${PHOTON_ENDPOINT}?${params.toString()}`, {
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      throw new Error(`Photon lookup returned ${response.status}`);
    }

    const parsed = PhotonResponseSchema.safeParse(await response.json());
    if (!parsed.success) return [];

    const seen = new Set<string>();
    const results: OriginSelection[] = [];

    for (const feature of parsed.data.features) {
      const [lng, lat] = feature.geometry.coordinates;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isWithinCebuBounds(lat, lng)) {
        continue;
      }

      const props = feature.properties;
      const label =
        props.name ?? props.street ?? props.district ?? props.city ?? 'Cebu location';
      const sublabelParts = [
        props.district && props.district !== label ? props.district : null,
        props.city ?? props.county ?? props.state ?? null,
      ].filter((part): part is string => Boolean(part));

      const sublabel = sublabelParts.join(', ') || undefined;
      const dedupeKey = `${label.toLowerCase()}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      results.push({
        label,
        sublabel,
        point: { lat, lng },
        kind: 'photon',
      });
    }

    if (searchCache.size > 60) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey) searchCache.delete(oldestKey);
    }
    searchCache.set(cacheKey, { ts: Date.now(), items: results });

    return results;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}