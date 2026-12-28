import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Compass,
  Dices,
  Languages,
  Mountain,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  enrichedSpots,
  getEnrichedHighlightSpots,
  getEnrichedSpotById,
  holidays2027,
  resolveSpotImage,
} from '@/data/enrichedSpots';
import { heroSlides } from './data/spots/heroSlides';
import {
  BUDGET_LABELS,
  DEFAULT_FILTERS,
  TRANSPO_LABELS,
  ZONE_LABELS,
  buildHeroCategoryRows,
  matchSpots,
  type MatcherFilters,
} from '@/lib/matcher';
import {
  TIME_SLOT_LABELS,
  getCurrentTimeSlot,
  sortSpotsForRightNow,
} from '@/lib/sidequest/contextSort';
import { rollSidequest } from '@/lib/sidequest/rollSidequest';
import { fetchSpotWeather, type SpotWeather } from '@/lib/weather/openMeteo';
import { HeroSection } from '@/components/hero/HeroSection';
import { HighlightsSection } from '@/components/highlights/HighlightsSection';
import { SpotDetailDrawer } from '@/components/drawer/SpotDetailDrawer';
import { PocketBisayaModal } from '@/components/common/PocketBisayaModal';
import type { EnrichedLaagSpot, SpotCategory } from '@/types/spot';

const CEBU_CENTER = { lat: 10.3157, lng: 123.8854 };

function getManilaDateIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function App() {
  const [filters, setFilters] = useState<MatcherFilters>(DEFAULT_FILTERS);
  const [sortByNow, setSortByNow] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bisayaOpen, setBisayaOpen] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<EnrichedLaagSpot | null>(null);
  const [cebuWeather, setCebuWeather] = useState<SpotWeather | null>(null);

  useEffect(() => {
    let active = true;
    fetchSpotWeather(CEBU_CENTER.lat, CEBU_CENTER.lng, false).then((data) => {
      if (active) setCebuWeather(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const highlightSpots = useMemo(() => getEnrichedHighlightSpots(), []);
  const categoryRows = useMemo(() => buildHeroCategoryRows(enrichedSpots), []);

  const currentSlot = useMemo(() => getCurrentTimeSlot(), []);

  const nextHoliday = useMemo(() => {
    const today = getManilaDateIso();
    return holidays2027.find((h) => h.date >= today) ?? null;
  }, []);

  const matchedSpots = useMemo(() => {
    const base = matchSpots(enrichedSpots, filters);
    return sortByNow
      ? sortSpotsForRightNow(base, cebuWeather?.rainChancePct)
      : base;
  }, [filters, sortByNow, cebuWeather?.rainChancePct]);

  const hasActiveFilters =
    filters.zone !== 'all' ||
    filters.bestTime !== 'all' ||
    filters.vibe !== 'all' ||
    filters.transpo !== 'all' ||
    filters.category !== 'all' ||
    filters.query.trim().length > 0;

  const scrollToDirectory = () => {
    document
      .getElementById('directory')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFilterChange = (patch: Partial<MatcherFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectCategory = (category: SpotCategory) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? 'all' : category,
    }));
    scrollToDirectory();
  };

  const handleOpenSpotById = (spotId: string) => {
    const found = getEnrichedSpotById(spotId);
    if (found) setSelectedSpot(found);
  };

  const handleRollSidequest = () => {
    const pool = matchedSpots.length > 0 ? matchedSpots : enrichedSpots;
    const pick = rollSidequest({
      spots: pool,
      excludeId: selectedSpot?.id,
      rainChancePct: cebuWeather?.rainChancePct,
    });
    if (pick) setSelectedSpot(pick);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-frame)] p-3 sm:p-5 lg:p-6">
      <main className="mx-auto max-w-[1400px] space-y-5 sm:space-y-6">
        <HeroSection
          slides={heroSlides}
          categoryRows={categoryRows}
          filters={filters}
          onFilterChange={handleFilterChange}
          onApply={scrollToDirectory}
          onSelectCategory={handleSelectCategory}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSpot={handleOpenSpotById}
        />

        <HighlightsSection
          spots={highlightSpots}
          searchQuery={filters.query}
          onSearchQueryChange={(query) => handleFilterChange({ query })}
          onSearchSubmit={scrollToDirectory}
          onSelectSpot={setSelectedSpot}
        />

        {/* Directory Section */}
        <section
          id="directory"
          aria-label="Cebu directory"
          className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                Directory · Option A Local Matcher
                {cebuWeather ? ` · Metro ${cebuWeather.temperatureC}°C, ${cebuWeather.rainChancePct}% rain` : ''}
              </p>
              <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
                {matchedSpots.length} spot{matchedSpots.length === 1 ? '' : 's'} matched
              </h2>
              {nextHoliday && (
                <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-primary)]">
                  <Calendar className="h-3.5 w-3.5" />
                  Next PH holiday: {nextHoliday.name} ({nextHoliday.date})
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSortByNow((prev) => !prev)}
                aria-pressed={sortByNow}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  sortByNow
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Best right now ({TIME_SLOT_LABELS[currentSlot]})
              </button>

              <button
                type="button"
                onClick={handleRollSidequest}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <Dices className="h-3.5 w-3.5" />
                Roll a sidequest
              </button>

              <button
                type="button"
                onClick={() => setBisayaOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5" />
                Pocket Bisaya
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {matchedSpots.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
              No Cebu spots matched that filter combo yet. Try resetting a filter
              or searching a broader keyword like <em>beach</em>, <em>sunset</em>,
              or <em>Busay</em>.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matchedSpots.map((spot) => {
                const resolved = resolveSpotImage(spot);
                return (
                  <article
                    key={spot.id}
                    onClick={() => setSelectedSpot(spot)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSpot(spot);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open details for ${spot.name}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white transition hover:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 cursor-pointer"
                  >
                    {resolved ? (
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-frame)]">
                        <img
                          src={resolved.src}
                          alt={spot.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[16/10] w-full items-end justify-between bg-gradient-to-br from-[#e7efec] to-[#d6e4df] p-4">
                        <Compass className="h-6 w-6 text-[var(--accent-primary)]" />
                        <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                          {spot.coords.lat.toFixed(3)}°N · {spot.coords.lng.toFixed(3)}°E
                        </span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                          {ZONE_LABELS[spot.zone]} · {spot.municipality}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-[var(--ink-primary)]">
                          {spot.name}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                          {spot.highlights[0]}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)]/70 pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        <span>{BUDGET_LABELS[spot.budgetTier]}</span>
                        <span>·</span>
                        <span>{TRANSPO_LABELS[spot.transpoAccess[0]]}</span>
                        {spot.elevationM !== undefined && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Mountain className="h-3 w-3" />
                              {spot.elevationM} m
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-2 font-mono text-[11px] text-[var(--ink-muted)]">
          <span>Cebu Sidequest · Field Guide</span>
          <span>
            Data: Wikimedia Commons · Open-Meteo (CC BY 4.0) · OpenStreetMap (ODbL) · Nager.Date
          </span>
        </footer>
      </main>

      {/* Slide-over navigation menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-xs flex-col justify-between bg-[var(--bg-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.14em] text-[var(--ink-primary)] uppercase">
                  Cebu Sidequest
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              <nav className="mt-8 space-y-1.5 text-sm font-medium text-[var(--ink-primary)]">
                <a
                  href="#highlights"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  Featured Highlights
                </a>
                <a
                  href="#directory"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  All 50 Cebu Spots
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleRollSidequest();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Dices className="h-4 w-4 text-[var(--accent-primary)]" />
                  Roll a sidequest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setBisayaOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Languages className="h-4 w-4 text-[var(--accent-primary)]" />
                  Pocket Bisaya & Terms
                </button>
              </nav>
            </div>
            <p className="font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
              Phase 2 next: MapLibre + OpenFreeMap map, Photon origin search, /api/route
              proxy, saved Laag List, and Quick Compare.
            </p>
          </div>
        </div>
      )}

      <SpotDetailDrawer
        spot={selectedSpot}
        onClose={() => setSelectedSpot(null)}
      />

      <PocketBisayaModal
        open={bisayaOpen}
        onClose={() => setBisayaOpen(false)}
      />
    </div>
  );
}