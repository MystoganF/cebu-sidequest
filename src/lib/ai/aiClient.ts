import {
  AiSidequestRequestSchema,
  AiSidequestResponseSchema,
  type AiSidequestRequest,
  type AiSidequestResponse,
} from './sidequestAiCore';

export type AiClientResult =
  | { ok: true; data: AiSidequestResponse }
  | {
      ok: false;
      status: number;
      error: string;
      retryAfterSec?: number;
    };

const CLIENT_TIMEOUT_MS = 16000;

export async function requestSidequestAi(
  input: AiSidequestRequest,
  signal?: AbortSignal
): Promise<AiClientResult> {
  const validatedInput = AiSidequestRequestSchema.safeParse(input);
  if (!validatedInput.success) {
    return {
      ok: false,
      status: 400,
      error:
        validatedInput.error.issues[0]?.message ?? 'Please check your request.',
    };
  }

  const timeoutController = new AbortController();
  const timer = window.setTimeout(
    () => timeoutController.abort(),
    CLIENT_TIMEOUT_MS
  );
  const onExternalAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: timeoutController.signal,
      body: JSON.stringify(validatedInput.data),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const json = contentType.includes('application/json')
      ? ((await response.json()) as Record<string, unknown>)
      : null;

    if (!response.ok) {
      const serverError =
        typeof json?.error === 'string' && json.error.trim().length > 0
          ? json.error
          : null;
      const retryRaw =
        typeof json?.retryAfterSec === 'number'
          ? json.retryAfterSec
          : parseInt(response.headers.get('retry-after') ?? '', 10);
      const retryAfterSec =
        Number.isFinite(retryRaw) && retryRaw > 0 ? retryRaw : undefined;

      if (response.status === 429) {
        return {
          ok: false,
          status: 429,
          retryAfterSec,
          error:
            serverError ??
            'Rate limit reached. Please wait a moment before asking again.',
        };
      }

      if (response.status === 404 || response.status === 503) {
        return {
          ok: false,
          status: response.status,
          error:
            serverError ??
            'AI endpoint is unavailable in this preview. Deploy with GEMINI_API_KEY configured on the server, or use the local matcher.',
        };
      }

      return {
        ok: false,
        status: response.status,
        error:
          serverError ?? 'Unable to generate a sidequest plan right now.',
      };
    }

    const parsedOutput = AiSidequestResponseSchema.safeParse(json);
    if (!parsedOutput.success) {
      return {
        ok: false,
        status: 502,
        error: 'Received an unexpected itinerary format. Please try again.',
      };
    }

    return { ok: true, data: parsedOutput.data };
  } catch (err) {
    if (signal?.aborted) {
      return { ok: false, status: 0, error: 'Request cancelled.' };
    }
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: isTimeout ? 504 : 0,
      error: isTimeout
        ? 'Request timed out. Try a shorter prompt or retry shortly.'
        : 'Network error while reaching the AI assistant.',
    };
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
