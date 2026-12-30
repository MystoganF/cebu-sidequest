import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Bike,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  Compass,
  ExternalLink,
  Flag,
  Fuel,
  Image as ImageIcon,
  MapPin,
  Mountain,
  Navigation,
  Pill,
  Stamp,
  Stethoscope,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AdSlot } from '@/components/common/AdSlot';
import { ADSENSE_SLOTS } from '@/config/site';

const LazySidequestPosterModal = lazy(() =>
  import('@/components/poster/SidequestPosterModal').then((m) => ({
    default: m.SidequestPosterModal,
  }))
);
import {
  enrichedSpots,
  getEnrichedSpotById,
  resolveSpotImage,
} from '@/data/enrichedSpots';
import {
  BEST_TIME_LABELS,
  BUDGET_LABELS,
  CATEGORY_LABELS,
  GROUP_LABELS,
  TRANSPO_LABELS,
  VIBE_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import { haversineKm } from '@/lib/sidequest/distance';
import {
  loadSavedSpotIds,
  saveSpotIds,
} from '@/lib/sidequest/laagListStorage';
import {
  EMPTY_PASSPORT,
  loadPassport,
  savePassport,
  toggleVisitedStamp,
  type PassportState,
} from '@/lib/sidequest/passportStorage';
import { buildReportSpotUrl } from '@/lib/sidequest/reportLinks';
import { applyDocumentMeta } from '@/lib/seo/meta';
import { NotFoundPage } from './StaticPages';
import type { EnrichedLaagSpot, EssentialKind, WeatherFit } from '@/types/spot';

const VALID_IDS = new Set(enrichedSpots.map((s) => s.id));

const WEATHER_FIT_LABELS: Record<WeatherFit, string> = {
  'rain-friendly': 'Rain-friendly',
  'best-dry': 'Best in dry weather',
  mixed: 'Mixed weather',
};

const ESSENTIAL_LABELS: Record<EssentialKind, string> = {
  fuel: 'Fuel',
  atm: 'ATM',
  pharmacy: 'Pharmacy',
  clinic: 'Clinic',
  convenience: 'Store',
};

function renderEssentialIcon(kind: EssentialKind) {
  switch (kind) {
    case 'fuel':
      return <Fuel className="h-3.5 w-3.5" />;
    case 'atm':
      return <Banknote className="h-3.5 w-3.5" />;
    case 'pharmacy':
      return <Pill className="h-3.5 w-3.5" />;
    case 'clinic':
      return <Stethoscope className="h-3.5 w-3.5" />;
    case 'convenience':
      return <Store className="h-3.5 w-3.5" />;
  }
}

export function SpotPage() {
  const { slug } = useParams();
  const spot = slug ? getEnrichedSpotById(slug) : undefined;

  // Defer localStorage reads until after mount so SSR and client initial render match cleanly
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [passport, setPassport] = useState<PassportState>(EMPTY_PASSPORT);
  const [hydrated, setHydrated] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [failedImgSrc, setFailedImgSrc] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setSavedIds(loadSavedSpotIds(VALID_IDS));
      setPassport(loadPassport(VALID_IDS));
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSpotIds(savedIds);
  }, [savedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    savePassport(passport);
  }, [passport, hydrated]);

  useEffect(() => {
    if (!spot) return;
    applyDocumentMeta({
      title: `${spot.name} — ${ZONE_LABELS[spot.zone]}`,
      description: `${spot.highlights[0]} Budget: ${BUDGET_LABELS[spot.budgetTier]}. Access: ${TRANSPO_LABELS[spot.transpoAccess[0]]}. Verified ${spot.lastVerified}.`,
      path: `/spot/${spot.id}`,
    });
  }, [spot]);

  const nearbySpots = useMemo(() => {
    if (!spot) return [] as Array<{ spot: EnrichedLaagSpot; km: number }>;
    return enrichedSpots
      .filter((other) => other.id !== spot.id)
      .map((other) => ({
        spot: other,
        km: haversineKm(
          spot.coords.lat,
          spot.coords.lng,
          other.coords.lat,
          other.coords.lng
        ),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);
  }, [spot]);

  if (!spot) {
    return <NotFoundPage />;
  }

  const resolved = resolveSpotImage(spot);
  const isSaved = savedIds.includes(spot.id);
  const isVisited = passport.visited.some((v) => v.spotId === spot.id);
  const wazeHref = `https://waze.com/ul?ll=${spot.coords.lat.toFixed(5)},${spot.coords.lng.toFixed(5)}&navigate=yes`;

  const savedSpotsList = savedIds
    .map((id) => getEnrichedSpotById(id))
    .filter((s): s is EnrichedLaagSpot => Boolean(s));

  const toggleSave = () => {
    setSavedIds((prev) =>
      prev.includes(spot.id) ? prev.filter((id) => id !== spot.id) : [...prev, spot.id]
    );
  };

  const toggleVisited = () => {
    setPassport((prev) => toggleVisitedStamp(prev, spot.id));
  };

  return (
    <SiteLayout maxWidthClass="max-w-[1040px]">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
        <Link to="/" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)]">
          <ArrowLeft className="h-3 w-3" />
          Explorer
        </Link>
        <span>/</span>
        <Link to={`/zone/${spot.zone}`} className="hover:text-[var(--accent-primary)]">
          {ZONE_LABELS[spot.zone]}
        </Link>
        <span>/</span>
        <span className="text-[var(--ink-primary)]">{spot.name}</span>
      </nav>

      <article className="space-y-6">
        <header className="overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="relative h-64 w-full overflow-hidden bg-gradient-to-br from-[#0f2b27] to-[#1d544c] sm:h-80">
            {resolved && failedImgSrc !== resolved.src ? (
              <img
                src={resolved.src}
                alt={spot.name}
                onError={() => setFailedImgSrc(resolved.src)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col justify-between p-6 text-white/85">
                <Compass className="h-8 w-8 text-[var(--accent-soft)]" />
                <span className="font-mono text-[10px] tracking-[0.08em] uppercase">
                  {spot.coords.lat.toFixed(4)}°N · {spot.coords.lng.toFixed(4)}°E
                </span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1917]/82 via-[#0b1917]/20 to-transparent"
            />
            <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.12em] text-[var(--accent-soft)] uppercase">
                  {ZONE_LABELS[spot.zone]} · {spot.municipality}
                </p>
                <h1 className="mt-1 font-serif text-4xl leading-[1.06] text-white sm:text-5xl">
                  {spot.name}
                </h1>
              </div>
              {spot.elevationM !== undefined && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-xs">
                  <Mountain className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                  {spot.elevationM} m
                </span>
              )}
            </div>
          </div>

          <div className="space-y-4 p-6">
            {resolved && (
              <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                Photo attribution: {resolved.credit}
                {resolved.license ? ` · ${resolved.license}` : ''}
                {resolved.sourcePage && (
                  <>
                    {' · '}
                    <a
                      href={resolved.sourcePage}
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

            {spot.status !== 'active' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {spot.status === 'temporarily-closed'
                    ? 'Marked temporarily closed — verify reopening before traveling.'
                    : 'Access or hours may have changed since last review — double-check before going.'}
                </span>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={spot.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)]"
              >
                Google Maps &amp; Photos
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={wazeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
              >
                <Navigation className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Waze
              </a>
              <button
                type="button"
                onClick={toggleSave}
                aria-pressed={isSaved}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition cursor-pointer ${
                  isSaved
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                {isSaved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={toggleVisited}
                aria-pressed={isVisited}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition cursor-pointer ${
                  isVisited
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <Stamp className="h-3.5 w-3.5" />
                {isVisited ? 'Visited' : 'Mark visited'}
              </button>
              <button
                type="button"
                onClick={() => setPosterOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Poster
              </button>
            </div>
          </div>
        </header>

        {/* Quick Metadata */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
              <Wallet className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Budget
            </span>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {BUDGET_LABELS[spot.budgetTier]}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
              {spot.budgetNote}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Stay &amp; Window
            </span>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {spot.durationRange}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
              {spot.bestTime.map((t) => BEST_TIME_LABELS[t]).join(', ')}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
              <Bike className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Access
            </span>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {TRANSPO_LABELS[spot.transpoAccess[0]]}
            </p>
            {spot.roadNote && (
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                {spot.roadNote}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] uppercase">
              <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Best For
            </span>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {spot.groupFit.map((g) => GROUP_LABELS[g]).join(', ')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
              {WEATHER_FIT_LABELS[spot.weatherFit]}
            </p>
          </div>
        </section>

        {/* Details & Tips */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              Why Go &amp; Highlights
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-primary)]/90">
              {spot.highlights.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap gap-1.5">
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
            </div>
          </section>

          <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              Practical Notes &amp; Commute Tips
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-primary)]/90">
              {spot.practicalTips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-sun)]" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                {spot.coords.lat.toFixed(4)}°N, {spot.coords.lng.toFixed(4)}°E
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Verified {spot.lastVerified}
              </span>
            </div>

            <div className="mt-2">
              <a
                href={buildReportSpotUrl(spot)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--accent-primary)]"
              >
                <Flag className="h-3 w-3" />
                Report closed or outdated details
              </a>
            </div>
          </section>
        </div>

        {/* Nearby Essentials */}
        {spot.essentials && spot.essentials.length > 0 && (
          <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
                Nearby Essentials
              </h2>
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                OpenStreetMap pins ≤ 10 km
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {spot.essentials.slice(0, 6).map((pin) => (
                <a
                  key={`${pin.kind}-${pin.lat}-${pin.lng}`}
                  href={`https://www.google.com/maps/search/?api=1&query=${pin.lat.toFixed(5)},${pin.lng.toFixed(5)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-xs transition hover:border-[var(--accent-primary)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-frame)] text-[var(--accent-primary)]">
                      {renderEssentialIcon(pin.kind)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--ink-primary)]">
                        {pin.name}
                      </span>
                      <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                        {ESSENTIAL_LABELS[pin.kind]}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                    {pin.distanceKm.toFixed(1)} km
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Nearby Curated Spots */}
        <AdSlot
          slotId={ADSENSE_SLOTS.detail}
          format="horizontal"
          minHeightClass="min-h-[100px]"
        />

        <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              Nearby Curated Spots
            </h2>
            <Link
              to={`/zone/${spot.zone}`}
              className="font-mono text-[10px] font-medium text-[var(--accent-primary)] hover:underline"
            >
              More in {ZONE_LABELS[spot.zone]}
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {nearbySpots.map(({ spot: near, km }) => (
              <Link
                key={near.id}
                to={`/spot/${near.id}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 transition hover:border-[var(--accent-primary)]"
              >
                <p className="font-mono text-[10px] text-[var(--accent-primary)]">
                  {km.toFixed(1)} km away
                </p>
                <h3 className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                  {near.name}
                </h3>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                  {ZONE_LABELS[near.zone]} · {BUDGET_LABELS[near.budgetTier]}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </article>

      {posterOpen && (
        <Suspense fallback={null}>
          <LazySidequestPosterModal
            key={`spot-${spot.id}`}
            open={posterOpen}
            spot={spot}
            savedSpots={savedSpotsList}
            initialMode="spot"
            onClose={() => setPosterOpen(false)}
          />
        </Suspense>
      )}
    </SiteLayout>
  );
}
