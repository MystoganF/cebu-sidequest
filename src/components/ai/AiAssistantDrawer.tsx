import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Clock,
  Compass,
  Send,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { getEnrichedSpotById } from '@/data/enrichedSpots';
import { requestSidequestAi } from '@/lib/ai/aiClient';
import {
  MAX_AI_PROMPT_LENGTH,
  type AiSidequestResponse,
  type AiTimeAvailable,
} from '@/lib/ai/sidequestAiCore';
import {
  BUDGET_LABELS,
  GROUP_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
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
  onClose: () => void;
  onOpenSpot: (spot: EnrichedLaagSpot) => void;
  onToggleSave: (spotId: string) => void;
}

const STARTER_PROMPTS = [
  'Chill half-day in Busay & TCH with sunset views and coffee, easy budget.',
  'Rain-friendly Metro Cebu food and heritage route for a Saturday afternoon.',
  'Weekend South Cebu beach and waterfall plan without rushing.',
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

export function AiAssistantDrawer({
  open,
  savedIds,
  savedSet,
  rainChancePct,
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

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiSidequestResponse | null>(null);
  const [errorState, setErrorState] = useState<{
    status: number;
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const submitPrompt = async (customPrompt?: string) => {
    const trimmed = (customPrompt ?? prompt).trim();
    if (trimmed.length < 3) {
      setErrorState({
        status: 400,
        message: 'Describe your Cebu trip idea in at least 3 characters.',
      });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorState(null);
    setResult(null);

    const response = await requestSidequestAi(
      {
        prompt: trimmed,
        zone,
        budget,
        groupFit,
        timeAvailable,
        savedSpotIds: savedIds.slice(0, 10),
        ...(rainChancePct !== undefined ? { rainChancePct } : {}),
      },
      controller.signal
    );

    if (controller.signal.aborted) return;
    setLoading(false);

    if (response.ok) {
      setResult(response.data);
    } else {
      setErrorState({
        status: response.status,
        message: response.error,
        retryAfterSec: response.retryAfterSec,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-assistant-title"
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Grounded AI Planner
            </p>
            <h2
              id="ai-assistant-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Sidequest Assistant
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitPrompt();
            }}
            className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
          >
            <label
              htmlFor="ai-prompt-input"
              className="block font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase"
            >
              Describe your Cebu plan
            </label>
            <textarea
              id="ai-prompt-input"
              rows={3}
              maxLength={MAX_AI_PROMPT_LENGTH}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Half-day motorbike ride from IT Park with viewpoints and affordable coffee..."
              className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-muted)]">
              <span>Grounded only in our curated Cebu spot list.</span>
              <span>
                {prompt.length}/{MAX_AI_PROMPT_LENGTH}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="text-[10px] font-mono text-[var(--ink-muted)]">
                Zone
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value as CebuZone | 'all')}
                  className="mt-1 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">Any zone</option>
                  {ZONE_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {ZONE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[10px] font-mono text-[var(--ink-muted)]">
                Time
                <select
                  value={timeAvailable}
                  onChange={(e) =>
                    setTimeAvailable(e.target.value as AiTimeAvailable)
                  }
                  className="mt-1 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  {TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[10px] font-mono text-[var(--ink-muted)]">
                Budget
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value as BudgetTier | 'all')}
                  className="mt-1 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">Any budget</option>
                  {BUDGET_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {BUDGET_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[10px] font-mono text-[var(--ink-muted)]">
                Group
                <select
                  value={groupFit}
                  onChange={(e) => setGroupFit(e.target.value as GroupFit | 'all')}
                  className="mt-1 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-sans text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">Anyone</option>
                  {GROUP_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {GROUP_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {loading ? 'Building itinerary...' : 'Suggest a sidequest plan'}
            </button>
          </form>

          {/* Starter prompts */}
          {!result && !loading && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                Quick starters
              </p>
              <div className="space-y-1.5">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => {
                      setPrompt(starter);
                      void submitPrompt(starter);
                    }}
                    className="block w-full rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-left text-xs text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Skeleton loading state */}
          {loading && (
            <div
              className="space-y-3"
              aria-live="polite"
              aria-busy="true"
              aria-label="Generating itinerary"
            >
              <div className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                <div className="h-3 w-28 rounded bg-[var(--bg-frame)]" />
                <div className="mt-2.5 h-6 w-3/4 rounded bg-[var(--bg-frame)]" />
                <div className="mt-2 h-3 w-full rounded bg-[var(--bg-frame)]" />
                <div className="mt-1.5 h-3 w-5/6 rounded bg-[var(--bg-frame)]" />
              </div>
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-7 w-7 rounded-full bg-[var(--bg-frame)]" />
                    <div className="h-4 w-44 rounded bg-[var(--bg-frame)]" />
                  </div>
                  <div className="mt-2.5 h-3 w-full rounded bg-[var(--bg-frame)]" />
                  <div className="mt-1.5 h-3 w-2/3 rounded bg-[var(--bg-frame)]" />
                </div>
              ))}
            </div>
          )}

          {/* Error state (including HTTP 429 / 503) */}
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
                        ? 'AI planner not active in this environment'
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

          {/* Structured response cards (safe JSX rendering, no HTML injection) */}
          {result && !loading && (
            <div className="space-y-3" aria-live="polite">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                  Suggested Itinerary · {result.stops.length} stop
                  {result.stops.length === 1 ? '' : 's'}
                </p>
                <h3 className="mt-1 font-serif text-2xl leading-tight text-[var(--ink-primary)]">
                  {result.headline}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {result.summary}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--accent-primary)]">
                    <Wallet className="h-3 w-3" />
                    {result.estimatedBudgetNote}
                  </span>
                </div>

                {result.weatherTip && (
                  <p className="mt-2.5 rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--ink-muted)]">
                    {result.weatherTip}
                  </p>
                )}
              </div>

              <ol className="space-y-2.5">
                {result.stops.map((stop, idx) => {
                  const spot = getEnrichedSpotById(stop.spotId);
                  const isSaved = savedSet.has(stop.spotId);
                  return (
                    <li
                      key={stop.spotId}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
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
                                ? `Remove ${spot.name} from Laag List`
                                : `Save ${spot.name} to Laag List`
                            }
                            aria-pressed={isSaved}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition cursor-pointer ${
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

                      <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {stop.reason}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)]">
                          <Clock className="h-3 w-3 text-[var(--accent-primary)]" />
                          {stop.timingTip}
                        </span>

                        {spot && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenSpot(spot);
                            }}
                            className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                          >
                            <Compass className="h-3 w-3" />
                            Open details
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border-subtle)] bg-white px-5 py-3 font-mono text-[10px] text-[var(--ink-muted)]">
          AI suggestions stay grounded in our curated dataset. Always verify fares, schedules, and weather before heading out.
        </div>
      </aside>
    </div>
  );
}
