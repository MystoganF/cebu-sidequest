import { allSpots } from '../src/data/spots/index';
import {
  DEFAULT_GEMINI_MODEL,
  MAX_AI_BODY_BYTES,
  isAllowedOrigin,
  parseGeminiApiKeys,
  runSidequestAi,
} from '../src/lib/ai/sidequestAiCore';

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

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 10;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getSingleHeader(
  req: ApiRequest,
  name: string
): string | undefined {
  const value = req.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

function getClientIp(req: ApiRequest): string {
  const forwarded = getSingleHeader(req, 'x-forwarded-for');
  if (!forwarded) return 'unknown';
  return forwarded.split(',')[0]?.trim() || 'unknown';
}

function isRateLimited(ip: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }

  const current = rateBuckets.get(ip);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { limited: false, retryAfterSec: 0 };
  }

  if (current.count >= RATE_LIMIT_MAX) {
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { limited: false, retryAfterSec: 0 };
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const origin = getSingleHeader(req, 'origin');
  const host = getSingleHeader(req, 'host');
  const explicitOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (!isAllowedOrigin(origin, host, explicitOrigins)) {
    res.status(403).json({ error: 'Origin not allowed' });
    return;
  }

  const rate = isRateLimited(getClientIp(req));
  if (rate.limited) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: `Too many AI requests. Try again in ${rate.retryAfterSec}s.`,
      retryAfterSec: rate.retryAfterSec,
    });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof req.body === 'string') {
    if (req.body.length > MAX_AI_BODY_BYTES) {
      res.status(413).json({ error: 'Request payload too large' });
      return;
    }
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
  } else if (parsedBody !== undefined) {
    try {
      if (JSON.stringify(parsedBody).length > MAX_AI_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload too large' });
        return;
      }
    } catch {
      res.status(400).json({ error: 'Invalid request body' });
      return;
    }
  }

  const apiKeys = parseGeminiApiKeys([
    process.env.GEMINI_API_KEYS,
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
  ]);

  const result = await runSidequestAi({
    body: parsedBody,
    apiKeys,
    model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    spots: allSpots,
  });

  if (result.retryAfterSec) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
  }

  res.status(result.status).json(result.payload);
}
