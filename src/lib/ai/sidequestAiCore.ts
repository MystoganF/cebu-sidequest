import { z } from 'zod';
import {
  BudgetTierSchema,
  CebuZoneSchema,
  GroupFitSchema,
  type LaagSpot,
} from '../../types/spot';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const MAX_AI_PROMPT_LENGTH = 400;
export const MAX_AI_BODY_BYTES = 4096;
export const AI_TIMEOUT_MS = 14000;

export const AiTimeAvailableSchema = z.enum([
  'quick',
  'half-day',
  'full-day',
  'weekend',
]);

export const AiSidequestRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Please describe the trip you want (at least 3 characters).')
    .max(
      MAX_AI_PROMPT_LENGTH,
      `Keep your request under ${MAX_AI_PROMPT_LENGTH} characters.`
    ),
  zone: z.union([CebuZoneSchema, z.literal('all')]).optional().default('all'),
  budget: z.union([BudgetTierSchema, z.literal('all')]).optional().default('all'),
  groupFit: z.union([GroupFitSchema, z.literal('all')]).optional().default('all'),
  timeAvailable: AiTimeAvailableSchema.optional().default('half-day'),
  savedSpotIds: z
    .array(z.string().regex(/^[a-z0-9-]+$/))
    .max(10)
    .optional()
    .default([]),
  rainChancePct: z.number().finite().min(0).max(100).optional(),
});

export type AiTimeAvailable = z.infer<typeof AiTimeAvailableSchema>;
export type AiSidequestRequest = z.infer<typeof AiSidequestRequestSchema>;

export const AiStopRecommendationSchema = z.object({
  spotId: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(100),
  reason: z.string().trim().min(4).max(280),
  timingTip: z.string().trim().min(2).max(180),
});

export const AiSidequestResponseSchema = z.object({
  headline: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(480),
  estimatedBudgetNote: z.string().trim().min(2).max(220),
  weatherTip: z.string().trim().max(220).optional(),
  stops: z.array(AiStopRecommendationSchema).min(1).max(5),
});

export type AiStopRecommendation = z.infer<typeof AiStopRecommendationSchema>;
export type AiSidequestResponse = z.infer<typeof AiSidequestResponseSchema>;

export interface AiCoreResult {
  status: number;
  payload:
    | AiSidequestResponse
    | { error: string; retryAfterSec?: number };
  retryAfterSec?: number;
}

export interface CompactSpotSummary {
  id: string;
  name: string;
  zone: string;
  municipality: string;
  categories: string[];
  budgetTier: string;
  durationRange: string;
  transpo: string;
  bestTime: string[];
  weatherFit: string;
  groupFit: string[];
  highlight: string;
}

export function toCompactSpotCatalog(
  spots: readonly LaagSpot[]
): CompactSpotSummary[] {
  return spots
    .filter((spot) => spot.status !== 'temporarily-closed')
    .map((spot) => ({
      id: spot.id,
      name: spot.name,
      zone: spot.zone,
      municipality: spot.municipality,
      categories: [...spot.categories],
      budgetTier: spot.budgetTier,
      durationRange: spot.durationRange,
      transpo: spot.transpoAccess[0] ?? 'commute-transfer',
      bestTime: [...spot.bestTime],
      weatherFit: spot.weatherFit,
      groupFit: [...spot.groupFit],
      highlight: spot.highlights[0] ?? '',
    }));
}

export function selectCandidateSpots(
  catalog: readonly CompactSpotSummary[],
  request: AiSidequestRequest
): CompactSpotSummary[] {
  const savedSet = new Set(request.savedSpotIds);
  const filtered = catalog.filter((spot) => {
    if (savedSet.has(spot.id)) return true;
    if (request.zone !== 'all' && spot.zone !== request.zone) return false;
    if (request.budget !== 'all' && spot.budgetTier !== request.budget) return false;
    if (request.groupFit !== 'all' && !spot.groupFit.includes(request.groupFit)) {
      return false;
    }
    return true;
  });

  // Always keep a useful pool grounded in the curated dataset
  return filtered.length >= 6 ? filtered : [...catalog];
}

export function buildSidequestPrompt(
  request: AiSidequestRequest,
  candidates: readonly CompactSpotSummary[]
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = [
    'You are the Cebu Sidequest Trip Assistant.',
    'Recommend realistic Cebu itineraries ONLY using spot IDs from the provided curated dataset.',
    'Never invent spot IDs, never claim real-time traffic or exact current ticket prices, and never output HTML or markdown.',
    'Return strictly valid JSON matching this exact shape:',
    '{"headline":string,"summary":string,"estimatedBudgetNote":string,"weatherTip":string,"stops":[{"spotId":string,"title":string,"reason":string,"timingTip":string}]}',
    'Include 2 to 4 stops ordered logically by geography and timing.',
    'Keep tone concise, practical, and friendly (field-guide style, no emojis).',
  ].join(' ');

  const catalogLines = candidates
    .map(
      (s) =>
        `${s.id} | ${s.name} | ${s.zone} (${s.municipality}) | ${s.categories.join(',')} | ${s.budgetTier} | ${s.durationRange} | ${s.transpo} | best:${s.bestTime.join(',')} | ${s.weatherFit} | ${s.highlight}`
    )
    .join('\n');

  const contextParts = [
    `Request: ${request.prompt}`,
    `Zone preference: ${request.zone}`,
    `Budget preference: ${request.budget}`,
    `Group fit: ${request.groupFit}`,
    `Time available: ${request.timeAvailable}`,
  ];
  if (request.savedSpotIds.length > 0) {
    contextParts.push(`Already saved IDs: ${request.savedSpotIds.join(', ')}`);
  }
  if (request.rainChancePct !== undefined) {
    contextParts.push(`Current Metro Cebu rain chance: ${Math.round(request.rainChancePct)}%`);
  }

  const userPrompt = `${contextParts.join('\n')}\n\nCurated Cebu spot dataset:\n${catalogLines}`;
  return { systemInstruction, userPrompt };
}

export function isAllowedOrigin(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  explicitOrigins: readonly string[] = []
): boolean {
  // Non-browser or same-origin requests without an Origin header are allowed
  if (!originHeader) return true;

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  if (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1') {
    return true;
  }

  if (hostHeader && parsedOrigin.host.toLowerCase() === hostHeader.toLowerCase()) {
    return true;
  }

  return explicitOrigins.some(
    (allowed) => allowed.trim().toLowerCase() === originHeader.toLowerCase()
  );
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function sanitizeGroundedResponse(
  raw: AiSidequestResponse,
  validIds: ReadonlySet<string>,
  spotNames: ReadonlyMap<string, string>
): AiSidequestResponse | null {
  const seen = new Set<string>();
  const validStops: AiStopRecommendation[] = [];

  for (const stop of raw.stops) {
    if (!validIds.has(stop.spotId) || seen.has(stop.spotId)) continue;
    seen.add(stop.spotId);
    validStops.push({
      ...stop,
      title: spotNames.get(stop.spotId) ?? stop.title,
    });
  }

  if (validStops.length === 0) return null;

  return {
    headline: raw.headline,
    summary: raw.summary,
    estimatedBudgetNote: raw.estimatedBudgetNote,
    ...(raw.weatherTip ? { weatherTip: raw.weatherTip } : {}),
    stops: validStops,
  };
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export interface HandleAiParams {
  body: unknown;
  apiKey?: string | undefined;
  apiKeys?: readonly string[];
  model?: string;
  spots: readonly LaagSpot[];
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function parseGeminiApiKeys(
  rawValues: readonly (string | undefined)[]
): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const raw of rawValues) {
    if (!raw) continue;
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      keys.push(trimmed);
    }
  }
  return keys;
}

function isRetryableKeyStatus(status: number): boolean {
  return (
    status === 429 ||
    status === 401 ||
    status === 403 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

export async function runSidequestAi(
  params: HandleAiParams
): Promise<AiCoreResult> {
  const keyPool = parseGeminiApiKeys([
    ...(params.apiKeys ?? []),
    params.apiKey,
  ]);

  if (keyPool.length === 0) {
    return {
      status: 503,
      payload: {
        error:
          'AI assistant is not configured on this server yet. Use the local matcher or Roll a sidequest instead.',
      },
    };
  }

  const parsedInput = AiSidequestRequestSchema.safeParse(params.body);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message ?? 'Invalid AI request';
    return {
      status: 400,
      payload: { error: firstIssue },
    };
  }

  const request = parsedInput.data;
  const catalog = toCompactSpotCatalog(params.spots);
  const candidates = selectCandidateSpots(catalog, request);
  const validIds = new Set(params.spots.map((s) => s.id));
  const spotNames = new Map(params.spots.map((s) => [s.id, s.name]));

  const modelName = (params.model?.trim() || DEFAULT_GEMINI_MODEL).replace(
    /^models\//,
    ''
  );
  if (!/^[a-z0-9.-]+$/i.test(modelName)) {
    return {
      status: 500,
      payload: { error: 'Invalid server model configuration.' },
    };
  }

  const { systemInstruction, userPrompt } = buildSidequestPrompt(
    request,
    candidates
  );

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
  const timeoutMs = params.timeoutMs ?? AI_TIMEOUT_MS;
  const doFetch = params.fetchImpl ?? fetch;
  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 700,
      responseMimeType: 'application/json',
    },
  });

  let lastFailure: AiCoreResult | null = null;

  for (let i = 0; i < keyPool.length; i += 1) {
    const key = keyPool[i]!;
    const hasNextKey = i < keyPool.length - 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await doFetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        signal: controller.signal,
        body: requestBody,
      });

      if (upstream.status === 429) {
        const retryHeader = upstream.headers.get('retry-after');
        const retryAfterSec = retryHeader
          ? Math.max(5, parseInt(retryHeader, 10) || 30)
          : 30;
        lastFailure = {
          status: 429,
          retryAfterSec,
          payload: {
            error:
              'AI quota reached for the moment. Please wait a bit and try again.',
            retryAfterSec,
          },
        };
        if (hasNextKey) continue;
        return lastFailure;
      }

      if (!upstream.ok) {
        lastFailure = {
          status: 502,
          payload: {
            error:
              'Upstream AI service is temporarily unavailable. Try again shortly.',
          },
        };
        if (hasNextKey && isRetryableKeyStatus(upstream.status)) continue;
        return lastFailure;
      }

      const geminiJson = (await upstream.json()) as GeminiGenerateResponse;
      const rawText = geminiJson.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim();

      if (!rawText) {
        return {
          status: 502,
          payload: {
            error:
              'AI returned an empty response. Try rephrasing your request.',
          },
        };
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(extractJsonText(rawText));
      } catch {
        return {
          status: 502,
          payload: {
            error: 'AI returned an unreadable response format. Try again.',
          },
        };
      }

      const validatedOutput = AiSidequestResponseSchema.safeParse(parsedJson);
      if (!validatedOutput.success) {
        return {
          status: 502,
          payload: {
            error: 'AI response did not match the expected itinerary format.',
          },
        };
      }

      const grounded = sanitizeGroundedResponse(
        validatedOutput.data,
        validIds,
        spotNames
      );
      if (!grounded) {
        return {
          status: 502,
          payload: {
            error:
              'AI could not match your prompt to verified Cebu spots. Try broadening it.',
          },
        };
      }

      return {
        status: 200,
        payload: grounded,
      };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      lastFailure = {
        status: isAbort ? 504 : 502,
        payload: {
          error: isAbort
            ? 'AI request timed out. Try a shorter prompt or retry.'
            : 'Could not reach the AI service right now.',
        },
      };
      if (hasNextKey && !isAbort) continue;
      return lastFailure;
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    lastFailure ?? {
      status: 502,
      payload: { error: 'All configured AI keys failed to respond.' },
    }
  );
}
