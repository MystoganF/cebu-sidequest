import { z } from 'zod';
import { haversineKm, type GeoPoint } from '@/lib/sidequest/distance';

export type PlanRouteProvider = 'ors' | 'estimate';

export interface PlanWaypoint {
  label: string;
  point: GeoPoint;
  spotId?: string;
  order: number; // 0 = origin, 1..N = stops
}

export interface PlanRouteLeg {
  fromLabel: string;
  toLabel: string;
  from: GeoPoint;
  to: GeoPoint;
  distanceKm: number;
  durationMin: number;
  provider: PlanRouteProvider;
}

export interface PlanRouteResult {
  geometry: Array<[number, number]>; // [lng, lat] GeoJSON order
  totalDistanceKm: number;
  totalDurationMin: number;
  legs: PlanRouteLeg[];
  waypoints: PlanWaypoint[];
  provider: PlanRouteProvider;
}

const PLAN_ROUTE_CACHE_KEY = 'csq:plan-routes:v1';
const CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;
const LEG_TIMEOUT_MS = 7000;

// Conservative Cebu provincial estimate when /api/route is unavailable
const WINDING_FACTOR = 1.28;
const EST_ROAD_KMH = 34;

const LegApiResponseSchema = z.object({
  distanceKm: z.number().nonnegative(),
  durationMin: z.number().nonnegative(),
  source: z.literal('openrouteservice'),
  geometry: z.array(z.tuple([z.number(), z.number()])).min(2),
});

interface CachedPlanRouteEntry {
  ts: number;
  result: PlanRouteResult;
}

const memoryCache = new Map<string, CachedPlanRouteEntry>();

function buildWaypointsKey(waypoints: readonly PlanWaypoint[]): string {
  return waypoints
    .map((w) => `${w.point.lat.toFixed(3)},${w.point.lng.toFixed(3)}`)
    .join('->');
}

function readCachedPlanRoute(key: string): PlanRouteResult | null {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.result;
  }

  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(PLAN_ROUTE_CACHE_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as Record<string, CachedPlanRouteEntry>;
    const entry = record[key];
    if (!entry || Date.now() - entry.ts >= CACHE_TTL_MS) return null;
    memoryCache.set(key, entry);
    return entry.result;
  } catch {
    return null;
  }
}

function writeCachedPlanRoute(key: string, result: PlanRouteResult): void {
  const entry: CachedPlanRouteEntry = { ts: Date.now(), result };
  memoryCache.set(key, entry);

  if (typeof window === 'undefined') return;

  try {
    const raw = window.localStorage.getItem(PLAN_ROUTE_CACHE_KEY);
    const record = raw ? (JSON.parse(raw) as Record<string, CachedPlanRouteEntry>) : {};
    record[key] = entry;
    const trimmed = Object.entries(record)
      .sort((a, b) => b[1].ts - a[1].ts)
      .slice(0, MAX_CACHE_ENTRIES);
    window.localStorage.setItem(
      PLAN_ROUTE_CACHE_KEY,
      JSON.stringify(Object.fromEntries(trimmed))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function estimateLeg(from: PlanWaypoint, to: PlanWaypoint): {
  leg: PlanRouteLeg;
  geometry: Array<[number, number]>;
} {
  const straightKm = haversineKm(
    from.point.lat,
    from.point.lng,
    to.point.lat,
    to.point.lng
  );
  const distanceKm = Number((straightKm * WINDING_FACTOR).toFixed(2));
  const durationMin = Math.max(5, Math.round((distanceKm / EST_ROAD_KMH) * 60));

  return {
    leg: {
      fromLabel: from.label,
      toLabel: to.label,
      from: from.point,
      to: to.point,
      distanceKm,
      durationMin,
      provider: 'estimate',
    },
    geometry: [
      [from.point.lng, from.point.lat],
      [to.point.lng, to.point.lat],
    ],
  };
}

async function fetchLegRoute(
  from: PlanWaypoint,
  to: PlanWaypoint,
  signal?: AbortSignal
): Promise<{
  leg: PlanRouteLeg;
  geometry: Array<[number, number]>;
}> {
  if (typeof fetch === 'undefined') {
    return estimateLeg(from, to);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LEG_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const res = await fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        origin: { lat: from.point.lat, lng: from.point.lng },
        destination: { lat: to.point.lat, lng: to.point.lng },
      }),
    });

    if (!res.ok) {
      return estimateLeg(from, to);
    }

    const parsed = LegApiResponseSchema.safeParse(await res.json());
    if (!parsed.success) {
      return estimateLeg(from, to);
    }

    return {
      leg: {
        fromLabel: from.label,
        toLabel: to.label,
        from: from.point,
        to: to.point,
        distanceKm: parsed.data.distanceKm,
        durationMin: parsed.data.durationMin,
        provider: 'ors',
      },
      geometry: parsed.data.geometry,
    };
  } catch {
    return estimateLeg(from, to);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function buildEstimatePlanRoute(
  waypoints: readonly PlanWaypoint[]
): PlanRouteResult {
  const legs: PlanRouteLeg[] = [];
  const geometry: Array<[number, number]> = [];
  let totalDistanceKm = 0;
  let totalDurationMin = 0;

  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const from = waypoints[i]!;
    const to = waypoints[i + 1]!;
    const res = estimateLeg(from, to);
    legs.push(res.leg);
    totalDistanceKm += res.leg.distanceKm;
    totalDurationMin += res.leg.durationMin;

    for (const coord of res.geometry) {
      const prev = geometry[geometry.length - 1];
      if (!prev || prev[0] !== coord[0] || prev[1] !== coord[1]) {
        geometry.push(coord);
      }
    }
  }

  return {
    geometry,
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    totalDurationMin: Math.round(totalDurationMin),
    legs,
    waypoints: [...waypoints],
    provider: 'estimate',
  };
}

/**
 * Computes a multi-stop road route by chaining sequential 2-point requests
 * to `/api/route` (OpenRouteService / OSM network). Falls back smoothly per-leg
 * to Haversine winding-factor estimates whenever `/api/route` is unavailable.
 */
export async function computePlanRoute(
  waypoints: readonly PlanWaypoint[],
  signal?: AbortSignal
): Promise<PlanRouteResult> {
  if (waypoints.length < 2) {
    return {
      geometry: waypoints.map((w) => [w.point.lng, w.point.lat]),
      totalDistanceKm: 0,
      totalDurationMin: 0,
      legs: [],
      waypoints: [...waypoints],
      provider: 'estimate',
    };
  }

  const key = buildWaypointsKey(waypoints);
  const cached = readCachedPlanRoute(key);
  if (cached) {
    return { ...cached, waypoints: [...waypoints] };
  }

  const legs: PlanRouteLeg[] = [];
  const geometry: Array<[number, number]> = [];
  let totalDistanceKm = 0;
  let totalDurationMin = 0;
  let allOrs = true;

  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const from = waypoints[i]!;
    const to = waypoints[i + 1]!;
    const res = await fetchLegRoute(from, to, signal);
    if (res.leg.provider !== 'ors') allOrs = false;
    legs.push(res.leg);
    totalDistanceKm += res.leg.distanceKm;
    totalDurationMin += res.leg.durationMin;

    for (const coord of res.geometry) {
      const prev = geometry[geometry.length - 1];
      if (!prev || prev[0] !== coord[0] || prev[1] !== coord[1]) {
        geometry.push(coord);
      }
    }
  }

  const result: PlanRouteResult = {
    geometry,
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    totalDurationMin: Math.round(totalDurationMin),
    legs,
    waypoints: [...waypoints],
    provider: allOrs ? 'ors' : 'estimate',
  };

  if (!signal?.aborted) {
    writeCachedPlanRoute(key, result);
  }

  return result;
}

export function buildOsmDirectionsUrl(from: GeoPoint, to: GeoPoint): string {
  const fromStr = `${from.lat.toFixed(5)}%2C${from.lng.toFixed(5)}`;
  const toStr = `${to.lat.toFixed(5)}%2C${to.lng.toFixed(5)}`;
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${fromStr}%3B${toStr}`;
}

export function formatPlanDuration(minutes: number): string {
  const safeMin = Math.max(0, Math.round(minutes));
  if (safeMin < 60) return `${safeMin}m`;
  const hrs = Math.floor(safeMin / 60);
  const rem = safeMin % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

/**
 * Parses a clock string like "2:45 PM", "2:45–3:15 PM", or "5:38 pm"
 * into minutes past midnight. Returns null if unparseable.
 */
export function parseClockMinutes(raw: string | undefined): number | null {
  if (!raw) return null;
  const match = raw.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (minutes < 0 || minutes > 59 || hours < 0 || hours > 23) return null;

  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

/**
 * Checks whether departing at `bestLeaveTime` and driving `oneWayDriveMin`
 * arrives too close to or after `sunsetTime`.
 */
export function checkSunsetTiming(
  bestLeaveTime: string | undefined,
  oneWayDriveMin: number,
  sunsetTime: string | undefined
): { tight: boolean; label: string } | null {
  const leaveMin = parseClockMinutes(bestLeaveTime);
  const sunsetMin = parseClockMinutes(sunsetTime);
  if (leaveMin === null || sunsetMin === null || oneWayDriveMin <= 0) {
    return null;
  }

  // Only flag afternoon/evening arrivals near sunset
  const etaMin = leaveMin + oneWayDriveMin;
  if (etaMin < sunsetMin - 20) return null;

  if (etaMin >= sunsetMin) {
    return {
      tight: true,
      label: 'Past sunset — leave earlier',
    };
  }

  return {
    tight: true,
    label: 'Tight for sunset — leave earlier',
  };
}
