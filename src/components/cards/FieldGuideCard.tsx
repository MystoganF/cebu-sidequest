import {
  Bookmark,
  BookmarkCheck,
  Mountain,
  Scale,
} from 'lucide-react';
import {
  BUDGET_LABELS,
  CATEGORY_LABELS,
  TRANSPO_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import { formatDistanceKm } from '@/lib/sidequest/distance';
import {
  CATEGORY_ICONS,
  ZONE_ACCENTS,
  type SpotCardProps,
} from './spotCardMeta';

function TopographicBackdrop({ patternId }: { patternId: string }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-[var(--ink-primary)] opacity-[0.07]"
      viewBox="0 0 360 225"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id={patternId}
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 36 0 L 0 0 0 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
          />
        </pattern>
      </defs>
      <rect width="360" height="225" fill={`url(#${patternId})`} />
      {/* Subtle topographic contour lines */}
      <g fill="none" stroke="currentColor" strokeWidth="1.1">
        <path d="M-20,175 C55,140 100,190 175,155 C245,122 295,150 385,112" />
        <path d="M-20,145 C50,108 110,158 180,122 C250,86 300,118 385,78" />
        <path d="M-20,112 C62,78 122,126 192,88 C258,52 308,82 385,46" />
        <path d="M40,-10 C95,38 145,18 205,46 C265,74 315,32 375,18" />
        <ellipse cx="262" cy="112" rx="46" ry="26" transform="rotate(-12 262 112)" />
        <ellipse cx="262" cy="112" rx="26" ry="13" transform="rotate(-12 262 112)" />
      </g>
    </svg>
  );
}

export function FieldGuideCard({
  spot,
  distanceKm,
  isSaved,
  isCompared,
  onOpen,
  onToggleSave,
  onToggleCompare,
}: SpotCardProps) {
  const accent = ZONE_ACCENTS[spot.zone];
  const primaryCategory = spot.categories[0] ?? 'activity';
  const CategoryIcon = CATEGORY_ICONS[primaryCategory];
  const patternId = `csq-grid-${spot.id}`;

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
      <div
        className={`relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden bg-gradient-to-br p-4 ${accent.surface}`}
      >
        <TopographicBackdrop patternId={patternId} />
        <div className={`absolute inset-x-0 top-0 h-1 ${accent.bar}`} />

        {/* Subtle watermarked category emblem */}
        <CategoryIcon
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -right-3 h-28 w-28 text-[var(--ink-primary)] opacity-[0.06] transition duration-500 group-hover:scale-105 group-hover:opacity-[0.09]"
          strokeWidth={1.2}
        />

        <div className="relative z-10 flex items-start justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs ${accent.iconBg}`}
            >
              <CategoryIcon className="h-4.5 w-4.5" />
            </span>
            {distanceKm !== undefined ? (
              <span className="rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--ink-primary)]">
                {formatDistanceKm(distanceKm)} away
              </span>
            ) : (
              <span className="rounded-full border border-[var(--border-subtle)]/80 bg-white/75 px-2.5 py-1 font-mono text-[9px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                Field Note
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(spot.id);
              }}
              aria-label={isCompared ? `Remove ${spot.name} from compare` : `Compare ${spot.name}`}
              aria-pressed={isCompared}
              title="Quick compare"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                isCompared
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-white/85 text-[var(--ink-primary)] hover:bg-white'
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
              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                isSaved
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-white/85 text-[var(--ink-primary)] hover:bg-white'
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

        {/* Editorial center coordinate stamp */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/85 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-primary)]">
              {CATEGORY_LABELS[primaryCategory]}
            </span>
            {spot.elevationM !== undefined && spot.elevationM > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                <Mountain className="h-3 w-3 text-[var(--accent-primary)]" />
                {spot.elevationM} m
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] tracking-[0.06em] text-[var(--ink-muted)] uppercase">
            {spot.coords.lat.toFixed(2)}°N · {spot.coords.lng.toFixed(2)}°E
          </span>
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
            <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 text-[var(--ink-primary)]">
              {BUDGET_LABELS[spot.budgetTier]}
            </span>
            <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 text-[var(--ink-primary)]">
              {TRANSPO_LABELS[spot.transpoAccess[0]]}
            </span>
          </div>
          <span className="uppercase">Verified {spot.lastVerified}</span>
        </div>
      </div>
    </article>
  );
}
