import { z } from 'zod';
import {
  AiSidequestResponseSchema,
  AiTimeAvailableSchema,
  type AiSidequestRequest,
  type AiSidequestResponse,
} from './sidequestAiCore';
import { BudgetTierSchema, CebuZoneSchema, GroupFitSchema } from '@/types/spot';

export const SUROY_NAME = 'Migo';
export const SUROY_CHAT_STORAGE_KEY = 'csq:migo-chat:v1';
export const SUROY_CACHE_STORAGE_KEY = 'csq:migo-cache:v1';
const SCHEMA_VERSION = 1;
const MAX_MESSAGES = 30;
const MAX_CACHE_ENTRIES = 40;
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const FilterSnapshotSchema = z.object({
  zone: z.union([CebuZoneSchema, z.literal('all')]),
  budget: z.union([BudgetTierSchema, z.literal('all')]),
  groupFit: z.union([GroupFitSchema, z.literal('all')]),
  timeAvailable: AiTimeAvailableSchema,
});

export const SuroyUserMessageSchema = z.object({
  id: z.string().min(1),
  role: z.literal('user'),
  prompt: z.string().min(1),
  filters: FilterSnapshotSchema,
  createdAt: z.string(),
});

export const SuroyAssistantMessageSchema = z.object({
  id: z.string().min(1),
  role: z.literal('assistant'),
  data: AiSidequestResponseSchema,
  fromCache: z.boolean().optional(),
  createdAt: z.string(),
});

export const SuroyErrorMessageSchema = z.object({
  id: z.string().min(1),
  role: z.literal('error'),
  status: z.number(),
  message: z.string().min(1),
  retryAfterSec: z.number().optional(),
  createdAt: z.string(),
});

export const SuroyChatMessageSchema = z.discriminatedUnion('role', [
  SuroyUserMessageSchema,
  SuroyAssistantMessageSchema,
  SuroyErrorMessageSchema,
]);

export const SuroyChatStateSchema = z.object({
  version: z.literal(SCHEMA_VERSION),
  messages: z.array(SuroyChatMessageSchema).max(MAX_MESSAGES),
});

export type SuroyChatMessage = z.infer<typeof SuroyChatMessageSchema>;
export type SuroyChatState = z.infer<typeof SuroyChatStateSchema>;

const CacheEntrySchema = z.object({
  ts: z.number(),
  data: AiSidequestResponseSchema,
});

const CacheMapSchema = z.record(z.string(), CacheEntrySchema);

export function createMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadSuroyChat(): SuroyChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SUROY_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = SuroyChatStateSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.messages;
  } catch {
    return [];
  }
}

export function saveSuroyChat(messages: readonly SuroyChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: SuroyChatState = {
      version: SCHEMA_VERSION,
      messages: messages.slice(-MAX_MESSAGES),
    };
    window.localStorage.setItem(SUROY_CHAT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota or private-mode restrictions
  }
}

export function clearSuroyChatStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SUROY_CHAT_STORAGE_KEY);
  } catch {
    // Ignore private-mode restrictions
  }
}

export function buildAiCacheKey(input: AiSidequestRequest): string {
  const normPrompt = input.prompt.toLowerCase().replace(/\s+/g, ' ').trim();
  const savedSorted = [...input.savedSpotIds].sort().join(',');
  return [
    normPrompt,
    input.zone,
    input.budget,
    input.groupFit,
    input.timeAvailable,
    savedSorted,
  ].join('|');
}

export function lookupCachedAiPlan(key: string): AiSidequestResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SUROY_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = CacheMapSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const entry = parsed.data[key];
    if (!entry) return null;
    if (Date.now() - entry.ts > CACHE_TTL_MS) return null;
    return entry.data;
  } catch {
    return null;
  }
}

export function storeCachedAiPlan(key: string, data: AiSidequestResponse): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SUROY_CACHE_STORAGE_KEY);
    const parsed = raw ? CacheMapSchema.safeParse(JSON.parse(raw)) : null;
    const record: Record<string, z.infer<typeof CacheEntrySchema>> =
      parsed && parsed.success ? { ...parsed.data } : {};

    record[key] = { ts: Date.now(), data };

    const entries = Object.entries(record)
      .sort((a, b) => b[1].ts - a[1].ts)
      .slice(0, MAX_CACHE_ENTRIES);

    window.localStorage.setItem(
      SUROY_CACHE_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // Ignore quota or private-mode restrictions
  }
}
