// Add a reachable contact email before scaling automated runs in production
export const USER_AGENT =
  'CebuSidequest/1.0 (https://github.com/MystoganF/cebu-sidequest)';

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#039;': "'",
  '&nbsp;': ' ',
};

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isSafeHttpUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function stripHtml(raw: unknown, fallback = 'Wikimedia Contributor'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|#039|nbsp);/g, (m) => HTML_ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface RetryOptions {
  retries?: number;
  timeoutMs?: number;
  baseDelayMs?: number;
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  options: RetryOptions = {}
): Promise<Response> {
  const { retries = 2, timeoutMs = 15_000, baseDelayMs = 1_500 } = options;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const headers = new Headers(init.headers);
      if (!headers.has('User-Agent')) {
        headers.set('User-Agent', USER_AGENT);
      }

      const res = await fetch(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.ok) return res;

      const retryable = res.status === 429 || res.status === 503 || res.status === 504;
      if (!retryable || attempt === retries) {
        return res;
      }

      const retryAfterHeader = res.headers.get('Retry-After');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const waitMs = Number.isFinite(retryAfterSec)
        ? Math.min(Math.max(retryAfterSec * 1_000, 1_000), 15_000)
        : baseDelayMs * 2 ** attempt;

      console.warn(`HTTP ${res.status} on attempt ${attempt + 1}; retrying in ${waitMs}ms...`);
      await sleep(waitMs);
    } catch (err) {
      lastError = err;
      if (attempt === retries) break;
      await sleep(baseDelayMs * 2 ** attempt);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Request failed: ${url}`);
}