import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Car,
  Clock,
  CloudRain,
  CloudSun,
  Compass,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { getEnrichedSpotById } from '@/data/enrichedSpots';
import { requestSidequestAi } from '@/lib/ai/aiClient';
import {
  SUROY_NAME,
  buildAiCacheKey,
  clearSuroyChatStorage,
  createMessageId,
  loadSuroyChat,
  lookupCachedAiPlan,
  saveSuroyChat,
  storeCachedAiPlan,
  type SuroyChatMessage,
} from '@/lib/ai/aiChatStorage';
import {
  MAX_AI_PROMPT_LENGTH,
  type AiSidequestRequest,
  type AiTimeAvailable,
} from '@/lib/ai/sidequestAiCore';
import {
  BUDGET_LABELS,
  GROUP_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import { getSolarSummary } from '@/lib/solar/sun';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import type {
  BudgetTier,
  CebuZone,
  EnrichedLaagSpot,
  GroupFit,
} from '@/types/spot';

interface AiAssistantDrawerProps {
  open: boolean;
  savedIds: readonly string[];
  savedSet: ReadonlySet<string>;
  rainChancePct?: number;
  temperatureC?: number;
  weatherCondition?: string;
  originLabel?: string;
  originCoords?: { lat: number; lng: number };
  onClose: () => void;
  onOpenSpot: (spot: EnrichedLaagSpot) => void;
  onToggleSave: (spotId: string) => void;
}

const STARTER_PROMPTS = [
  'Chill half-day in Busay & TCH with sunset views and coffee, easy budget.',
  'Rain-friendly Metro Cebu food and heritage route for a Saturday afternoon.',
  'Weekend South Cebu beach and waterfall plan without rushing.',
] as const;

const FOLLOW_UP_CHIPS = [
  'Make it cheaper',
  'Less driving',
  'Add dinner stop',
] as const;

const TIME_OPTIONS: ReadonlyArray<{ value: AiTimeAvailable; label: string }> = [
  { value: 'quick', label: '2–3 hrs' },
  { value: 'half-day', label: 'Half day' },
  { value: 'full-day', label: 'Full day' },
  { value: 'weekend', label: 'Weekend' },
];

const ZONE_KEYS = Object.keys(ZONE_LABELS) as CebuZone[];
const BUDGET_KEYS = Object.keys(BUDGET_LABELS) as BudgetTier[];
const GROUP_KEYS = Object.keys(GROUP_LABELS) as GroupFit[];
const CEBU_CENTER = { lat: 10.3157, lng: 123.8854 };

function buildLocalTimeContext(): string {
  try {
    return `${new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date())} PHT`;
  } catch {
    return '';
  }
}

export function AiAssistantDrawer({
  open,
  savedIds,
  savedSet,
  rainChancePct,
  temperatureC,
  weatherCondition,
  originLabel,
  originCoords,
  onClose,
  onOpenSpot,
  onToggleSave,
}: AiAssistantDrawerProps) {
  const [prompt, setPrompt] = useState('');
  const [zone, setZone] = useState<CebuZone | 'all'>('all');
  const [budget, setBudget] = useState<BudgetTier | 'all'>('all');
  const [groupFit, setGroupFit] = useState<GroupFit | 'all'>('all');
  const [timeAvailable, setTimeAvailable] =
    useState<AiTimeAvailable>('half-day');

  const [messages, setMessages] = useState<SuroyChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [errorState, setErrorState] = useState<{
    status: number;
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setMessages(loadSuroyChat());
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSuroyChat(messages);
  }, [messages, hydrated]);

  useEffect(() => {
    if (!open || confirmClearOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, confirmClearOpen, onClose]);

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages.length, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const submitPrompt = async (customPrompt?: string) => {
    if (loading) return;

    const trimmed = (customPrompt ?? prompt).trim();
    if (trimmed.length < 3) {
      setErrorState({
        status: 400,
        message: 'Describe your Cebu trip idea in at least 3 characters.',
      });
      return;
    }

    const solarTarget = originCoords ?? CEBU_CENTER;
    const sunsetTime = getSolarSummary(solarTarget.lat, solarTarget.lng).sunset;
    const localTimeContext = buildLocalTimeContext();
    const weatherSummary =
      weatherCondition && temperatureC !== undefined && rainChancePct !== undefined
        ? `${weatherCondition}, ${temperatureC}°C, ${Math.round(rainChancePct)}% rain`
        : rainChancePct !== undefined
          ? `${Math.round(rainChancePct)}% rain chance`
          : undefined;

    const requestPayload: AiSidequestRequest = {
      prompt: trimmed,
      zone,
      budget,
      groupFit,
      timeAvailable,
      savedSpotIds: savedIds.slice(0, 10),
      ...(rainChancePct !== undefined ? { rainChancePct } : {}),
      ...(originLabel ? { originLabel } : {}),
      ...(originCoords ? { originCoords } : {}),
      ...(localTimeContext ? { localTimeContext } : {}),
      ...(sunsetTime && sunsetTime !== '—' ? { sunsetTime } : {}),
      ...(weatherSummary ? { weatherSummary } : {}),
    };

    const userMsg: SuroyChatMessage = {
      id: createMessageId('u'),
      role: 'user',
      prompt: trimmed,
      filters: { zone, budget, groupFit, timeAvailable },
      createdAt: new Date().toISOString(),
    };

    setErrorState(null);
    setPrompt('');

    const cacheKey = buildAiCacheKey(requestPayload);
    const cached = lookupCachedAiPlan(cacheKey);
    if (cached) {
      const assistantMsg: SuroyChatMessage = {
        id: createMessageId('a'),
        role: 'assistant',
        data: cached,
        fromCache: true,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    const response = await requestSidequestAi(requestPayload, controller.signal);

    if (controller.signal.aborted) return;
    setLoading(false);

    if (response.ok) {
      storeCachedAiPlan(cacheKey, response.data);
      const assistantMsg: SuroyChatMessage = {
        id: createMessageId('a'),
        role: 'assistant',
        data: response.data,
        fromCache: false,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } else {
      const errorMsg: SuroyChatMessage = {
        id: createMessageId('e'),
        role: 'error',
        status: response.status,
        message: response.error,
        ...(response.retryAfterSec !== undefined
          ? { retryAfterSec: response.retryAfterSec }
          : {}),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  const handleClearChat = () => {
    clearSuroyChatStorage();
    setMessages([]);
    setErrorState(null);
    setZone('all');
    setBudget('all');
    setGroupFit('all');
    setTimeAvailable('half-day');
    setConfirmClearOpen(false);
  };

  const lastUserPrompt = [...messages]
    .reverse()
    .find((m) => m.role === 'user')?.prompt;
  const hasAssistantReply = messages.some((m) => m.role === 'assistant');

  const isRainyWeather =
    (rainChancePct !== undefined && rainChancePct >= 45) ||
    /rain|storm|drizzle/i.test(weatherCondition ?? '');

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-xs md:items-stretch"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-assistant-title"
      >
        <aside
          className="flex h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] shadow-2xl md:h-full md:rounded-none"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] md:hidden"
            aria-hidden="true"
          />

          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-white px-5 py-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Cebu AI Trip Assistant
              </p>
              <h2
                id="ai-assistant-title"
                className="mt-0.5 font-serif text-3xl text-[var(--ink-primary)]"
              >
                {SUROY_NAME}
              </h2>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  aria-label="Clear chat history"
                  title="Clear chat history"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)] transition hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${SUROY_NAME}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Body: scrollable chat history with subtle bottom scroll fade */}
          <div className="relative min-h-0 flex-1">
            <div className="h-full space-y-3 overflow-y-auto overscroll-contain p-4 pb-7 sm:p-5 sm:pb-7">
            {messages.length === 0 && !loading && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  Ask <strong className="text-[var(--ink-primary)]">{SUROY_NAME}</strong> for a realistic Cebu itinerary grounded in our 50 curated spots. Chats and repeated plans save locally so you spend fewer API tokens.
                </p>
                <div className="space-y-1.5 pt-1">
                  <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                    Try asking
                  </p>
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      disabled={loading}
                      onClick={() => void submitPrompt(starter)}
                      className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-left text-xs text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Timeline */}
            {messages.map((msg, msgIdx) => {
              const prevMsg = msgIdx > 0 ? messages[msgIdx - 1] : undefined;

              if (msg.role === 'user') {
                const priorUnanswered = prevMsg?.role === 'user';
                return (
                  <div key={msg.id} className="space-y-2">
                    {priorUnanswered && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-snug text-amber-900"
                      >
                        <p className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>The previous request did not finish before a new one was sent.</span>
                        </p>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-[var(--ink-primary)] px-3.5 py-2 text-xs leading-snug text-white">
                        <p>{msg.prompt}</p>
                        <p className="mt-1 font-mono text-[9px] text-white/70">
                          {msg.filters.zone === 'all'
                            ? 'All zones'
                            : ZONE_LABELS[msg.filters.zone]}{' '}
                          · {msg.filters.timeAvailable}
                          {msg.filters.budget !== 'all'
                            ? ` · ${BUDGET_LABELS[msg.filters.budget]}`
                            : ''}
                          {msg.filters.groupFit !== 'all'
                            ? ` · ${GROUP_LABELS[msg.filters.groupFit]}`
                            : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              if (msg.role === 'error') {
                return (
                  <div
                    key={msg.id}
                    role="alert"
                    className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                      msg.status === 429
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-red-200 bg-red-50 text-red-900'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">
                          {msg.status === 429
                            ? 'Rate limit reached (HTTP 429)'
                            : msg.status === 503 || msg.status === 404
                              ? `${SUROY_NAME} is unavailable in static preview`
                              : 'Could not generate a plan'}
                        </p>
                        <p className="mt-0.5">{msg.message}</p>
                        {msg.retryAfterSec && (
                          <p className="mt-1 font-mono text-[10px] opacity-80">
                            Suggested wait: ~{msg.retryAfterSec}s
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              const result = msg.data;
              const WeatherIcon = isRainyWeather ? CloudRain : CloudSun;
              const budgetHeadline = result.estimatedBudgetPhp || result.estimatedBudgetNote;

              return (
                <div key={msg.id} className="space-y-2">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                        {SUROY_NAME} · {result.stops.length} stop
                        {result.stops.length === 1 ? '' : 's'}
                      </p>
                      {msg.fromCache && (
                        <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 font-mono text-[9px] text-[var(--ink-muted)]">
                          Cached · 0 tokens
                        </span>
                      )}
                    </div>

                    <h3 className="mt-0.5 font-serif text-2xl leading-tight text-[var(--ink-primary)]">
                      {result.headline}
                    </h3>
                    <p className="mt-1 text-xs leading-snug text-[var(--ink-muted)]">
                      {result.summary}
                    </p>

                    {/* Balanced soft-contrast meta pills */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {result.bestLeaveTime && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--ink-primary)]">
                          <Clock className="h-3 w-3 text-[var(--accent-primary)]" />
                          Leave {result.bestLeaveTime}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#a7e4dc] bg-[#ecf9f7] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#0c5d56]">
                        <Wallet className="h-3 w-3 shrink-0" />
                        <span>{budgetHeadline}</span>
                      </span>
                    </div>

                    {result.estimatedBudgetPhp && (
                      <p className="mt-1.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                        {result.estimatedBudgetNote}
                      </p>
                    )}

                    {(result.driveTip || result.weatherTip) && (
                      <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)]/70 pt-2 text-[11px] leading-snug text-[var(--ink-muted)]">
                        {result.driveTip && (
                          <p className="flex items-start gap-2">
                            <Car className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-primary)]" />
                            <span>{result.driveTip}</span>
                          </p>
                        )}
                        {result.weatherTip && (
                          <p className="flex items-start gap-2">
                            <WeatherIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                            <span>{result.weatherTip}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Per-stop scannable cards */}
                  <ol className="space-y-2">
                    {result.stops.map((stop, idx) => {
                      const spot = getEnrichedSpotById(stop.spotId);
                      const isSaved = savedSet.has(stop.spotId);
                      const tipLine = stop.localTip || stop.timingTip;
                      return (
                        <li
                          key={`${msg.id}-${stop.spotId}`}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-serif text-xl leading-tight text-[var(--ink-primary)]">
                                  {spot?.name ?? stop.title}
                                </p>
                                {spot && (
                                  <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                                    {ZONE_LABELS[spot.zone]} · {BUDGET_LABELS[spot.budgetTier]}
                                  </p>
                                )}
                              </div>
                            </div>

                            {spot && (
                              <button
                                type="button"
                                onClick={() => onToggleSave(spot.id)}
                                aria-label={
                                  isSaved
                                    ? `Remove ${spot.name} from Saved Trip List`
                                    : `Save ${spot.name} to Saved Trip List`
                                }
                                aria-pressed={isSaved}
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition cursor-pointer ${
                                  isSaved
                                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                                    : 'border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                                }`}
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="h-3.5 w-3.5" />
                                ) : (
                                  <Bookmark className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Compact per-stop meta chips */}
                          {(stop.suggestedWindow || stop.stayDuration) && (
                            <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px] text-[var(--ink-primary)]">
                              {stop.suggestedWindow && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-frame)] px-2 py-0.5">
                                  <Clock className="h-2.5 w-2.5 text-[var(--accent-primary)]" />
                                  {stop.suggestedWindow}
                                </span>
                              )}
                              {stop.stayDuration && (
                                <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 text-[var(--ink-muted)]">
                                  {stop.stayDuration}
                                </span>
                              )}
                            </div>
                          )}

                          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                            {stop.reason}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2">
                            <span className="max-w-[72%] text-[11px] leading-snug text-[var(--ink-primary)]/85">
                              {tipLine}
                            </span>

                            {spot && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenSpot(spot);
                                }}
                                className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                              >
                                <Compass className="h-3 w-3" />
                                Details
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}

            {/* Quick follow-up refinement chips */}
            {hasAssistantReply && !loading && (
              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
                {FOLLOW_UP_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      const base = lastUserPrompt
                        ? `${chip} based on: ${lastUserPrompt}`.slice(0, MAX_AI_PROMPT_LENGTH)
                        : chip;
                      void submitPrompt(base);
                    }}
                    className="min-h-[40px] shrink-0 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Skeleton loading state */}
            {loading && (
              <div
                className="space-y-2.5"
                aria-live="polite"
                aria-busy="true"
                aria-label={`${SUROY_NAME} is building your itinerary`}
              >
                <div className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                  <div className="h-3 w-28 rounded bg-[var(--bg-frame)]" />
                  <div className="mt-2.5 h-6 w-3/4 rounded bg-[var(--bg-frame)]" />
                  <div className="mt-2 h-3 w-full rounded bg-[var(--bg-frame)]" />
                </div>
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5"
                  >
                    <div className="h-4 w-40 rounded bg-[var(--bg-frame)]" />
                    <div className="mt-2 h-3 w-full rounded bg-[var(--bg-frame)]" />
                  </div>
                ))}
              </div>
            )}

            {/* Error state */}
            {errorState && !loading && (
              <div
                role="alert"
                className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                  errorState.status === 429
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      {errorState.status === 429
                        ? 'Rate limit reached (HTTP 429)'
                        : errorState.status === 503 || errorState.status === 404
                          ? `${SUROY_NAME} is unavailable in static preview`
                          : 'Could not generate a plan'}
                    </p>
                    <p className="mt-1">{errorState.message}</p>
                    {errorState.retryAfterSec && (
                      <p className="mt-1 font-mono text-[10px] opacity-80">
                        Suggested wait: ~{errorState.retryAfterSec}s
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-[var(--bg-surface)] to-transparent"
            />
          </div>

          {/* Sticky composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitPrompt();
            }}
            className="space-y-2.5 border-t border-[var(--border-subtle)] bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <select
                aria-label="Preferred zone"
                value={zone}
                onChange={(e) => setZone(e.target.value as CebuZone | 'all')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="all">Any zone</option>
                {ZONE_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {ZONE_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                aria-label="Time available"
                value={timeAvailable}
                onChange={(e) => setTimeAvailable(e.target.value as AiTimeAvailable)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Budget preference"
                value={budget}
                onChange={(e) => setBudget(e.target.value as BudgetTier | 'all')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="all">Any budget</option>
                {BUDGET_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {BUDGET_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                aria-label="Group type"
                value={groupFit}
                onChange={(e) => setGroupFit(e.target.value as GroupFit | 'all')}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="all">Anyone</option>
                {GROUP_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {GROUP_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <textarea
                id="ai-prompt-input"
                rows={2}
                maxLength={MAX_AI_PROMPT_LENGTH}
                disabled={loading}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!loading) void submitPrompt();
                  }
                }}
                placeholder={loading ? `${SUROY_NAME} is planning your route...` : `Ask ${SUROY_NAME} for a Cebu plan...`}
                className="min-w-0 flex-1 resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                aria-label={loading ? `${SUROY_NAME} is thinking` : `Send message to ${SUROY_NAME}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ink-primary)] text-white transition hover:bg-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between font-mono text-[9px] text-[var(--ink-muted)]">
              <span>
                {originLabel ? `From ${originLabel} · ` : ''}Chats &amp; cached plans saved locally.
              </span>
              <span>
                {prompt.length}/{MAX_AI_PROMPT_LENGTH}
              </span>
            </div>
          </form>
        </aside>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title={`Clear ${SUROY_NAME} chat history?`}
        description="This removes your visible conversation and resets the chat filters to defaults. Cached plans remain locally to save tokens."
        confirmLabel="Clear chat"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={handleClearChat}
      />
    </>
  );
}
