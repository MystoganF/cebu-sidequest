import { useState } from 'react';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import {
  BUDGET_LABELS,
  TRANSPO_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import { SpotImage } from '@/components/common/SpotImage';
import type { EnrichedLaagSpot } from '@/types/spot';

interface HighlightsSectionProps {
  spots: readonly EnrichedLaagSpot[];
  totalSpotCount: number;
  onSelectSpot: (spot: EnrichedLaagSpot) => void;
  onExploreAll: () => void;
}

export function HighlightsSection({
  spots,
  totalSpotCount,
  onSelectSpot,
  onExploreAll,
}: HighlightsSectionProps) {
  const [startIdx, setStartIdx] = useState(0);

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

  return (
    <section
      id="highlights"
      aria-label="Featured Cebu highlights"
      className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-8 lg:p-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
            <Compass className="h-3.5 w-3.5" />
            Highlights
          </p>
          <h2 className="mt-1 font-serif text-3xl font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-4xl">
            Curated routes &amp; standout stops
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
            Field notes, road tips, elevation, and live weather—built for locals and spontaneous weekend rides.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExploreAll}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            Explore all {totalSpotCount}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous highlight"
            className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next highlight"
            className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[var(--ink-primary)] text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {visibleSpots.map((spot) => {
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
              <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--bg-frame)]">
                <SpotImage
                  src={spot.localImage}
                  alt={spot.name}
                  spot={spot}
                  className="h-full w-full"
                  imgClassName="transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>

              <div className="mt-3 space-y-1">
                <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--accent-primary)] uppercase">
                  {ZONE_LABELS[spot.zone]} · {spot.municipality}
                </p>
                <h3 className="text-base font-semibold tracking-tight text-[var(--ink-primary)] transition group-hover:text-[var(--accent-primary)]">
                  {spot.name}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  {BUDGET_LABELS[spot.budgetTier]} · {spot.durationRange}
                  {primaryTranspo ? ` · ${primaryTranspo}` : ''}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-[var(--ink-muted)]">
        <span>
          {String((startIdx % spots.length) + 1).padStart(2, '0')} /{' '}
          {String(spots.length).padStart(2, '0')} featured
        </span>
        <span>Tap any card for road notes &amp; live weather</span>
      </div>
    </section>
  );
}
