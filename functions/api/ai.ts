import { allSpots } from '../../src/data/spots/index';
import {
  DEFAULT_GEMINI_MODEL,
  MAX_AI_BODY_BYTES,
  isAllowedOrigin,
  runSidequestAi,
} from '../../src/lib/ai/sidequestAiCore';

interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_API_KEYS?: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 10;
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

function parseApiKeys(env: Env): string[] {
  const raw = [env.GEMINI_API_KEYS, env.GEMINI_API_KEY].filter(Boolean).join(',');
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    )
  );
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

  const rate = isRateLimited(getClientIp(request));
  if (rate.limited) {
    return jsonResponse(
      {
        error: `Too many AI requests. Try again in ${rate.retryAfterSec}s.`,
        retryAfterSec: rate.retryAfterSec,
      },
      429,
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_AI_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large' }, 413);
  }

  let parsedBody: unknown;
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : undefined;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const keys = parseApiKeys(env);
  const model = env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  if (keys.length === 0) {
    const result = await runSidequestAi({
      body: parsedBody,
      apiKey: undefined,
      model,
      spots: allSpots,
    });
    return jsonResponse(result.payload, result.status);
  }

  let lastResult = await runSidequestAi({
    body: parsedBody,
    apiKey: keys[0],
    model,
    spots: allSpots,
  });

  // Rotate to the next key only on upstream quota/rate-limit (429) responses.
  for (let i = 1; i < keys.length && lastResult.status === 429; i += 1) {
    lastResult = await runSidequestAi({
      body: parsedBody,
      apiKey: keys[i],
      model,
      spots: allSpots,
    });
  }

  const headers = lastResult.retryAfterSec
    ? { 'Retry-After': String(lastResult.retryAfterSec) }
    : undefined;
  return jsonResponse(lastResult.payload, lastResult.status, headers);
}

export function onRequest(): Response {
  return jsonResponse({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
}
