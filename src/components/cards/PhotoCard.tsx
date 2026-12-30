import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Mountain,
  Scale,
} from 'lucide-react';
import type { ResolvedSpotImage } from '@/data/enrichedSpots';
import { BUDGET_LABELS, TRANSPO_LABELS, ZONE_LABELS } from '@/lib/matcher';
import { formatDistanceKm } from '@/lib/sidequest/distance';
import { FieldGuideCard } from './FieldGuideCard';
import type { SpotCardProps } from './spotCardMeta';

interface PhotoCardProps extends SpotCardProps {
  image: ResolvedSpotImage;
}

export function PhotoCard({
  spot,
  image,
  distanceKm,
  isSaved,
  isCompared,
  onOpen,
  onToggleSave,
  onToggleCompare,
}: PhotoCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === image.src) {
    return (
      <FieldGuideCard
        spot={spot}
        distanceKm={distanceKm}
        isSaved={isSaved}
        isCompared={isCompared}
        onOpen={onOpen}
        onToggleSave={onToggleSave}
        onToggleCompare={onToggleCompare}
      />
    );
  }

  return (
    <article
      onClick={() => onOpen(spot)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(spot);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open details for ${spot.name}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white transition hover:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 cursor-pointer"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-frame)]">
        <img
          src={image.src}
          alt={spot.name}
          onError={() => setFailedSrc(image.src)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />

        {distanceKm !== undefined && (
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-xs">
            {formatDistanceKm(distanceKm)} away
          </span>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(spot.id);
            }}
            aria-label={isCompared ? `Remove ${spot.name} from compare` : `Compare ${spot.name}`}
            aria-pressed={isCompared}
            title="Quick compare"
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition cursor-pointer ${
              isCompared
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-white/88 text-[var(--ink-primary)] hover:bg-white'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(spot.id);
            }}
            aria-label={isSaved ? `Remove ${spot.name} from Laag List` : `Save ${spot.name} to Laag List`}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved in Laag List' : 'Save to Laag List'}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition cursor-pointer ${
              isSaved
                ? 'bg-[var(--ink-primary)] text-white'
                : 'bg-white/88 text-[var(--ink-primary)] hover:bg-white'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
              {ZONE_LABELS[spot.zone]} · {spot.municipality}
            </p>
            {spot.status !== 'active' && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[9px] font-medium text-amber-900 uppercase">
                Recheck
              </span>
            )}
          </div>
          <h3 className="mt-1 text-base font-semibold text-[var(--ink-primary)]">
            {spot.name}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
            {spot.highlights[0]}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-3 font-mono text-[10px] text-[var(--ink-muted)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{BUDGET_LABELS[spot.budgetTier]}</span>
            <span>·</span>
            <span>{TRANSPO_LABELS[spot.transpoAccess[0]]}</span>
            {spot.elevationM !== undefined && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Mountain className="h-3 w-3" />
                  {spot.elevationM} m
                </span>
              </>
            )}
          </div>
          <span className="uppercase">Verified {spot.lastVerified}</span>
        </div>
      </div>
    </article>
  );
}