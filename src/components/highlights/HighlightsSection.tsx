import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Compass, Search } from 'lucide-react';
import {
  BUDGET_LABELS,
  TRANSPO_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import type { EnrichedLaagSpot } from '@/types/spot';

interface HighlightsSectionProps {
  spots: readonly EnrichedLaagSpot[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onSelectSpot: (spot: EnrichedLaagSpot) => void;
}

const SLOT_CLASSES = [
  'h-[320px] sm:h-[360px]',
  'h-[260px] sm:h-[245px] sm:mt-16',
  'h-[280px] sm:h-[290px] sm:mt-4',
] as const;

export function HighlightsSection({
  spots,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onSelectSpot,
}: HighlightsSectionProps) {
  const [startIdx, setStartIdx] = useState(0);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set());

  const markFailed = (id: string) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const visibleCount = Math.min(3, spots.length);
  const visibleSpots: EnrichedLaagSpot[] = [];
  for (let i = 0; i < visibleCount; i += 1) {
    const item = spots[(startIdx + i) % spots.length];
    if (item) visibleSpots.push(item);
  }

  const handlePrev = () => {
    if (spots.length === 0) return;
    setStartIdx((prev) => (prev - 1 + spots.length) % spots.length);
  };

  const handleNext = () => {
    if (spots.length === 0) return;
    setStartIdx((prev) => (prev + 1) % spots.length);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
  };

  return (
    <section
      id="highlights"
      aria-label="Featured Cebu highlights"
      className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-10 lg:p-14"
    >
      <div className="mb-8 inline-flex rounded-full border border-[var(--border-subtle)] px-3.5 py-1 text-xs font-medium text-[var(--ink-muted)]">
        Highlights
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.7fr)] lg:gap-12">
        {/* Left editorial column + bottom unified search/AI capsule */}
        <div className="flex flex-col justify-between gap-10">
          <div>
            <h2 className="font-serif text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-5xl lg:text-[52px]">
              Cebu hidden gems along our curated routes
            </h2>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-[var(--ink-muted)]">
              Practical field notes, road tips, elevation, and live weather—built
              for locals, travelers, and spontaneous weekend rides.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-sm items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-white p-1.5 pl-4 shadow-xs transition focus-within:border-[var(--accent-primary)]"
          >
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search spots or try 'sunset motor'..."
              aria-label="Search spots or ask matcher"
              className="w-full min-w-0 bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search Cebu spots"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ink-primary)] text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Right staggered 3-card carousel + bottom nav buttons */}
        <div className="flex flex-col justify-between gap-8">
          <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-3">
            {visibleSpots.map((spot, idx) => {
              const primaryTranspo = spot.transpoAccess[0]
                ? TRANSPO_LABELS[spot.transpoAccess[0]]
                : '';

              return (
                <article
                  key={spot.id}
                  onClick={() => onSelectSpot(spot)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSpot(spot);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`View ${spot.name}`}
                  className="group cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-full overflow-hidden rounded-2xl bg-[var(--bg-frame)] ${
                      SLOT_CLASSES[idx] ?? SLOT_CLASSES[0]
                    }`}
                  >
                    {spot.localImage && !failedIds.has(spot.id) ? (
                      <img
                        src={spot.localImage}
                        alt={spot.name}
                        onError={() => markFailed(spot.id)}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#e7efec] to-[#d0e1dc] p-4 text-[var(--ink-muted)]">
                        <Compass className="h-6 w-6 text-[var(--accent-primary)]" />
                        <span className="font-mono text-[10px] uppercase">
                          {ZONE_LABELS[spot.zone]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-1">
                    <h3 className="text-[17px] font-semibold tracking-tight text-[var(--ink-primary)] transition group-hover:text-[var(--accent-primary)]">
                      {spot.name}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {BUDGET_LABELS[spot.budgetTier]} · {spot.durationRange}
                      {primaryTranspo ? ` · ${primaryTranspo}` : ''}
                    </p>
                    <div className="flex items-center gap-2 pt-1.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Compass className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {ZONE_LABELS[spot.zone]} · Verified {spot.lastVerified}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {String((startIdx % spots.length) + 1).padStart(2, '0')} /{' '}
              {String(spots.length).padStart(2, '0')} featured
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous highlight"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eef2f0] text-[var(--ink-primary)] transition hover:bg-[#dfe7e3] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next highlight"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ink-primary)] text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}