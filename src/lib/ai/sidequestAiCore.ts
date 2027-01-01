import { z } from 'zod';
import {
  BudgetTierSchema,
  CebuZoneSchema,
  GroupFitSchema,
  type LaagSpot,
} from '../../types/spot';
import { buildLocalFallbackPlan } from './localFallbackPlanner';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const MAX_AI_PROMPT_LENGTH = 400;
export const MAX_AI_BODY_BYTES = 4096;
export const AI_TIMEOUT_MS = 16000;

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
  originLabel: z.string().trim().max(80).optional(),
  originCoords: z
    .object({
      lat: z.number().finite().min(9.0).max(11.8),
      lng: z.number().finite().min(123.0).max(124.9),
    })
    .optional(),
  localTimeContext: z.string().trim().max(64).optional(),
  sunsetTime: z.string().trim().max(20).optional(),
  weatherSummary: z.string().trim().max(100).optional(),
});

export type AiTimeAvailable = z.infer<typeof AiTimeAvailableSchema>;
export type AiSidequestRequest = z.infer<typeof AiSidequestRequestSchema>;

export const AiStopRecommendationSchema = z.object({
  spotId: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(100),
  reason: z.string().trim().min(4).max(260),
  timingTip: z.string().trim().min(2).max(180),
  suggestedWindow: z.string().trim().max(60).optional(),
  stayDuration: z.string().trim().max(40).optional(),
  localTip: z.string().trim().max(180).optional(),
});

export const AiFallbackReasonSchema = z.enum([
  'quota_exhausted',
  'unconfigured',
  'upstream_error',
]);

export const AiSidequestResponseSchema = z.object({
  headline: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(380),
  estimatedBudgetNote: z.string().trim().min(2).max(220),
  estimatedBudgetPhp: z.string().trim().max(100).optional(),
  bestLeaveTime: z.string().trim().max(60).optional(),
  driveTip: z.string().trim().max(220).optional(),
  weatherTip: z.string().trim().max(220).optional(),
  stops: z.array(AiStopRecommendationSchema).min(1).max(5),
  source: z.enum(['ai', 'local-fallback']).optional(),
  fallbackReason: AiFallbackReasonSchema.optional(),
});

export type AiFallbackReason = z.infer<typeof AiFallbackReasonSchema>;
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
  budgetNote: string;
  durationRange: string;
  transpo: string;
  roadNote?: string;
  bestTime: string[];
  weatherFit: string;
  groupFit: string[];
  elevationM?: number;
  highlight: string;
  tip?: string;
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    headline: {
      type: 'STRING',
      description: 'Short, specific Cebuano-friend itinerary title (max 7 words, no clichés).',
    },
    summary: {
      type: 'STRING',
      description: '1 to 2 plain, practical sentences naming concrete stops, route corridor, and pacing. For weekend filter, state clearly if it is a 1-day weekend drive or Day 1 / Day 2 pacing.',
    },
    bestLeaveTime: {
      type: 'STRING',
      description: 'Recommended departure window in Asia/Manila time, e.g. "2:45–3:15 PM".',
    },
    estimatedBudgetPhp: {
      type: 'STRING',
      description: 'Specific rough PHP range with explicit headcount basis (e.g. "PHP 800–1,400 for 2" or "PHP 450–700 per person"), matching the chosen budget tier honestly.',
    },
    estimatedBudgetNote: {
      type: 'STRING',
      description: 'Brief 1-line breakdown matching the selected budget tier (do NOT repeat the PHP range from estimatedBudgetPhp, and do not mix public-beach minimal-fee phrasing with upscale resort day-use fees). Never invent ticket prices.',
    },
    driveTip: {
      type: 'STRING',
      description: '1 concise road, corridor (e.g. inland Barili crossing vs east-coast Oslob road), parking, fog, hairpin, or night-driving note.',
    },
    weatherTip: {
      type: 'STRING',
      description: 'Use passed Open-Meteo data concisely if present. Otherwise give one brief seasonal/rain caveat—never use canned phrases like "typical tropical warmth" or claim today is clear.',
    },
    stops: {
      type: 'ARRAY',
      description: '2 to 4 stops ordered logically by geography with minimal backtracking.',
      items: {
        type: 'OBJECT',
        properties: {
          spotId: {
            type: 'STRING',
            description: 'Exact spot id from the provided dataset.',
          },
          title: {
            type: 'STRING',
            description: 'Exact spot name from the dataset.',
          },
          suggestedWindow: {
            type: 'STRING',
            description: 'Realistic clock window, e.g. "3:45–4:30 PM".',
          },
          stayDuration: {
            type: 'STRING',
            description: 'Realistic stop duration, e.g. "30–45 min". Keep scenic stops brisk.',
          },
          reason: {
            type: 'STRING',
            description: '1 concise sentence on why this stop fits the request (no fluff).',
          },
          timingTip: {
            type: 'STRING',
            description: '1 short timing note (crowd, light direction, or cutoff).',
          },
          localTip: {
            type: 'STRING',
            description: '1 practical local tip grounded in dataset notes (parking, shoes, stairs, signal, east/west light).',
          },
        },
        required: ['spotId', 'title', 'reason', 'timingTip'],
      },
    },
  },
  required: ['headline', 'summary', 'estimatedBudgetNote', 'stops'],
};

export function toCompactSpotCatalog(
  spots: readonly LaagSpot[]
): CompactSpotSummary[] {
  return spots
    .filter((spot) => spot.status !== 'temporarily-closed')
    .map((spot) => {
      const enriched = spot as LaagSpot & { elevationM?: number };
      return {
        id: spot.id,
        name: spot.name,
        zone: spot.zone,
        municipality: spot.municipality,
        categories: [...spot.categories],
        budgetTier: spot.budgetTier,
        budgetNote: spot.budgetNote,
        durationRange: spot.durationRange,
        transpo: spot.transpoAccess.join('/'),
        ...(spot.roadNote ? { roadNote: spot.roadNote } : {}),
        bestTime: [...spot.bestTime],
        weatherFit: spot.weatherFit,
        groupFit: [...spot.groupFit],
        ...(enriched.elevationM !== undefined ? { elevationM: enriched.elevationM } : {}),
        highlight: spot.highlights[0] ?? '',
        ...(spot.practicalTips[0] ? { tip: spot.practicalTips[0] } : {}),
      };
    });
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
    'You are Migo, a practical, friendly Cebuano local helping plan realistic Cebu trips.',
    'Write like a sharp local friend giving concrete field notes—concise, honest, zero brochure fluff, no emojis, no HTML or markdown.',
    'NEVER use cliché phrases like: "breathtaking", "stunning", "hidden gem", "cozy evening transition", "nestled", "grand architecture", "unforgettable", "must-visit", "picturesque", "typical tropical warmth".',
    'ONLY recommend spot IDs from the provided curated dataset. NEVER invent spot IDs, ticket prices, or opening hours not present in the dataset.',
    'Honesty & local geography rules:',
    '- Name concrete stops and towns instead of vague filler phrases like "past heritage stops".',
    '- Only describe weather as "today" if real Open-Meteo weather context is provided below. Otherwise give one brief seasonal/rain or mountain-fog caveat—never use canned phrases like "typical tropical warmth" or claim clear skies today.',
    '- When sunset is requested, clearly distinguish east-facing ridges/overlooks (Busay, TOPS, Temple of Leah: warm golden hour + Cebu City lights, sun sets behind the ridge) from west-facing sea-horizon sunsets (Moalboal, Aloguinsan, Tuburan, Tabuelan).',
    '- Do NOT describe southwest sunset drives (Moalboal / Badian) as "southern coastal asphalt"—distinguish the inland Barili crossing (Carcar -> Barili -> Moalboal/Badian) from the east-coast Oslob route (Carcar -> Dalaguete -> Boljoon -> Oslob).',
    '- Strict corridor accuracy: Carcar -> Barili is strictly for SOUTHWEST Cebu (Moalboal, Badian, Alegria, Dumanjug). NORTHWEST Cebu (Tabuelan / Maravilla Beach, Tuburan) uses Transcentral Highway -> Balamban -> Tuburan -> Tabuelan or Cebu North Road—NEVER mix Barili with Tabuelan or Tuburan.',
    '- Do NOT repeat the estimatedBudgetPhp range inside estimatedBudgetNote.',
    '- Infer driving, riding, motorcycle, car, or romantic/couple cues directly from the user request even if dropdown filters stay on "all": order stops with minimal backtracking, add steep/hairpin/fog/night-driving or parking cautions, and keep couple pacing relaxed.',
    '- When time available is "weekend", be explicit: either label the plan as a 1-day weekend drive or clearly split it into Day 1 / Day 2 pacing inside the summary and suggestedWindow fields.',
    '- Keep scenic stop durations realistic (e.g. 30–45 min lookout stops vs 60–90 min cafes/walks) so half-day plans fit before dark.',
    '- Always label estimatedBudgetPhp with its headcount basis (e.g., "for 2" or "per person") and match the selected budget tier (Free / Budget / Mid-range / Splurge) honestly—do NOT mix public-beach minimal-fee phrasing with upscale resort day use. Mark fuel/food/cafe portions as rough estimates.',
  ].join('\n');

  const catalogLines = candidates
    .map((s) => {
      const parts = [
        `${s.id}`,
        s.name,
        `${s.zone} (${s.municipality})`,
        s.categories.join(','),
        `${s.budgetTier} (${s.budgetNote})`,
        s.durationRange,
        s.transpo,
        `best:${s.bestTime.join(',')}`,
        s.weatherFit,
      ];
      if (s.elevationM !== undefined) parts.push(`${s.elevationM}m`);
      if (s.roadNote) parts.push(`road:${s.roadNote}`);
      parts.push(`note:${s.highlight}`);
      if (s.tip) parts.push(`tip:${s.tip}`);
      return parts.join(' | ');
    })
    .join('\n');

  const contextParts = [
    `Request: ${request.prompt}`,
    `Zone filter: ${request.zone}`,
    `Budget filter: ${request.budget}`,
    `Group filter: ${request.groupFit}`,
    `Time available: ${request.timeAvailable}`,
  ];
  if (request.originLabel) {
    const coordStr = request.originCoords
      ? ` (${request.originCoords.lat.toFixed(3)}, ${request.originCoords.lng.toFixed(3)})`
      : '';
    contextParts.push(`Starting from: ${request.originLabel}${coordStr}`);
  }
  if (request.localTimeContext) {
    contextParts.push(`Current Manila time: ${request.localTimeContext}`);
  }
  if (request.sunsetTime) {
    contextParts.push(`Approx sunset today: ${request.sunsetTime}`);
  }
  if (request.savedSpotIds.length > 0) {
    contextParts.push(`Already saved IDs: ${request.savedSpotIds.join(', ')}`);
  }
  if (request.weatherSummary) {
    contextParts.push(`Live weather (Metro Cebu): ${request.weatherSummary}`);
  } else if (request.rainChancePct !== undefined) {
    contextParts.push(`Live rain chance (Metro Cebu): ${Math.round(request.rainChancePct)}%`);
  } else {
    contextParts.push('Live weather: not available (do NOT claim today is clear or rainy).');
  }

  const userPrompt = `${contextParts.join('\n')}\n\nCurated Cebu spot dataset:\n${catalogLines}`;
  return { systemInstruction, userPrompt };
}

export function isAllowedOrigin(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  explicitOrigins: readonly string[] = []
): boolean {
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
    ...(raw.estimatedBudgetPhp ? { estimatedBudgetPhp: raw.estimatedBudgetPhp } : {}),
    ...(raw.bestLeaveTime ? { bestLeaveTime: raw.bestLeaveTime } : {}),
    ...(raw.driveTip ? { driveTip: raw.driveTip } : {}),
    ...(raw.weatherTip ? { weatherTip: raw.weatherTip } : {}),
    stops: validStops,
  };
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    status?: string;
    message?: string;
  };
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
  // Always validate input strictly first (400 only for invalid request payloads)
  const parsedInput = AiSidequestRequestSchema.safeParse(params.body);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message ?? 'Invalid AI request';
    return {
      status: 400,
      payload: { error: firstIssue },
    };
  }

  const request = parsedInput.data;
  const keyPool = parseGeminiApiKeys([
    ...(params.apiKeys ?? []),
    params.apiKey,
  ]);

  if (keyPool.length === 0) {
    return {
      status: 200,
      payload: buildLocalFallbackPlan(request, params.spots, 'unconfigured'),
    };
  }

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
      status: 200,
      payload: buildLocalFallbackPlan(request, params.spots, 'unconfigured'),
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
      temperature: 0.35,
      maxOutputTokens: 1400,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  });

  let sawQuotaExhausted = false;
  let retryAfterSec: number | undefined;

  for (let i = 0; i < keyPool.length; i += 1) {
    const key = keyPool[i]!;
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
        sawQuotaExhausted = true;
        const retryHeader = upstream.headers.get('retry-after');
        const parsedRetry = retryHeader ? parseInt(retryHeader, 10) : NaN;
        retryAfterSec = Number.isFinite(parsedRetry)
          ? Math.max(5, parsedRetry)
          : 30;
        continue;
      }

      if (!upstream.ok) {
        let errorStatusText = '';
        try {
          const errJson = (await upstream.json()) as GeminiGenerateResponse;
          errorStatusText = `${errJson.error?.status ?? ''} ${errJson.error?.message ?? ''}`;
        } catch {
          // Ignore non-JSON error body
        }
        if (/RESOURCE_EXHAUSTED|quota|rate limit/i.test(errorStatusText)) {
          sawQuotaExhausted = true;
        }
        if (isRetryableKeyStatus(upstream.status)) {
          continue;
        }
        continue;
      }

      const geminiJson = (await upstream.json()) as GeminiGenerateResponse;
      const candidate = geminiJson.candidates?.[0];
      if (candidate?.finishReason === 'MAX_TOKENS') {
        sawQuotaExhausted = true;
        continue;
      }

      const rawText = candidate?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim();

      if (!rawText) {
        continue;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(extractJsonText(rawText));
      } catch {
        continue;
      }

      const validatedOutput = AiSidequestResponseSchema.safeParse(parsedJson);
      if (!validatedOutput.success) {
        continue;
      }

      const grounded = sanitizeGroundedResponse(
        validatedOutput.data,
        validIds,
        spotNames
      );
      if (!grounded) {
        continue;
      }

      return {
        status: 200,
        payload: {
          ...grounded,
          source: 'ai',
        },
      };
    } catch {
      // Network error or timeout on this key — try next key before falling back
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    status: 200,
    ...(retryAfterSec !== undefined ? { retryAfterSec } : {}),
    payload: buildLocalFallbackPlan(
      request,
      params.spots,
      sawQuotaExhausted ? 'quota_exhausted' : 'upstream_error'
    ),
  };
}
