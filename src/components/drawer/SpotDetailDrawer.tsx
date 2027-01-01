import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Banknote,
  Bike,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  CloudSun,
  Droplets,
  ExternalLink,
  Flag,
  Fuel,
  Image as ImageIcon,
  MapPin,
  Moon,
  Mountain,
  Navigation,
  Pill,
  Route,
  Scale,
  Stamp,
  Stethoscope,
  Store,
  Sunrise,
  Sunset,
  Users,
  Wallet,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { resolveSpotImage } from '@/data/enrichedSpots';
import { SpotImage } from '@/components/common/SpotImage';
import {
  BEST_TIME_LABELS,
  BUDGET_LABELS,
  CATEGORY_LABELS,
  GROUP_LABELS,
  TRANSPO_LABELS,
  VIBE_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import {
  CEBU_ORIGIN_PRESETS,
  type OriginSelection,
} from '@/lib/routing/originPresets';
import { cleanEssentialsList } from '@/lib/essentials/cleanEssentials';
import {
  formatDurationMin,
  type RouteEstimate,
} from '@/lib/routing/routeClient';
import { getSolarSummary } from '@/lib/solar/sun';
import { fetchSpotWeather, type SpotWeather } from '@/lib/weather/openMeteo';
import { TextWithGlossary } from '@/components/common/TermTooltip';
import { buildReportSpotUrl } from '@/lib/sidequest/reportLinks';
import type { EnrichedLaagSpot, EssentialKind, WeatherFit } from '@/types/spot';

interface SpotDetailDrawerProps {
  spot: EnrichedLaagSpot | null;
  origin: OriginSelection | null;
  routeEstimate: RouteEstimate | null;
  routeLoading: boolean;
  locatingOrigin?: boolean;
  isSaved: boolean;
  isCompared: boolean;
  isVisited: boolean;
  onSelectOrigin?: (origin: OriginSelection) => void;
  onUseGps?: () => void;
  onToggleSave: (spotId: string) => void;
  onToggleCompare: (spotId: string) => void;
  onToggleVisited: (spotId: string) => void;
  onOpenPoster: (spot: EnrichedLaagSpot) => void;
  onJumpToMap: () => void;
  onClose: () => void;
}

const WEATHER_FIT_LABELS: Record<WeatherFit, string> = {
  'rain-friendly': 'Rain-friendly',
  'best-dry': 'Best in dry weather',
  mixed: 'Mixed weather',
};

const ESSENTIAL_META: Record<EssentialKind, { label: string; icon: ReactNode }> = {
  fuel: { label: 'Fuel', icon: <Fuel className="h-3.5 w-3.5" /> },
  atm: { label: 'ATM', icon: <Banknote className="h-3.5 w-3.5" /> },
  pharmacy: { label: 'Pharmacy', icon: <Pill className="h-3.5 w-3.5" /> },
  clinic: { label: 'Clinic', icon: <Stethoscope className="h-3.5 w-3.5" /> },
  convenience: { label: 'Store', icon: <Store className="h-3.5 w-3.5" /> },
};

function toSafeHref(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? raw : null;
  } catch {
    return null;
  }
}

interface WeatherState {
  spotId: string;
  data: SpotWeather | null;
  failed: boolean;
}

export function SpotDetailDrawer({
  spot,
  origin,
  routeEstimate,
  routeLoading,
  locatingOrigin = false,
  isSaved,
  isCompared,
  isVisited,
  onSelectOrigin,
  onUseGps,
  onToggleSave,
  onToggleCompare,
  onToggleVisited,
  onOpenPoster,
  onJumpToMap,
  onClose,
}: SpotDetailDrawerProps) {
  const [weatherState, setWeatherState] = useState<WeatherState>({
    spotId: '',
    data: null,
    failed: false,
  });

  useEffect(() => {
    if (!spot) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [spot, onClose]);

  const includeMarine = spot
    ? spot.zone === 'islands' ||
      spot.zone === 'mactan' ||
      spot.categories.includes('beach') ||
      spot.transpoAccess.includes('boat-needed')
    : false;

  useEffect(() => {
    if (!spot) return;

    let active = true;
    const spotId = spot.id;

    fetchSpotWeather(spot.coords.lat, spot.coords.lng, includeMarine).then((data) => {
      if (!active) return;
      setWeatherState({ spotId, data, failed: data === null });
    });

    return () => {
      active = false;
    };
  }, [spot, includeMarine]);

  const solar = useMemo(
    () => (spot ? getSolarSummary(spot.coords.lat, spot.coords.lng) : null),
    [spot]
  );

  if (!spot) return null;

  const resolved = resolveSpotImage(spot);
  const weather = weatherState.spotId === spot.id ? weatherState.data : null;
  const weatherLoading = weatherState.spotId !== spot.id;
  const weatherFailed = weatherState.spotId === spot.id && weatherState.failed;

  const isRainyDryRisk =
    weather !== null &&
    spot.weatherFit === 'best-dry' &&
    (weather.rainChancePct >= 45 || weather.weatherCode >= 51);

  const showWeatherAdvisory =
    weather !== null &&
    (weather.rainChancePct >= 60 ||
      weather.weatherCode >= 61 ||
      (weather.waveHeightM !== undefined && weather.waveHeightM >= 1.5) ||
      weather.windSpeedKmh >= 35);

  const cleanedEssentials = cleanEssentialsList(spot.essentials, 6);

  const mapsHref = toSafeHref(spot.googleMapsUrl);
  const wazeHref = `https://waze.com/ul?ll=${spot.coords.lat.toFixed(5)},${spot.coords.lng.toFixed(5)}&navigate=yes`;
  const sourceHref = toSafeHref(resolved?.sourcePage);
  const licenseHref = toSafeHref(resolved?.licenseUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-xs md:items-stretch"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="spot-drawer-title"
    >
      <aside
        className="flex h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] shadow-2xl md:h-full md:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] md:hidden" aria-hidden="true" />
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* Header visual */}
          <div className="relative aspect-[16/10] max-h-72 w-full shrink-0 overflow-hidden bg-[var(--bg-frame)]">
            <SpotImage
              src={resolved?.src}
              alt={spot.name}
              spot={spot}
              variant="hero"
              loading="eager"
              className="h-full w-full"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1917]/80 via-[#0b1917]/15 to-[#0b1917]/30"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close spot details"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/30 text-white backdrop-blur-md transition hover:bg-black/50 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.12em] text-[var(--accent-soft)] uppercase">
                  {ZONE_LABELS[spot.zone]} · {spot.municipality}
                </p>
                <h2
                  id="spot-drawer-title"
                  className="mt-1 font-serif text-3xl leading-[1.06] text-white sm:text-4xl"
                >
                  {spot.name}
                </h2>
              </div>

              {spot.elevationM !== undefined && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur-xs">
                  <Mountain className="h-3 w-3 text-[var(--accent-soft)]" />
                  {spot.elevationM} m
                </span>
              )}
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-6">
            {/* Image credit line */}
            {resolved && (
              <p className="-mt-3 font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
                Photo: {resolved.credit}
                {resolved.license && (
                  <>
                    {' · '}
                    {licenseHref ? (
                      <a
                        href={licenseHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-[var(--accent-primary)]"
                      >
                        {resolved.license}
                      </a>
                    ) : (
                      resolved.license
                    )}
                  </>
                )}
                {sourceHref && (
                  <>
                    {' · '}
                    <a
                      href={sourceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-[var(--accent-primary)]"
                    >
                      Source
                    </a>
                  </>
                )}
              </p>
            )}

            {/* Status notice */}
            {spot.status !== 'active' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong className="font-semibold">
                    {spot.status === 'temporarily-closed'
                      ? 'Temporarily closed'
                      : 'Double-check before going'}
                  </strong>
                  <p className="mt-0.5">
                    Access, exact pin, or operating hours may have changed since last review ({spot.lastVerified}).
                  </p>
                </div>
              </div>
            )}

            {/* Quick metadata pills */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                  <Wallet className="h-3 w-3" />
                  Budget
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {BUDGET_LABELS[spot.budgetTier]}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                  <Clock className="h-3 w-3" />
                  Stay
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {spot.durationRange}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                  <Bike className="h-3 w-3" />
                  Access
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {TRANSPO_LABELS[spot.transpoAccess[0]]}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                  <Users className="h-3 w-3" />
                  Best for
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {spot.groupFit.map((g) => GROUP_LABELS[g]).join(', ')}
                </p>
              </div>
            </div>

            {/* Route estimate bar */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  <Route className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {origin ? `Route from ${origin.label}` : 'Travel Estimate'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToMap();
                  }}
                  className="font-mono text-[10px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {origin ? 'View on map' : 'Set origin'}
                </button>
              </div>

              {!origin ? (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Choose a quick starting hub below or use GPS to see estimated distance and drive time:
                </p>
              ) : routeLoading ? (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Calculating route from {origin.label}...
                </p>
              ) : routeEstimate ? (
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-serif text-2xl text-[var(--ink-primary)]">
                      {routeEstimate.distanceKm.toFixed(1)} km · ~{formatDurationMin(routeEstimate.durationMin)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                        routeEstimate.source === 'openrouteservice'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'bg-orange-100 text-orange-900'
                      }`}
                    >
                      {routeEstimate.source === 'openrouteservice'
                        ? 'OpenRouteService'
                        : 'Haversine fallback'}
                    </span>
                  </div>
                  <ul className="space-y-0.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    {routeEstimate.disclaimers.map((note) => (
                      <li key={note}>• {note}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {(onSelectOrigin || onUseGps) && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)]/70 pt-3">
                  {CEBU_ORIGIN_PRESETS.map((preset) => {
                    const active = origin?.label === preset.label;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onSelectOrigin?.(preset)}
                        className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition cursor-pointer ${
                          active
                            ? 'bg-[var(--ink-primary)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  {onUseGps && (
                    <button
                      type="button"
                      disabled={locatingOrigin}
                      onClick={onUseGps}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--accent-primary)] transition hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-60 cursor-pointer"
                    >
                      {locatingOrigin ? 'Locating...' : 'Use GPS'}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Category / Vibe / Best Time tags */}
            <div className="flex flex-wrap gap-1.5">
              {spot.categories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--accent-primary)]"
                >
                  {CATEGORY_LABELS[cat]}
                </span>
              ))}
              {spot.vibes.map((vibe) => (
                <span
                  key={vibe}
                  className="rounded-full border border-[var(--border-subtle)] bg-white px-2.5 py-1 font-mono text-[10px] text-[var(--ink-muted)]"
                >
                  {VIBE_LABELS[vibe]}
                </span>
              ))}
              <span className="rounded-full border border-[var(--border-subtle)] bg-white px-2.5 py-1 font-mono text-[10px] text-[var(--ink-muted)]">
                {WEATHER_FIT_LABELS[spot.weatherFit]}
              </span>
            </div>

            {/* Live Weather & Marine */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  <CloudSun className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Live Conditions · Open-Meteo
                </h3>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                  30m cache
                </span>
              </div>

              {weatherLoading ? (
                <p className="mt-3 text-xs text-[var(--ink-muted)]">
                  Checking local weather{includeMarine ? ' and wave data' : ''}...
                </p>
              ) : weatherFailed || !weather ? (
                <p className="mt-3 text-xs text-[var(--ink-muted)]">
                  Live weather is temporarily unavailable. Check{' '}
                  <a
                    href="https://www.pagasa.dost.gov.ph/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[var(--accent-primary)]"
                  >
                    PAGASA
                  </a>{' '}
                  before traveling.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-3xl text-[var(--ink-primary)]">
                        {weather.temperatureC}°C
                      </span>
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        {weather.conditionLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {weather.rainChancePct}% rain
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wind className="h-3.5 w-3.5" />
                        {weather.windSpeedKmh} km/h
                      </span>
                      {weather.waveHeightM !== undefined && (
                        <span className="inline-flex items-center gap-1">
                          <Waves className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          {weather.waveHeightM} m
                          {weather.wavePeriodS ? ` (${weather.wavePeriodS}s)` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {isRainyDryRisk && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>
                        Rain/drizzle reported — check slip risk &amp; water levels before committing to this spot.
                      </span>
                    </div>
                  )}

                  {showWeatherAdvisory && (
                    <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-[11px] leading-relaxed text-orange-950">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-sun)]" />
                      <span>
                        Higher rain, wind, or wave activity detected—confirm advisories on{' '}
                        <a
                          href="https://www.pagasa.dost.gov.ph/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold underline"
                        >
                          PAGASA
                        </a>{' '}
                        before heading out.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Solar & Moon (offline suncalc) */}
            {solar && (
              <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                <h3 className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Today&apos;s Light · Asia/Manila
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                      <Sunrise className="h-3.5 w-3.5 text-[var(--accent-sun)]" />
                      Sunrise
                    </span>
                    <p className="mt-0.5 font-mono text-xs font-medium text-[var(--ink-primary)]">
                      {solar.sunrise}
                    </p>
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                      <Sunset className="h-3.5 w-3.5 text-[var(--accent-sun)]" />
                      Golden hr → Sunset
                    </span>
                    <p className="mt-0.5 font-mono text-xs font-medium text-[var(--ink-primary)]">
                      {solar.eveningGoldenStart} → {solar.sunset}
                    </p>
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                      <Moon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      Moon
                    </span>
                    <p className="mt-0.5 font-mono text-xs font-medium text-[var(--ink-primary)]">
                      {solar.moonLabel} ({solar.moonFractionPct}%)
                    </p>
                  </div>
                </div>
                <p className="mt-3 border-t border-[var(--border-subtle)]/70 pt-2.5 text-[11px] text-[var(--ink-muted)]">
                  Best windows: {spot.bestTime.map((t) => BEST_TIME_LABELS[t]).join(', ')}
                </p>
              </section>
            )}

            {/* Notes & Tips */}
            <section className="space-y-4">
              <div>
                <h3 className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Budget & Road Notes
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                  <TextWithGlossary text={spot.budgetNote} />
                </p>
                {spot.roadNote && (
                  <p className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    <strong className="font-semibold text-[var(--ink-primary)]">
                      Road note:{' '}
                    </strong>
                    <TextWithGlossary text={spot.roadNote} />
                  </p>
                )}
              </div>

              <div>
                <h3 className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Highlights
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-[var(--ink-primary)]">
                  {spot.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                      <span className="leading-relaxed">
                        <TextWithGlossary text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Practical Tips
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-muted)]">
                  {spot.practicalTips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border-subtle)]" />
                      <span className="leading-relaxed">
                        <TextWithGlossary text={tip} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Nearby Essentials (Overpass cache) */}
            {cleanedEssentials.length > 0 && (
              <section>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[10px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                    Nearby Essentials (OSM)
                  </h3>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    ≤ 10 km straight-line
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {cleanedEssentials.map((pin) => {
                    const meta = ESSENTIAL_META[pin.kind];
                    const pinHref = `https://www.google.com/maps/search/?api=1&query=${pin.lat.toFixed(5)},${pin.lng.toFixed(5)}`;
                    return (
                      <a
                        key={`${pin.kind}-${pin.lat}-${pin.lng}`}
                        href={pinHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2.5 transition hover:border-[var(--accent-primary)]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-frame)] text-[var(--accent-primary)]">
                            {meta.icon}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-medium text-[var(--ink-primary)]">
                              {pin.name}
                            </span>
                            <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                              {meta.label}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                          {pin.distanceKm.toFixed(1)} km
                        </span>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Coordinates + Verified stamp */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 font-mono text-[11px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                {spot.coords.lat.toFixed(4)}°N, {spot.coords.lng.toFixed(4)}°E
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Verified {spot.lastVerified}
              </span>
            </div>

            <div className="flex justify-end">
              <a
                href={buildReportSpotUrl(spot)}
                className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--ink-muted)] transition hover:text-[var(--accent-primary)]"
              >
                <Flag className="h-3 w-3" />
                Report closed or outdated info
              </a>
            </div>
          </div>
        </div>

        {/* Sticky bottom navigation CTA bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] bg-white px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => onToggleSave(spot.id)}
            aria-label={isSaved ? `Remove ${spot.name} from Laag List` : `Save ${spot.name} to Laag List`}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved in Laag List' : 'Save to Laag List'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
              isSaved
                ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(spot.id)}
            aria-label={isCompared ? `Remove ${spot.name} from Quick Compare` : `Add ${spot.name} to Quick Compare`}
            aria-pressed={isCompared}
            title={isCompared ? 'In Quick Compare' : 'Add to Quick Compare'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
              isCompared
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleVisited(spot.id)}
            aria-label={isVisited ? `Remove visited stamp for ${spot.name}` : `Mark ${spot.name} as visited`}
            aria-pressed={isVisited}
            title={isVisited ? 'Stamped in Passport' : 'Mark visited in Passport'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
              isVisited
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            <Stamp className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenPoster(spot)}
            aria-label={`Create Sidequest Poster for ${spot.name}`}
            title="Export Sidequest Poster"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
          >
            <ImageIcon className="h-4 w-4" />
          </button>

          {mapsHref && (
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)]"
            >
              Google Maps & Photos
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <a
            href={wazeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
          >
            <Navigation className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Waze
          </a>
        </div>
      </aside>
    </div>
  );
}