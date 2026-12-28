import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Dices,
  Languages,
  LocateFixed,
  Plus,
  RotateCcw,
  Scale,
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
  buildHeroCategoryRows,
  matchSpots,
  type MatcherFilters,
} from '@/lib/matcher';
import {
  TIME_SLOT_LABELS,
  getCurrentTimeSlot,
  sortSpotsForRightNow,
} from '@/lib/sidequest/contextSort';
import {
  haversineKm,
  requestUserLocation,
  type GeoPoint,
} from '@/lib/sidequest/distance';
import {
  loadSavedSpotIds,
  saveSpotIds,
} from '@/lib/sidequest/laagListStorage';
import { rollSidequest } from '@/lib/sidequest/rollSidequest';
import {
  buildShareableUrl,
  parseFiltersFromUrl,
  parseSavedIdsFromUrl,
  replaceUrlState,
} from '@/lib/sidequest/urlSync';
import { fetchSpotWeather, type SpotWeather } from '@/lib/weather/openMeteo';
import { HeroSection } from '@/components/hero/HeroSection';
import { HighlightsSection } from '@/components/highlights/HighlightsSection';
import { PhotoCard } from '@/components/cards/PhotoCard';
import { FieldGuideCard } from '@/components/cards/FieldGuideCard';
import { SpotDetailDrawer } from '@/components/drawer/SpotDetailDrawer';
import { LaagListDrawer } from '@/components/drawer/LaagListDrawer';
import { QuickCompareDrawer } from '@/components/compare/QuickCompareDrawer';
import { PocketBisayaModal } from '@/components/common/PocketBisayaModal';
import { CreditsModal } from '@/components/common/CreditsModal';
import { buildSuggestSpotUrl } from './lib/sidequest/reportLinks';
import type { BudgetTier, EnrichedLaagSpot, SpotCategory } from '@/types/spot';

const CEBU_CENTER = { lat: 10.3157, lng: 123.8854 };
const VALID_SPOT_IDS = new Set(enrichedSpots.map((spot) => spot.id));
const BUDGET_KEYS = Object.keys(BUDGET_LABELS) as BudgetTier[];

type SortMode = 'default' | 'now' | 'near';

function getManilaDateIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function App() {
  const [filters, setFilters] = useState<MatcherFilters>(() => parseFiltersFromUrl());
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    const fromUrl = parseSavedIdsFromUrl(VALID_SPOT_IDS);
    return fromUrl !== null ? fromUrl : loadSavedSpotIds(VALID_SPOT_IDS);
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [bisayaOpen, setBisayaOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [laagListOpen, setLaagListOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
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

  useEffect(() => {
    saveSpotIds(savedIds);
  }, [savedIds]);

  useEffect(() => {
    replaceUrlState(filters, savedIds);
  }, [filters, savedIds]);

  const highlightSpots = useMemo(() => getEnrichedHighlightSpots(), []);
  const categoryRows = useMemo(() => buildHeroCategoryRows(enrichedSpots), []);
  const currentSlot = useMemo(() => getCurrentTimeSlot(), []);

  const nextHoliday = useMemo(() => {
    const today = getManilaDateIso();
    return holidays2027.find((h) => h.date >= today) ?? null;
  }, []);

  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!userLocation) return map;
    for (const spot of enrichedSpots) {
      map.set(
        spot.id,
        haversineKm(userLocation.lat, userLocation.lng, spot.coords.lat, spot.coords.lng)
      );
    }
    return map;
  }, [userLocation]);

  const matchedSpots = useMemo(() => {
    const base = matchSpots(enrichedSpots, filters);
    if (sortMode === 'now') {
      return sortSpotsForRightNow(base, cebuWeather?.rainChancePct);
    }
    if (sortMode === 'near' && userLocation) {
      return [...base].sort((a, b) => {
        const distA = distanceMap.get(a.id) ?? Infinity;
        const distB = distanceMap.get(b.id) ?? Infinity;
        return distA - distB;
      });
    }
    return base;
  }, [filters, sortMode, cebuWeather?.rainChancePct, userLocation, distanceMap]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);

  const savedSpots = useMemo(
    () =>
      savedIds
        .map((id) => getEnrichedSpotById(id))
        .filter((spot): spot is EnrichedLaagSpot => spot !== undefined),
    [savedIds]
  );

  const comparedSpots = useMemo(
    () =>
      compareIds
        .map((id) => getEnrichedSpotById(id))
        .filter((spot): spot is EnrichedLaagSpot => spot !== undefined),
    [compareIds]
  );

  const shareUrl = useMemo(
    () => buildShareableUrl(filters, savedIds),
    [filters, savedIds]
  );

  const hasActiveFilters =
    filters.zone !== 'all' ||
    filters.bestTime !== 'all' ||
    filters.vibe !== 'all' ||
    filters.transpo !== 'all' ||
    filters.category !== 'all' ||
    filters.budget !== 'all' ||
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

  const handleToggleSave = (spotId: string) => {
    setSavedIds((prev) =>
      prev.includes(spotId) ? prev.filter((id) => id !== spotId) : [...prev, spotId]
    );
  };

  const handleMoveSaved = (spotId: string, direction: 'up' | 'down') => {
    setSavedIds((prev) => {
      const idx = prev.indexOf(spotId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      if (moved) next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleToggleCompare = (spotId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(spotId)) {
        return prev.filter((id) => id !== spotId);
      }
      const next = prev.length >= 2 ? [...prev.slice(1), spotId] : [...prev, spotId];
      if (next.length === 2) setCompareOpen(true);
      return next;
    });
  };

  const handleToggleNearMe = async () => {
    if (sortMode === 'near') {
      setSortMode('default');
      return;
    }

    setLocationError(null);
    if (userLocation) {
      setSortMode('near');
      return;
    }

    setLocating(true);
    try {
      const coords = await requestUserLocation();
      setUserLocation(coords);
      setSortMode('near');
    } catch (err) {
      setLocationError(err instanceof Error ? err.message : 'Unable to access location.');
    } finally {
      setLocating(false);
    }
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

  const handleCompareTopTwo = () => {
    if (savedIds.length < 2) return;
    setCompareIds(savedIds.slice(0, 2));
    setLaagListOpen(false);
    setCompareOpen(true);
  };

  const suggestSpotUrl = buildSuggestSpotUrl();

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
                {cebuWeather
                  ? ` · Metro ${cebuWeather.temperatureC}°C, ${cebuWeather.rainChancePct}% rain`
                  : ''}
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
                onClick={() => setSortMode((prev) => (prev === 'now' ? 'default' : 'now'))}
                aria-pressed={sortMode === 'now'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                  sortMode === 'now'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Best right now ({TIME_SLOT_LABELS[currentSlot]})
              </button>

              <button
                type="button"
                onClick={handleToggleNearMe}
                disabled={locating}
                aria-pressed={sortMode === 'near'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                  sortMode === 'near'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {locating ? 'Locating...' : 'Near me'}
              </button>

              <button
                type="button"
                onClick={handleRollSidequest}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <Dices className="h-3.5 w-3.5" />
                Roll a sidequest
              </button>

              <button
                type="button"
                onClick={() => setLaagListOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Laag List ({savedIds.length})
              </button>

              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Compare ({compareIds.length}/2)
              </button>

              <button
                type="button"
                onClick={() => setBisayaOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5" />
                Pocket Bisaya
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Budget quick-filter strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by budget">
              <button
                type="button"
                onClick={() => handleFilterChange({ budget: 'all' })}
                aria-pressed={filters.budget === 'all'}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition cursor-pointer ${
                  filters.budget === 'all'
                    ? 'bg-[var(--ink-primary)] text-white'
                    : 'bg-white text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                All budgets
              </button>
              {BUDGET_KEYS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() =>
                    handleFilterChange({ budget: filters.budget === tier ? 'all' : tier })
                  }
                  aria-pressed={filters.budget === tier}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] transition cursor-pointer ${
                    filters.budget === tier
                      ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent-primary)]'
                      : 'bg-white text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {BUDGET_LABELS[tier]}
                </button>
              ))}
            </div>

            {locationError && (
              <p className="text-xs text-[var(--accent-sun)]">{locationError}</p>
            )}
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
                const distanceKm = distanceMap.get(spot.id);
                const commonProps = {
                  spot,
                  distanceKm,
                  isSaved: savedSet.has(spot.id),
                  isCompared: compareSet.has(spot.id),
                  onOpen: setSelectedSpot,
                  onToggleSave: handleToggleSave,
                  onToggleCompare: handleToggleCompare,
                };

                return resolved ? (
                  <PhotoCard key={spot.id} {...commonProps} image={resolved} />
                ) : (
                  <FieldGuideCard key={spot.id} {...commonProps} />
                );
              })}
            </div>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-2 font-mono text-[11px] text-[var(--ink-muted)]">
          <span>Cebu Sidequest · Field Guide</span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={suggestSpotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)]"
            >
              <Plus className="h-3 w-3" />
              Suggest a spot
            </a>
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="underline hover:text-[var(--accent-primary)] cursor-pointer"
            >
              Credits & Data Sources
            </button>
          </div>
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
                    setLaagListOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Bookmark className="h-4 w-4 text-[var(--accent-primary)]" />
                  Laag List ({savedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setCompareOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Scale className="h-4 w-4 text-[var(--accent-primary)]" />
                  Quick Compare ({compareIds.length}/2)
                </button>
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
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setCreditsOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  Credits & Data Sources
                </button>
                <a
                  href={suggestSpotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)]"
                >
                  <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
                  Suggest a spot
                </a>
              </nav>
            </div>
            <p className="font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
              Next: MapLibre GL + OpenFreeMap map, Photon origin search, and /api/route proxy.
            </p>
          </div>
        </div>
      )}

      <SpotDetailDrawer
        spot={selectedSpot}
        isSaved={selectedSpot ? savedSet.has(selectedSpot.id) : false}
        isCompared={selectedSpot ? compareSet.has(selectedSpot.id) : false}
        onToggleSave={handleToggleSave}
        onToggleCompare={handleToggleCompare}
        onClose={() => setSelectedSpot(null)}
      />

      <LaagListDrawer
        open={laagListOpen}
        spots={savedSpots}
        shareUrl={shareUrl}
        onClose={() => setLaagListOpen(false)}
        onOpenSpot={setSelectedSpot}
        onMoveSpot={handleMoveSaved}
        onRemoveSpot={handleToggleSave}
        onClearAll={() => setSavedIds([])}
        onCompareTopTwo={handleCompareTopTwo}
      />

      <QuickCompareDrawer
        open={compareOpen}
        spots={comparedSpots}
        userLocation={userLocation}
        onClose={() => setCompareOpen(false)}
        onOpenSpot={setSelectedSpot}
        onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
        onClear={() => setCompareIds([])}
      />

      <PocketBisayaModal
        open={bisayaOpen}
        onClose={() => setBisayaOpen(false)}
      />

      <CreditsModal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
      />
    </div>
  );
}