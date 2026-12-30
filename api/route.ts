interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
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

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (!value) return 'unknown';
  return value.split(',')[0]?.trim() || 'unknown';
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

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.status(429).json({ error: 'Too many route requests. Try again shortly.' });
    return;
  }

  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'Routing service not configured' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > 2048) {
      res.status(413).json({ error: 'Request payload too large' });
      return;
    }
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
  }

  if (!parsedBody || typeof parsedBody !== 'object') {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const { origin, destination } = parsedBody as Record<string, unknown>;
  if (!isValidCebuPoint(origin) || !isValidCebuPoint(destination)) {
    res.status(400).json({ error: 'Origin and destination must be within Cebu bounds' });
    return;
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
      res.status(502).json({ error: 'Upstream routing unavailable' });
      return;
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
      res.status(502).json({ error: 'Malformed upstream route response' });
      return;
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
      res.status(502).json({ error: 'Insufficient route geometry' });
      return;
    }

    res.status(200).json({
      distanceKm: Number((distanceM / 1000).toFixed(2)),
      durationMin: Math.max(1, Math.round(durationS / 60)),
      source: 'openrouteservice',
      geometry: downsampleCoordinates(cleanCoords),
    });
  } catch {
    res.status(504).json({ error: 'Routing request timed out' });
  }
}