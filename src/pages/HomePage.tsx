import { Fragment, Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  BookOpen,
  Bookmark,
  Calendar,
  Dices,
  Languages,
  LocateFixed,
  MapPin,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  X,
} from 'lucide-react';
import {
  enrichedSpots,
  getEnrichedHighlightSpots,
  getEnrichedSpotById,
  holidays2027,
  resolveSpotImage,
} from '@/data/enrichedSpots';
import { heroSlides } from '@/data/spots/heroSlides';
import { allGuides } from '@/data/guides';
import { ALL_ZONE_SLUGS, ZONE_PAGE_META } from '@/data/zones/zoneMeta';
import {
  BUDGET_LABELS,
  DEFAULT_FILTERS,
  buildHeroCategoryRows,
  matchSpots,
  type MatcherFilters,
} from '@/lib/matcher';
import type { OriginSelection } from '@/lib/routing/originPresets';
import {
  fetchRouteEstimate,
  type RouteEstimate,
} from '@/lib/routing/routeClient';
import type { PlanRouteResult } from '@/lib/routing/planRoute';
import {
  TIME_SLOT_LABELS,
  getCurrentTimeSlot,
  sortSpotsForRightNow,
} from '@/lib/sidequest/contextSort';
import { haversineKm, requestUserLocation } from '@/lib/sidequest/distance';
import {
  loadSavedSpotIds,
  saveSpotIds,
} from '@/lib/sidequest/laagListStorage';
import {
  EMPTY_PASSPORT,
  clearPassportStorage,
  loadPassport,
  savePassport,
  toggleVisitedStamp,
  type PassportState,
} from '@/lib/sidequest/passportStorage';
import { rollSidequest } from '@/lib/sidequest/rollSidequest';
import {
  buildShareableUrl,
  parseFiltersFromUrl,
  parseSavedIdsFromUrl,
  replaceUrlState,
} from '@/lib/sidequest/urlSync';
import { buildSuggestSpotUrl } from '@/lib/sidequest/reportLinks';
import { applyDocumentMeta } from '@/lib/seo/meta';
import { ADSENSE_SLOTS, SITE_DESCRIPTION, SITE_NAME } from '@/config/site';
import { fetchSpotWeather, type SpotWeather } from '@/lib/weather/openMeteo';
import { SiteFooter, SiteHeader } from '@/components/layout/SiteLayout';
import { AdSlot } from '@/components/common/AdSlot';
import { HeroSection } from '@/components/hero/HeroSection';
import { HighlightsSection } from '@/components/highlights/HighlightsSection';
import { PhotoCard } from '@/components/cards/PhotoCard';
import { FieldGuideCard } from '@/components/cards/FieldGuideCard';
import { SuroyFab } from '@/components/ai/SuroyFab';
import type { BudgetTier, EnrichedLaagSpot, SpotCategory } from '@/types/spot';

// Client-only lazy load so Node SSR prerendering never evaluates maplibre-gl or worker imports
const LazyCebuMapSection = lazy(() =>
  import('@/components/map/CebuMapSection').then((m) => ({
    default: m.CebuMapSection,
  }))
);

// Lazy-load interactive drawers & modals (keeps modern-screenshot and heavy UI out of main bundle)
const LazySpotDetailDrawer = lazy(() =>
  import('@/components/drawer/SpotDetailDrawer').then((m) => ({
    default: m.SpotDetailDrawer,
  }))
);
const LazyLaagListDrawer = lazy(() =>
  import('@/components/drawer/LaagListDrawer').then((m) => ({
    default: m.LaagListDrawer,
  }))
);
const LazyQuickCompareDrawer = lazy(() =>
  import('@/components/compare/QuickCompareDrawer').then((m) => ({
    default: m.QuickCompareDrawer,
  }))
);
const LazyPocketBisayaModal = lazy(() =>
  import('@/components/common/PocketBisayaModal').then((m) => ({
    default: m.PocketBisayaModal,
  }))
);
const LazyCreditsModal = lazy(() =>
  import('@/components/common/CreditsModal').then((m) => ({
    default: m.CreditsModal,
  }))
);
const LazyAiAssistantDrawer = lazy(() =>
  import('@/components/ai/AiAssistantDrawer').then((m) => ({
    default: m.AiAssistantDrawer,
  }))
);
const LazySidequestPosterModal = lazy(() =>
  import('@/components/poster/SidequestPosterModal').then((m) => ({
    default: m.SidequestPosterModal,
  }))
);
const LazySidequestPassportDrawer = lazy(() =>
  import('@/components/passport/SidequestPassportDrawer').then((m) => ({
    default: m.SidequestPassportDrawer,
  }))
);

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

function MapSkeleton({ count }: { count: number }) {
  return (
    <section
      id="map-view"
      aria-label="Interactive Cebu map loading"
      className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-8"
    >
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <MapPin className="h-3.5 w-3.5" />
          Interactive Map · OpenFreeMap
        </p>
        <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
          {count} matched pin{count === 1 ? '' : 's'} across Cebu
        </h2>
      </div>
      <div className="mt-4 flex h-[430px] w-full animate-pulse items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#dde6e3] text-xs font-mono text-[var(--ink-muted)] sm:h-[500px]">
        Loading interactive Cebu map...
      </div>
    </section>
  );
}

export function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [filters, setFilters] = useState<MatcherFilters>(DEFAULT_FILTERS);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [passport, setPassport] = useState<PassportState>(EMPTY_PASSPORT);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [origin, setOrigin] = useState<OriginSelection | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [bisayaOpen, setBisayaOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [laagListOpen, setLaagListOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [posterState, setPosterState] = useState<{
    open: boolean;
    spot: EnrichedLaagSpot | null;
    mode: 'spot' | 'itinerary';
  }>({ open: false, spot: null, mode: 'spot' });
  const [mapActiveSpot, setMapActiveSpot] = useState<EnrichedLaagSpot | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<EnrichedLaagSpot | null>(null);
  const [activePlanRoute, setActivePlanRoute] = useState<PlanRouteResult | null>(null);
  const [cebuWeather, setCebuWeather] = useState<SpotWeather | null>(null);

  const [routeState, setRouteState] = useState<{
    key: string;
    data: RouteEstimate | null;
  }>({ key: '', data: null });

  // Defer localStorage & URL param hydration until after mount for clean SSR hydration
  useEffect(() => {
    applyDocumentMeta({
      title: `${SITE_NAME} — Curated Cebu Guide & Trip Matcher`,
      description: SITE_DESCRIPTION,
      path: '/',
    });

    queueMicrotask(() => {
      setFilters(parseFiltersFromUrl());
      const fromUrl = parseSavedIdsFromUrl(VALID_SPOT_IDS);
      setSavedIds(fromUrl !== null ? fromUrl : loadSavedSpotIds(VALID_SPOT_IDS));
      setPassport(loadPassport(VALID_SPOT_IDS));
      setHydrated(true);
    });
  }, []);

  const routeTargetSpot = selectedSpot ?? mapActiveSpot;
  const routeKey =
    origin && routeTargetSpot
      ? `${origin.point.lat.toFixed(3)},${origin.point.lng.toFixed(3)}->${routeTargetSpot.id}`
      : '';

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
    if (!origin || !routeTargetSpot || !routeKey) return;

    const controller = new AbortController();
    let active = true;

    fetchRouteEstimate(origin.point, routeTargetSpot, controller.signal).then(
      (estimate) => {
        if (!active) return;
        setRouteState({ key: routeKey, data: estimate });
      }
    );

    return () => {
      active = false;
      controller.abort();
    };
  }, [origin, routeTargetSpot, routeKey]);

  useEffect(() => {
    if (!hydrated) return;
    saveSpotIds(savedIds);
  }, [savedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    savePassport(passport);
  }, [passport, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    replaceUrlState(filters, savedIds);
  }, [filters, savedIds, hydrated]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const highlightSpots = useMemo(() => getEnrichedHighlightSpots(), []);
  const categoryRows = useMemo(() => buildHeroCategoryRows(enrichedSpots), []);
  const currentSlot = useMemo(
    () => (hydrated ? getCurrentTimeSlot() : 'afternoon'),
    [hydrated]
  );

  // Gate Date-dependent holiday lookup behind hydrated to prevent SSR/client date mismatches
  const nextHoliday = useMemo(() => {
    if (!hydrated) return null;
    const today = getManilaDateIso();
    return holidays2027.find((h) => h.date >= today) ?? null;
  }, [hydrated]);

  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!origin) return map;
    for (const spot of enrichedSpots) {
      map.set(
        spot.id,
        haversineKm(origin.point.lat, origin.point.lng, spot.coords.lat, spot.coords.lng)
      );
    }
    return map;
  }, [origin]);

  const matchedSpots = useMemo(() => {
    const base = matchSpots(enrichedSpots, filters);
    if (sortMode === 'now') {
      return sortSpotsForRightNow(base, cebuWeather?.rainChancePct);
    }
    if (sortMode === 'near' && origin) {
      return [...base].sort((a, b) => {
        const distA = distanceMap.get(a.id) ?? Infinity;
        const distB = distanceMap.get(b.id) ?? Infinity;
        return distA - distB;
      });
    }
    return base;
  }, [filters, sortMode, cebuWeather?.rainChancePct, origin, distanceMap]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const visitedSet = useMemo(
    () => new Set(passport.visited.map((entry) => entry.spotId)),
    [passport.visited]
  );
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
    () => (hydrated ? buildShareableUrl(filters, savedIds) : '/'),
    [hydrated, filters, savedIds]
  );

  const routeEstimate = routeKey && routeState.key === routeKey ? routeState.data : null;
  const routeLoading = Boolean(routeKey) && routeState.key !== routeKey;

  const hasActiveFilters =
    filters.zone !== 'all' ||
    filters.bestTime !== 'all' ||
    filters.vibe !== 'all' ||
    filters.transpo !== 'all' ||
    filters.category !== 'all' ||
    filters.budget !== 'all' ||
    filters.query.trim().length > 0;

  const activeFilterCount =
    (filters.zone !== 'all' ? 1 : 0) +
    (filters.bestTime !== 'all' ? 1 : 0) +
    (filters.vibe !== 'all' ? 1 : 0) +
    (filters.transpo !== 'all' ? 1 : 0) +
    (filters.category !== 'all' ? 1 : 0) +
    (filters.budget !== 'all' ? 1 : 0) +
    (filters.query.trim().length > 0 ? 1 : 0) +
    (sortMode !== 'default' ? 1 : 0);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFilterChange = (patch: Partial<MatcherFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectCategory = (category: SpotCategory) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? 'all' : category,
    }));
    scrollToSection('directory');
  };

  const handleOpenSpot = (spot: EnrichedLaagSpot) => {
    setMapActiveSpot(spot);
    setSelectedSpot(spot);
  };

  const handleOpenSpotById = (spotId: string) => {
    const found = getEnrichedSpotById(spotId);
    if (found) handleOpenSpot(found);
  };

  const handleToggleSave = (spotId: string) => {
    setSavedIds((prev) =>
      prev.includes(spotId) ? prev.filter((id) => id !== spotId) : [...prev, spotId]
    );
  };

  const handleToggleVisited = (spotId: string) => {
    setPassport((prev) => toggleVisitedStamp(prev, spotId));
  };

  const handleResetPassport = () => {
    clearPassportStorage();
    setPassport(EMPTY_PASSPORT);
  };

  const handleOpenSpotPoster = (spot: EnrichedLaagSpot) => {
    setPosterState({ open: true, spot, mode: 'spot' });
  };

  const handleOpenItineraryPoster = () => {
    setLaagListOpen(false);
    setPosterState({ open: true, spot: null, mode: 'itinerary' });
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

  const handleUseGps = async () => {
    setLocationError(null);
    setLocating(true);
    try {
      const coords = await requestUserLocation();
      setOrigin({
        label: 'Your location',
        point: coords,
        kind: 'gps',
      });
      setSortMode('near');
    } catch (err) {
      setLocationError(err instanceof Error ? err.message : 'Unable to access location.');
    } finally {
      setLocating(false);
    }
  };

  const handleToggleNearMe = async () => {
    if (sortMode === 'near') {
      setSortMode('default');
      return;
    }
    if (origin) {
      setSortMode('near');
      return;
    }
    await handleUseGps();
  };

  const handleSelectOrigin = (selection: OriginSelection) => {
    setLocationError(null);
    setOrigin(selection);
  };

  const handleClearOrigin = () => {
    setOrigin(null);
    setLocationError(null);
    if (sortMode === 'near') setSortMode('default');
  };

  const handleRollSidequest = () => {
    const pool = matchedSpots.length > 0 ? matchedSpots : enrichedSpots;
    const pick = rollSidequest({
      spots: pool,
      excludeId: selectedSpot?.id,
      rainChancePct: cebuWeather?.rainChancePct,
    });
    if (pick) handleOpenSpot(pick);
  };

  const handleCompareTopTwo = () => {
    if (savedIds.length < 2) return;
    setCompareIds(savedIds.slice(0, 2));
    setLaagListOpen(false);
    setCompareOpen(true);
  };

  const handleShowPlanRoute = (route: PlanRouteResult) => {
    setActivePlanRoute(route);
    setMapActiveSpot(null);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setAiOpen(false);
    }
    scrollToSection('map-view');
  };

  const suggestSpotUrl = buildSuggestSpotUrl();

  return (
    <div className="min-h-screen bg-[var(--bg-frame)]">
      <SiteHeader />

      <main className="mx-auto max-w-[1400px] space-y-5 p-3 sm:space-y-6 sm:p-5 lg:p-6">
        <HeroSection
          slides={heroSlides}
          categoryRows={categoryRows}
          filters={filters}
          onFilterChange={handleFilterChange}
          onApply={() => scrollToSection('directory')}
          onSelectCategory={handleSelectCategory}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSpot={handleOpenSpotById}
        />

        <HighlightsSection
          spots={highlightSpots}
          searchQuery={filters.query}
          onSearchQueryChange={(query) => handleFilterChange({ query })}
          onSearchSubmit={() => scrollToSection('directory')}
          onSelectSpot={handleOpenSpot}
        />

        <AdSlot
          slotId={ADSENSE_SLOTS.homeMid}
          format="horizontal"
          minHeightClass="min-h-[100px]"
        />

        {hydrated ? (
          <Suspense fallback={<MapSkeleton count={matchedSpots.length} />}>
            <LazyCebuMapSection
              spots={matchedSpots}
              savedSet={savedSet}
              origin={origin}
              activeSpot={mapActiveSpot}
              routeEstimate={routeEstimate}
              routeLoading={routeLoading}
              planRoute={activePlanRoute}
              onClearPlanRoute={() => setActivePlanRoute(null)}
              locating={locating}
              locationError={locationError}
              onSelectMapSpot={setMapActiveSpot}
              onOpenDetails={handleOpenSpot}
              onToggleSave={handleToggleSave}
              onSelectOrigin={handleSelectOrigin}
              onClearOrigin={handleClearOrigin}
              onUseGps={handleUseGps}
            />
          </Suspense>
        ) : (
          <MapSkeleton count={matchedSpots.length} />
        )}

        {/* Directory Section */}
        <section
          id="directory"
          aria-label="Cebu directory"
          className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-8 lg:p-10"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Cebu Directory · {enrichedSpots.length} curated spots
                {cebuWeather
                  ? ` · ${cebuWeather.temperatureC}°C, ${cebuWeather.rainChancePct}% rain`
                  : ''}
              </p>
              <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
                {matchedSpots.length} spot{matchedSpots.length === 1 ? '' : 's'} to explore
              </h2>
              {nextHoliday && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-primary)]">
                  <Calendar className="h-3.5 w-3.5" />
                  Next PH holiday: {nextHoliday.name} ({nextHoliday.date})
                </p>
              )}
            </div>

            {/* Primary actions: calm, focused, easy to scan */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Plan with Migo (AI)
              </button>

              <button
                type="button"
                onClick={() => setLaagListOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Saved ({savedIds.length})
              </button>

              <button
                type="button"
                onClick={() => setFiltersExpanded((prev) => !prev)}
                aria-expanded={filtersExpanded}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  filtersExpanded || activeFilterCount > 0
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters &amp; Tools
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 font-mono text-[10px] font-semibold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {(hasActiveFilters || sortMode !== 'default') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    setSortMode('default');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Zone links: single horizontal swipeable rail on mobile, wrapped on desktop */}
          <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 snap-x md:flex-wrap md:overflow-visible">
            {ALL_ZONE_SLUGS.map((zSlug) => (
              <Link
                key={zSlug}
                to={`/zone/${zSlug}`}
                className="shrink-0 snap-start rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 font-mono text-[11px] text-[var(--ink-muted)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {ZONE_PAGE_META[zSlug].title}
              </Link>
            ))}
          </div>

          {/* Progressive disclosure: secondary filters, sort modes & trip tools */}
          {filtersExpanded && (
            <div className="mt-4 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 sm:p-5">
              <div>
                <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                  Budget
                </p>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by budget">
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ budget: 'all' })}
                    aria-pressed={filters.budget === 'all'}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 font-mono text-[11px] transition cursor-pointer ${
                      filters.budget === 'all'
                        ? 'bg-[var(--ink-primary)] text-white'
                        : 'bg-[var(--bg-frame)] text-[var(--ink-primary)] hover:bg-[var(--border-subtle)]'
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
                      className={`min-h-[38px] rounded-full px-3.5 py-1.5 font-mono text-[11px] transition cursor-pointer ${
                        filters.budget === tier
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-frame)] text-[var(--ink-primary)] hover:bg-[var(--border-subtle)]'
                      }`}
                    >
                      {BUDGET_LABELS[tier]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)]/70 pt-4">
                <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                  Sort &amp; Trip Tools
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSortMode((prev) => (prev === 'now' ? 'default' : 'now'))}
                    aria-pressed={sortMode === 'now'}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      sortMode === 'now'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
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
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      sortMode === 'near'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    {locating
                      ? 'Finding location...'
                      : origin
                        ? `Nearest to ${origin.label}`
                        : 'Sort by nearest'}
                  </button>

                  <button
                    type="button"
                    onClick={handleRollSidequest}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Dices className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Surprise me
                  </button>

                  <button
                    type="button"
                    onClick={() => setPassportOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Stamp className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Visited Stamps ({visitedSet.size}/{enrichedSpots.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Scale className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Compare spots ({compareIds.length}/2)
                  </button>

                  <button
                    type="button"
                    onClick={() => setBisayaOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Local Phrases
                  </button>
                </div>
              </div>

              {locationError && (
                <p className="text-xs text-[var(--accent-sun)]">{locationError}</p>
              )}
            </div>
          )}

          {matchedSpots.length === 0 ? (
            <div className="my-8 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No Cebu spots match those filters yet.
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                Try clearing a filter or searching a broader term like beach, sunset, or Busay.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setSortMode('default');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matchedSpots.map((spot, idx) => {
                const resolved = resolveSpotImage(spot);
                const distanceKm = distanceMap.get(spot.id);
                const commonProps = {
                  spot,
                  distanceKm,
                  isSaved: savedSet.has(spot.id),
                  isCompared: compareSet.has(spot.id),
                  onOpen: handleOpenSpot,
                  onToggleSave: handleToggleSave,
                  onToggleCompare: handleToggleCompare,
                };

                return (
                  <Fragment key={spot.id}>
                    {resolved ? (
                      <PhotoCard {...commonProps} image={resolved} />
                    ) : (
                      <FieldGuideCard {...commonProps} />
                    )}
                    {idx === 11 && matchedSpots.length >= 12 && (
                      <AdSlot
                        slotId={ADSENSE_SLOTS.directory}
                        format="auto"
                        minHeightClass="min-h-[120px]"
                        className="col-span-full"
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
          )}
        </section>

        {/* Featured Editorial Guides strip */}
        <section
          aria-label="Travel guides preview"
          className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                Editorial Field Guides
              </p>
              <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
                Plan smarter Cebu routes
              </h2>
            </div>
            <Link
              to="/guides"
              className="rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 font-mono text-[11px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
            >
              View all {allGuides.length} guides
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {allGuides.slice(0, 3).map((guide) => (
              <Link
                key={guide.slug}
                to={`/guides/${guide.slug}`}
                className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 transition hover:border-[var(--accent-primary)]"
              >
                <p className="font-mono text-[10px] text-[var(--accent-primary)] uppercase">
                  {guide.category} · {guide.readTimeMin} min read
                </p>
                <h3 className="mt-1.5 font-serif text-2xl leading-snug text-[var(--ink-primary)]">
                  {guide.shortTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {guide.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <SiteFooter onOpenCredits={() => setCreditsOpen(true)} />
      </main>

      {/* Slide-over navigation menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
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
                  href="#map-view"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  <MapPin className="h-4 w-4 text-[var(--accent-primary)]" />
                  Interactive Map
                </a>
                <a
                  href="#directory"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  All 50 Cebu Spots
                </a>
                <Link
                  to="/guides"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                  Travel Guides
                </Link>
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
                    setAiOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
                  AI Assistant (Migo)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setPassportOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <Stamp className="h-4 w-4 text-[var(--accent-primary)]" />
                  Sidequest Passport ({visitedSet.size}/{enrichedSpots.length})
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
                  Pocket Bisaya &amp; Terms
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setCreditsOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  Credits &amp; Data Sources
                </button>
                <a
                  href={suggestSpotUrl}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--bg-frame)]"
                >
                  <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
                  Suggest a spot
                </a>
              </nav>
            </div>
            <p className="font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
              Curated Cebu field guide · Local-first tools &amp; live weather signals.
            </p>
          </div>
        </div>
      )}

      {selectedSpot && (
        <Suspense fallback={null}>
          <LazySpotDetailDrawer
            spot={selectedSpot}
            origin={origin}
            routeEstimate={routeEstimate}
            routeLoading={routeLoading}
            isSaved={savedSet.has(selectedSpot.id)}
            isCompared={compareSet.has(selectedSpot.id)}
            isVisited={visitedSet.has(selectedSpot.id)}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onToggleVisited={handleToggleVisited}
            onOpenPoster={handleOpenSpotPoster}
            onJumpToMap={() => scrollToSection('map-view')}
            onClose={() => setSelectedSpot(null)}
          />
        </Suspense>
      )}

      {laagListOpen && (
        <Suspense fallback={null}>
          <LazyLaagListDrawer
            open={laagListOpen}
            spots={savedSpots}
            shareUrl={shareUrl}
            onClose={() => setLaagListOpen(false)}
            onOpenSpot={handleOpenSpot}
            onMoveSpot={handleMoveSaved}
            onRemoveSpot={handleToggleSave}
            onClearAll={() => setSavedIds([])}
            onCompareTopTwo={handleCompareTopTwo}
            onOpenPoster={handleOpenItineraryPoster}
          />
        </Suspense>
      )}

      {compareOpen && (
        <Suspense fallback={null}>
          <LazyQuickCompareDrawer
            open={compareOpen}
            spots={comparedSpots}
            userLocation={origin?.point ?? null}
            onClose={() => setCompareOpen(false)}
            onOpenSpot={handleOpenSpot}
            onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
            onClear={() => setCompareIds([])}
          />
        </Suspense>
      )}

      {bisayaOpen && (
        <Suspense fallback={null}>
          <LazyPocketBisayaModal
            open={bisayaOpen}
            onClose={() => setBisayaOpen(false)}
          />
        </Suspense>
      )}

      {creditsOpen && (
        <Suspense fallback={null}>
          <LazyCreditsModal
            open={creditsOpen}
            onClose={() => setCreditsOpen(false)}
          />
        </Suspense>
      )}

      {aiOpen && (
        <Suspense fallback={null}>
          <LazyAiAssistantDrawer
            open={aiOpen}
            savedIds={savedIds}
            savedSet={savedSet}
            rainChancePct={cebuWeather?.rainChancePct}
            temperatureC={cebuWeather?.temperatureC}
            weatherCondition={cebuWeather?.conditionLabel}
            originLabel={origin?.label}
            originCoords={origin?.point}
            onShowPlanRoute={handleShowPlanRoute}
            onClose={() => setAiOpen(false)}
            onOpenSpot={handleOpenSpot}
            onToggleSave={handleToggleSave}
          />
        </Suspense>
      )}

      {posterState.open && (
        <Suspense fallback={null}>
          <LazySidequestPosterModal
            key={`${posterState.mode}-${posterState.spot?.id ?? 'itinerary'}`}
            open={posterState.open}
            spot={posterState.spot}
            savedSpots={savedSpots}
            initialMode={posterState.mode}
            onClose={() =>
              setPosterState((prev) => ({ ...prev, open: false }))
            }
          />
        </Suspense>
      )}

      {passportOpen && (
        <Suspense fallback={null}>
          <LazySidequestPassportDrawer
            open={passportOpen}
            spots={enrichedSpots}
            validSpotIds={VALID_SPOT_IDS}
            passport={passport}
            visitedSet={visitedSet}
            onClose={() => setPassportOpen(false)}
            onOpenSpot={handleOpenSpot}
            onReplacePassport={setPassport}
            onResetPassport={handleResetPassport}
          />
        </Suspense>
      )}

      <SuroyFab onClick={() => setAiOpen(true)} hidden={aiOpen || Boolean(selectedSpot)} />
    </div>
  );
}
