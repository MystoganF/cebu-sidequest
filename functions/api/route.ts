import { isAllowedOrigin } from '../../src/lib/ai/sidequestAiCore';

interface Env {
  ORS_API_KEY?: string;
  ALLOWED_ORIGINS?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface PointInput {
  lat: number;
  lng: number;
}

interface OrsGeoJson {
  features?: Array<{
    geometry?: {
      coordinates?: unknown;
    };
    properties?: {
      summary?: {
        distance?: number;
        duration?: number;
      };
    };
  }>;
}

const ORS_DIRECTIONS_URL =
  'https://api.openrouteservice.org/v2/directions/driving-car/geojson';
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 30;
const MAX_GEOMETRY_POINTS = 280;
const MAX_BODY_BYTES = 2048;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function jsonResponse(
  payload: unknown,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();

  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }

  const current = rateBuckets.get(ip);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  if (current.count >= RATE_LIMIT_MAX) return true;
  current.count += 1;
  return false;
}

function isValidCebuPoint(input: unknown): input is PointInput {
  if (!input || typeof input !== 'object') return false;
  const candidate = input as Record<string, unknown>;
  const lat = candidate.lat;
  const lng = candidate.lng;
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 9.3 &&
    lat <= 11.6 &&
    lng >= 123.2 &&
    lng <= 124.7
  );
}

function downsampleCoordinates(
  raw: Array<[number, number]>
): Array<[number, number]> {
  if (raw.length <= MAX_GEOMETRY_POINTS) return raw;
  const step = (raw.length - 1) / (MAX_GEOMETRY_POINTS - 1);
  const sampled: Array<[number, number]> = [];
  for (let i = 0; i < MAX_GEOMETRY_POINTS - 1; i += 1) {
    const point = raw[Math.round(i * step)];
    if (point) sampled.push(point);
  }
  const last = raw[raw.length - 1];
  if (last) sampled.push(last);
  return sampled;
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  const explicitOrigins = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (
    !isAllowedOrigin(
      request.headers.get('origin') ?? undefined,
      request.headers.get('host') ?? undefined,
      explicitOrigins
    )
  ) {
    return jsonResponse({ error: 'Origin not allowed' }, 403);
  }

  if (isRateLimited(getClientIp(request))) {
    return jsonResponse(
      { error: 'Too many route requests. Try again shortly.' },
      429
    );
  }

  const apiKey = env.ORS_API_KEY;
  if (!apiKey) {
    return jsonResponse({ error: 'Routing service not configured' }, 503);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large' }, 413);
  }

  let parsedBody: unknown;
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : undefined;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  if (!parsedBody || typeof parsedBody !== 'object') {
    return jsonResponse({ error: 'Invalid request body' }, 400);
  }

  const { origin, destination } = parsedBody as Record<string, unknown>;
  if (!isValidCebuPoint(origin) || !isValidCebuPoint(destination)) {
    return jsonResponse(
      { error: 'Origin and destination must be within Cebu bounds' },
      400
    );
  }

  try {
    const upstream = await fetch(ORS_DIRECTIONS_URL, {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(7000),
      body: JSON.stringify({
        coordinates: [
          [origin.lng, origin.lat],
          [destination.lng, destination.lat],
        ],
      }),
    });

    if (!upstream.ok) {
      return jsonResponse({ error: 'Upstream routing unavailable' }, 502);
    }

    const data = (await upstream.json()) as OrsGeoJson;
    const feature = data.features?.[0];
    const distanceM = feature?.properties?.summary?.distance;
    const durationS = feature?.properties?.summary?.duration;
    const rawCoords = feature?.geometry?.coordinates;

    if (
      typeof distanceM !== 'number' ||
      typeof durationS !== 'number' ||
      !Array.isArray(rawCoords) ||
      rawCoords.length < 2
    ) {
      return jsonResponse({ error: 'Malformed upstream route response' }, 502);
    }

    const cleanCoords: Array<[number, number]> = [];
    for (const coord of rawCoords) {
      if (
        Array.isArray(coord) &&
        coord.length >= 2 &&
        typeof coord[0] === 'number' &&
        typeof coord[1] === 'number' &&
        Number.isFinite(coord[0]) &&
        Number.isFinite(coord[1])
      ) {
        cleanCoords.push([coord[0], coord[1]]);
      }
    }

    if (cleanCoords.length < 2) {
      return jsonResponse({ error: 'Insufficient route geometry' }, 502);
    }

    return jsonResponse(
      {
        distanceKm: Number((distanceM / 1000).toFixed(2)),
        durationMin: Math.max(1, Math.round(durationS / 60)),
        source: 'openrouteservice',
        geometry: downsampleCoordinates(cleanCoords),
      },
      200
    );
  } catch {
    return jsonResponse({ error: 'Routing request timed out' }, 504);
  }
}

export function onRequest(): Response {
  return jsonResponse({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
}
