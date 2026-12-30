import { z } from 'zod';
import { haversineKm, type GeoPoint } from '@/lib/sidequest/distance';
import type { EnrichedLaagSpot } from '@/types/spot';

export interface RouteEstimate {
  distanceKm: number;
  durationMin: number;
  source: 'openrouteservice' | 'haversine';
  geometry: Array<[number, number]>; // [lng, lat] for GeoJSON LineString
  disclaimers: string[];
}

const ROUTE_CACHE_KEY = 'csq:routes:v1';
const CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;
const EST_CEBU_ROAD_KMH = 30;
const REQUEST_TIMEOUT_MS = 8000;

const RouteApiResponseSchema = z.object({
  distanceKm: z.number().nonnegative(),
  durationMin: z.number().nonnegative(),
  source: z.literal('openrouteservice'),
  geometry: z.array(z.tuple([z.number(), z.number()])).min(2),
});

interface StoredCacheEntry {
  ts: number;
  estimate: RouteEstimate;
}

const memoryCache = new Map<string, StoredCacheEntry>();

function buildCacheKey(origin: GeoPoint, dest: GeoPoint): string {
  return `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}->${dest.lat.toFixed(3)},${dest.lng.toFixed(3)}`;
}

function readCachedRoute(key: string): RouteEstimate | null {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.estimate;
  }

  try {
    const raw = window.localStorage.getItem(ROUTE_CACHE_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as Record<string, StoredCacheEntry>;
    const entry = record[key];
    if (!entry || Date.now() - entry.ts >= CACHE_TTL_MS) return null;
    memoryCache.set(key, entry);
    return entry.estimate;
  } catch {
    return null;
  }
}

function writeCachedRoute(key: string, estimate: RouteEstimate): void {
  const entry: StoredCacheEntry = { ts: Date.now(), estimate };
  memoryCache.set(key, entry);

  try {
    const raw = window.localStorage.getItem(ROUTE_CACHE_KEY);
    const record = raw ? (JSON.parse(raw) as Record<string, StoredCacheEntry>) : {};
    record[key] = entry;

    const entries = Object.entries(record).sort((a, b) => b[1].ts - a[1].ts);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHE_ENTRIES));
    window.localStorage.setItem(ROUTE_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function buildDisclaimers(
  spot: EnrichedLaagSpot,
  source: RouteEstimate['source']
): string[] {
  const notes: string[] = [];
  const needsBoat =
    spot.zone === 'islands' || spot.transpoAccess.includes('boat-needed');

  if (needsBoat) {
    notes.push('Involves a ferry or pump boat crossing—add port wait and sea travel time.');
  }
  if (spot.zone === 'busay-tch' || spot.roadNote) {
    notes.push('Steep climbs, curves, or rural road sections may slow travel beyond map estimates.');
  }
  if (source === 'haversine') {
    notes.push('Straight-line fallback estimate (road routing unavailable locally or quota reached).');
  } else {
    notes.push('Car routing estimate without live Cebu traffic or motorcycle lane shortcuts.');
  }

  return notes;
}

export function buildHaversineRoute(
  origin: GeoPoint,
  spot: EnrichedLaagSpot
): RouteEstimate {
  const distanceKm = haversineKm(
    origin.lat,
    origin.lng,
    spot.coords.lat,
    spot.coords.lng
  );
  const estRoadMinutes = Math.max(5, Math.round((distanceKm / EST_CEBU_ROAD_KMH) * 60));

  return {
    distanceKm,
    durationMin: estRoadMinutes,
    source: 'haversine',
    geometry: [
      [origin.lng, origin.lat],
      [spot.coords.lng, spot.coords.lat],
    ],
    disclaimers: buildDisclaimers(spot, 'haversine'),
  };
}

export async function fetchRouteEstimate(
  origin: GeoPoint,
  spot: EnrichedLaagSpot,
  signal?: AbortSignal
): Promise<RouteEstimate> {
  const needsBoat =
    spot.zone === 'islands' || spot.transpoAccess.includes('boat-needed');

  if (needsBoat) {
    return buildHaversineRoute(origin, spot);
  }

  const key = buildCacheKey(origin, spot.coords);
  const cached = readCachedRoute(key);
  if (cached) return cached;

  const timeoutController = new AbortController();
  const timer = window.setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);
  const onExternalAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: timeoutController.signal,
      body: JSON.stringify({
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: spot.coords.lat, lng: spot.coords.lng },
      }),
    });

    if (!response.ok) {
      return buildHaversineRoute(origin, spot);
    }

    const parsed = RouteApiResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return buildHaversineRoute(origin, spot);
    }

    const estimate: RouteEstimate = {
      ...parsed.data,
      disclaimers: buildDisclaimers(spot, 'openrouteservice'),
    };
    writeCachedRoute(key, estimate);
    return estimate;
  } catch {
    return buildHaversineRoute(origin, spot);
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function formatDurationMin(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}