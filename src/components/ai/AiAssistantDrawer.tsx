import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Car,
  Check,
  Clock,
  CloudRain,
  CloudSun,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Route,
  Send,
  Sparkles,
  Sunset,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { enrichedSpots, getEnrichedSpotById } from '@/data/enrichedSpots';
import { requestSidequestAi } from '@/lib/ai/aiClient';
import { buildLocalFallbackPlan } from '@/lib/ai/localFallbackPlanner';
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
  type AiFallbackReason,
  type AiSidequestRequest,
  type AiSidequestResponse,
  type AiTimeAvailable,
} from '@/lib/ai/sidequestAiCore';
import {
  BUDGET_LABELS,
  GROUP_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import {
  buildEstimatePlanRoute,
  buildOsmDirectionsUrl,
  checkSunsetTiming,
  computePlanRoute,
  formatPlanDuration,
  type PlanRouteResult,
  type PlanWaypoint,
} from '@/lib/routing/planRoute';
import {
  buildGeoJsonFromPlan,
  buildGpxFromPlan,
  buildMarkdownFromPlan,
  sanitizeExportFilename,
  triggerPrintPlanPdf,
  triggerTextDownload,
} from '@/lib/export/planExport';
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
  onShowPlanRoute?: (route: PlanRouteResult) => void;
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

function getFallbackBadgeText(reason: AiFallbackReason | undefined): string {
  if (reason === 'quota_exhausted') return 'Local Planner · AI quota reached';
  if (reason === 'unconfigured') return 'Local Planner · Offline mode';
  return 'Local Planner · Backup mode';
}

function stripDuplicateBudgetPrefix(
  phpRange: string | undefined,
  note: string
): string {
  if (!phpRange) return note;
  const trimmedPhp = phpRange.trim();
  const trimmedNote = note.trim();
  if (trimmedNote.toLowerCase().startsWith(trimmedPhp.toLowerCase())) {
    return trimmedNote
      .slice(trimmedPhp.length)
      .replace(/^[\s\-–—:;.,·()]+/, '')
      .trim();
  }
  return trimmedNote;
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
  onShowPlanRoute,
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

  const [routeByMsgId, setRouteByMsgId] = useState<Record<string, PlanRouteResult>>({});
  const [routingMsgId, setRoutingMsgId] = useState<string | null>(null);
  const [exportMenuMsgId, setExportMenuMsgId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [retryCooldown, setRetryCooldown] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const retryTimerRef = useRef<number | null>(null);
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
      if (e.key === 'Escape') {
        if (exportMenuMsgId) setExportMenuMsgId(null);
        else onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, confirmClearOpen, exportMenuMsgId, onClose]);

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages.length, loading]);

  useEffect(() => {
    if (!copiedMsgId) return;
    const timer = window.setTimeout(() => setCopiedMsgId(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedMsgId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, []);

  if (!open) return null;

  const buildRequestPayload = (
    trimmedPrompt: string,
    overrideFilters?: {
      zone: CebuZone | 'all';
      budget: BudgetTier | 'all';
      groupFit: GroupFit | 'all';
      timeAvailable: AiTimeAvailable;
    }
  ): AiSidequestRequest => {
    const activeFilters = overrideFilters ?? {
      zone,
      budget,
      groupFit,
      timeAvailable,
    };
    const solarTarget = originCoords ?? CEBU_CENTER;
    const sunsetTime = getSolarSummary(solarTarget.lat, solarTarget.lng).sunset;
    const localTimeContext = buildLocalTimeContext();
    const weatherSummary =
      weatherCondition && temperatureC !== undefined && rainChancePct !== undefined
        ? `${weatherCondition}, ${temperatureC}°C, ${Math.round(rainChancePct)}% rain`
        : rainChancePct !== undefined
          ? `${Math.round(rainChancePct)}% rain chance`
          : undefined;

    return {
      prompt: trimmedPrompt,
      zone: activeFilters.zone,
      budget: activeFilters.budget,
      groupFit: activeFilters.groupFit,
      timeAvailable: activeFilters.timeAvailable,
      savedSpotIds: savedIds.slice(0, 10),
      ...(rainChancePct !== undefined ? { rainChancePct } : {}),
      ...(originLabel ? { originLabel } : {}),
      ...(originCoords ? { originCoords } : {}),
      ...(localTimeContext ? { localTimeContext } : {}),
      ...(sunsetTime && sunsetTime !== '—' ? { sunsetTime } : {}),
      ...(weatherSummary ? { weatherSummary } : {}),
    };
  };

  const buildWaypointsForPlan = (plan: AiSidequestResponse): PlanWaypoint[] => {
    const waypoints: PlanWaypoint[] = [
      {
        label: originLabel || 'Cebu City',
        point: originCoords ?? CEBU_CENTER,
        order: 0,
      },
    ];

    plan.stops.forEach((stop, idx) => {
      const spot = getEnrichedSpotById(stop.spotId);
      if (!spot) return;
      waypoints.push({
        label: spot.name,
        point: spot.coords,
        spotId: spot.id,
        order: idx + 1,
      });
    });

    return waypoints;
  };

  const resolveRouteForMessage = async (
    msgId: string,
    plan: AiSidequestResponse
  ): Promise<PlanRouteResult> => {
    const existing = routeByMsgId[msgId];
    if (existing) return existing;

    const waypoints = buildWaypointsForPlan(plan);
    setRoutingMsgId(msgId);
    try {
      const computed = await computePlanRoute(waypoints);
      setRouteByMsgId((prev) => ({ ...prev, [msgId]: computed }));
      return computed;
    } catch {
      const fallback = buildEstimatePlanRoute(waypoints);
      setRouteByMsgId((prev) => ({ ...prev, [msgId]: fallback }));
      return fallback;
    } finally {
      setRoutingMsgId(null);
    }
  };

  const handleShowRoute = async (msgId: string, plan: AiSidequestResponse) => {
    const route = await resolveRouteForMessage(msgId, plan);
    onShowPlanRoute?.(route);
  };

  const handleExport = async (
    kind: 'gpx' | 'geojson' | 'md' | 'pdf' | 'copy',
    msgId: string,
    plan: AiSidequestResponse
  ) => {
    setExportMenuMsgId(null);
    const slug = sanitizeExportFilename(plan.headline);

    if (kind === 'pdf') {
      const route = await resolveRouteForMessage(msgId, plan);
      triggerPrintPlanPdf(plan, route);
      return;
    }

    if (kind === 'gpx') {
      const route = await resolveRouteForMessage(msgId, plan);
      triggerTextDownload(buildGpxFromPlan(plan, route), `${slug}.gpx`, 'application/gpx+xml;charset=utf-8');
      return;
    }

    if (kind === 'geojson') {
      const route = await resolveRouteForMessage(msgId, plan);
      triggerTextDownload(
        buildGeoJsonFromPlan(plan, route),
        `${slug}.geojson`,
        'application/geo+json;charset=utf-8'
      );
      return;
    }

    const route = routeByMsgId[msgId] ?? null;
    const markdown = buildMarkdownFromPlan(plan, route);

    if (kind === 'md') {
      triggerTextDownload(markdown, `${slug}.md`, 'text/markdown;charset=utf-8');
      return;
    }

    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedMsgId(msgId);
    } catch {
      triggerTextDownload(markdown, `${slug}.md`, 'text/markdown;charset=utf-8');
    }
  };

  const runLocalFallbackNow = (userPromptText: string) => {
    const reqPayload = buildRequestPayload(userPromptText);
    const localPlan = buildLocalFallbackPlan(
      reqPayload,
      enrichedSpots,
      'unconfigured'
    );
    const assistantMsg: SuroyChatMessage = {
      id: createMessageId('a'),
      role: 'assistant',
      data: localPlan,
      fromCache: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
  };

  const submitPrompt = async (customPrompt?: string, bypassCache = false) => {
    if (loading) return;

    const trimmed = (customPrompt ?? prompt).trim();
    if (trimmed.length < 3) {
      setErrorState({
        status: 400,
        message: 'Describe your Cebu trip idea in at least 3 characters.',
      });
      return;
    }

    const requestPayload = buildRequestPayload(trimmed);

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
    if (!bypassCache) {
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
      // Only cache genuine AI plans so retries after quota reset can hit Gemini again
      if (response.data.source !== 'local-fallback') {
        storeCachedAiPlan(cacheKey, response.data);
      } else if (response.data.fallbackReason === 'quota_exhausted') {
        if (retryTimerRef.current !== null) {
          window.clearTimeout(retryTimerRef.current);
        }
        setRetryCooldown(true);
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          setRetryCooldown(false);
        }, 20_000);
      }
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
    setRouteByMsgId({});
    setExportMenuMsgId(null);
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
  const solarSunset = getSolarSummary(
    (originCoords ?? CEBU_CENTER).lat,
    (originCoords ?? CEBU_CENTER).lng
  ).sunset;
  const isRetryCoolingDown = retryCooldown;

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
          onClick={(e) => {
            e.stopPropagation();
            if (exportMenuMsgId) setExportMenuMsgId(null);
          }}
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
            <div className="h-full space-y-3 overflow-y-auto overscroll-contain p-4 pb-8 sm:p-5 sm:pb-8">
              {messages.length === 0 && !loading && (
                <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                    Ask <strong className="text-[var(--ink-primary)]">{SUROY_NAME}</strong> for a realistic Cebu itinerary grounded in our {enrichedSpots.length} curated spots. Plot routes on OpenStreetMap, export GPX/GeoJSON/Markdown, and keep plans cached locally.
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
                  const fallbackPrompt =
                    prevMsg?.role === 'user' ? prevMsg.prompt : lastUserPrompt;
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
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">
                            {msg.status === 429
                              ? 'Rate limit reached (HTTP 429)'
                              : msg.status === 503 || msg.status === 404
                                ? `${SUROY_NAME} is unavailable in static preview`
                                : 'Could not reach AI service'}
                          </p>
                          <p className="mt-0.5">{msg.message}</p>
                          {msg.retryAfterSec && (
                            <p className="mt-1 font-mono text-[10px] opacity-80">
                              Suggested wait: ~{msg.retryAfterSec}s
                            </p>
                          )}
                          {fallbackPrompt && (
                            <button
                              type="button"
                              onClick={() => runLocalFallbackNow(fallbackPrompt)}
                              className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-current/25 bg-white/80 px-3 py-1 font-mono text-[10px] font-semibold text-[var(--ink-primary)] transition hover:bg-white cursor-pointer"
                            >
                              <Compass className="h-3 w-3 text-[var(--accent-primary)]" />
                              Use Local Planner
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                const result = msg.data;
                const WeatherIcon = isRainyWeather ? CloudRain : CloudSun;
                const budgetHeadline = result.estimatedBudgetPhp || result.estimatedBudgetNote;
                const dedupedBudgetNote = stripDuplicateBudgetPrefix(
                  result.estimatedBudgetPhp,
                  result.estimatedBudgetNote
                );
                const isFallback = result.source === 'local-fallback';
                const planRoute = routeByMsgId[msg.id] ?? null;
                const isRouting = routingMsgId === msg.id;

                const waypoints = buildWaypointsForPlan(result);
                const firstWp = waypoints[0];
                const lastWp = waypoints[waypoints.length - 1];
                const osmUrl =
                  firstWp && lastWp && firstWp !== lastWp
                    ? buildOsmDirectionsUrl(firstWp.point, lastWp.point)
                    : null;

                const sunsetWarning =
                  planRoute && planRoute.totalDurationMin > 0
                    ? checkSunsetTiming(
                        result.bestLeaveTime,
                        planRoute.totalDurationMin,
                        solarSunset
                      )
                    : null;

                return (
                  <div key={msg.id} className="space-y-2">
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                          {SUROY_NAME} · {result.stops.length} stop
                          {result.stops.length === 1 ? '' : 's'}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {msg.fromCache && (
                            <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 font-mono text-[9px] text-[var(--ink-muted)]">
                              Cached · 0 tokens
                            </span>
                          )}
                          {isFallback && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[9px] font-medium text-amber-900">
                              {getFallbackBadgeText(result.fallbackReason)}
                            </span>
                          )}
                        </div>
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
                        {planRoute && planRoute.totalDistanceKm > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--ink-primary)]">
                            <Route className="h-3 w-3 text-[var(--accent-primary)]" />
                            ~{planRoute.totalDistanceKm.toFixed(1)} km · ~{formatPlanDuration(planRoute.totalDurationMin)} ·{' '}
                            {planRoute.provider === 'ors' ? 'OSM' : 'Est.'}
                          </span>
                        )}
                        {sunsetWarning && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                            <Sunset className="h-3 w-3 shrink-0" />
                            {sunsetWarning.label}
                          </span>
                        )}
                      </div>

                      {result.estimatedBudgetPhp && dedupedBudgetNote && (
                        <p className="mt-1.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                          {dedupedBudgetNote}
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

                      {/* Route, OSM, Export & Retry actions */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)]/70 pt-2.5">
                        <button
                          type="button"
                          disabled={isRouting}
                          onClick={() => void handleShowRoute(msg.id, result)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-3 py-1.5 font-mono text-[10px] font-semibold text-white transition hover:bg-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                        >
                          {isRouting ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <MapIcon className="h-3 w-3" />
                          )}
                          {isRouting ? 'Routing...' : 'Show Route'}
                        </button>

                        {osmUrl && (
                          <a
                            href={osmUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
                          >
                            Open in OSM
                            <ExternalLink className="h-3 w-3 text-[var(--accent-primary)]" />
                          </a>
                        )}

                        <div
                          className="relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExportMenuMsgId((prev) =>
                                prev === msg.id ? null : msg.id
                              )
                            }
                            aria-expanded={exportMenuMsgId === msg.id}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-[var(--accent-primary)]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Download className="h-3 w-3 text-[var(--accent-primary)]" />
                                Export
                              </>
                            )}
                          </button>

                          {exportMenuMsgId === msg.id && (
                            <div
                              role="menu"
                              className="absolute bottom-full left-0 z-30 mb-1.5 w-48 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white p-1 shadow-xl"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleExport('pdf', msg.id, result)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-frame)] cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                PDF / Print (.pdf)
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleExport('gpx', msg.id, result)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-frame)] cursor-pointer"
                              >
                                <Route className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                GPX (OSM / GPS)
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleExport('geojson', msg.id, result)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-frame)] cursor-pointer"
                              >
                                <FileCode2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                GeoJSON
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleExport('md', msg.id, result)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-frame)] cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                Markdown (.md)
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleExport('copy', msg.id, result)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-frame)] cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                Copy plan
                              </button>
                            </div>
                          )}
                        </div>

                        {isFallback && lastUserPrompt && (
                          <button
                            type="button"
                            disabled={loading || isRetryCoolingDown}
                            onClick={() => void submitPrompt(lastUserPrompt, true)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry with AI
                          </button>
                        )}
                      </div>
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
                  <div className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5">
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

              {/* Inline validation notice */}
              {errorState && !loading && (
                <div
                  role="alert"
                  className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
                >
                  {errorState.message}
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
                placeholder={
                  loading
                    ? `${SUROY_NAME} is planning your route...`
                    : `Ask ${SUROY_NAME} for a Cebu plan...`
                }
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
                {originLabel ? `From ${originLabel} · ` : ''}Saved locally only — clearing site data removes chats.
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
