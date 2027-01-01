import { useEffect, useMemo } from 'react';
import { ExternalLink, Scale, Sunset, Trash2, X } from 'lucide-react';
import { resolveSpotImage } from '@/data/enrichedSpots';
import { SpotImage } from '@/components/common/SpotImage';
import {
  BEST_TIME_LABELS,
  BUDGET_LABELS,
  TRANSPO_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import {
  formatDistanceKm,
  haversineKm,
  type GeoPoint,
} from '@/lib/sidequest/distance';
import { getSolarSummary } from '@/lib/solar/sun';
import { TextWithGlossary } from '@/components/common/TermTooltip';
import type { EnrichedLaagSpot, WeatherFit } from '@/types/spot';

interface QuickCompareDrawerProps {
  open: boolean;
  spots: readonly EnrichedLaagSpot[];
  userLocation: GeoPoint | null;
  onClose: () => void;
  onOpenSpot: (spot: EnrichedLaagSpot) => void;
  onRemove: (spotId: string) => void;
  onClear: () => void;
}

const WEATHER_FIT_LABELS: Record<WeatherFit, string> = {
  'rain-friendly': 'Rain-friendly',
  'best-dry': 'Best in dry weather',
  mixed: 'Mixed weather',
};

export function QuickCompareDrawer({
  open,
  spots,
  userLocation,
  onClose,
  onOpenSpot,
  onRemove,
  onClear,
}: QuickCompareDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const spotPairDistance = useMemo(() => {
    if (spots.length !== 2) return null;
    const [a, b] = spots;
    if (!a || !b) return null;
    return haversineKm(a.coords.lat, a.coords.lng, b.coords.lat, b.coords.lng);
  }, [spots]);

  const solarMap = useMemo(() => {
    const entries = spots.map((s) => [s.id, getSolarSummary(s.coords.lat, s.coords.lng)] as const);
    return new Map(entries);
  }, [spots]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-xs md:items-stretch"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-compare-title"
    >
      <aside
        className="flex h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] shadow-2xl md:h-full md:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Scale className="h-3.5 w-3.5" />
              Side-by-Side
            </p>
            <h2
              id="quick-compare-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Compare Spots
            </h2>
            {spotPairDistance !== null && (
              <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                {formatDistanceKm(spotPairDistance)} apart (straight-line estimate)
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {spots.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Quick Compare"
              className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {spots.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white px-6 py-12 text-center">
              <Scale className="mx-auto h-7 w-7 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-primary)]">
                Pick up to 2 spots to compare side by side.
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Tap the scale icon on any spot card or inside its detail drawer.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {spots.map((spot) => {
                const solar = solarMap.get(spot.id);
                const distanceFromUser = userLocation
                  ? haversineKm(
                      userLocation.lat,
                      userLocation.lng,
                      spot.coords.lat,
                      spot.coords.lng
                    )
                  : null;

                return (
                  <div
                    key={spot.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
                  >
                    <div>
                      <SpotImage
                        src={resolveSpotImage(spot)?.src}
                        alt={spot.name}
                        spot={spot}
                        className="mb-3 aspect-[4/3] w-full rounded-xl border border-[var(--border-subtle)]/70"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                            {ZONE_LABELS[spot.zone]}
                          </p>
                          <h3 className="mt-0.5 font-serif text-2xl leading-tight text-[var(--ink-primary)]">
                            {spot.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            {spot.municipality}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(spot.id)}
                          aria-label={`Remove ${spot.name} from compare`}
                          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <dl className="mt-4 space-y-3 border-t border-[var(--border-subtle)]/70 pt-3 text-xs">
                        <div>
                          <dt className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            Budget
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                            {BUDGET_LABELS[spot.budgetTier]}
                          </dd>
                          <dd className="mt-0.5 leading-relaxed text-[var(--ink-muted)]">
                            <TextWithGlossary text={spot.budgetNote} />
                          </dd>
                        </div>

                        <div>
                          <dt className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            Distance & Stay
                          </dt>
                          <dd className="mt-0.5 text-[var(--ink-primary)]">
                            {distanceFromUser !== null
                              ? `${formatDistanceKm(distanceFromUser)} straight-line · `
                              : 'Enable Near Me for distance · '}
                            {spot.durationRange}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            Transpo Access
                          </dt>
                          <dd className="mt-0.5 text-[var(--ink-primary)]">
                            {spot.transpoAccess.map((t) => TRANSPO_LABELS[t]).join(', ')}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            Weather Fit & Elevation
                          </dt>
                          <dd className="mt-0.5 text-[var(--ink-primary)]">
                            {WEATHER_FIT_LABELS[spot.weatherFit]}
                            {spot.elevationM !== undefined ? ` · ${spot.elevationM} m` : ''}
                          </dd>
                        </div>

                        <div>
                          <dt className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            <Sunset className="h-3 w-3 text-[var(--accent-sun)]" />
                            Best Window & Golden Hr
                          </dt>
                          <dd className="mt-0.5 text-[var(--ink-primary)]">
                            {spot.bestTime.map((t) => BEST_TIME_LABELS[t]).join(', ')}
                          </dd>
                          {solar && (
                            <dd className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
                              {solar.eveningGoldenStart} → {solar.sunset}
                            </dd>
                          )}
                        </div>

                        <div>
                          <dt className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                            Road Note
                          </dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--ink-muted)]">
                            {spot.roadNote ? (
                              <TextWithGlossary text={spot.roadNote} />
                            ) : (
                              'Standard paved/city approach; check Maps traffic before leaving.'
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-[var(--border-subtle)]/70 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSpot(spot);
                        }}
                        className="flex-1 rounded-xl bg-[var(--ink-primary)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
                      >
                        Full details
                      </button>
                      <a
                        href={spot.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${spot.name} on Google Maps`}
                        className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}

              {spots.length === 1 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/60 p-6 text-center">
                  <Scale className="h-6 w-6 text-[var(--ink-muted)]" />
                  <p className="mt-2.5 text-xs font-medium text-[var(--ink-primary)]">
                    Select one more spot
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    Compare budget, road notes, rain-friendliness, and golden hour side by side.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border-subtle)] bg-white px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
            <strong className="font-semibold text-[var(--ink-primary)]">Local session only:</strong> Compare selections stay in this browser tab and are not synced to an account.
          </p>
        </div>
      </aside>
    </div>
  );
}