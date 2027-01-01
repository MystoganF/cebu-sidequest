import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import {
  enrichedSpots,
  getEnrichedSpotById,
} from '@/data/enrichedSpots';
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
import { DEFAULT_FILTERS } from '@/lib/matcher';
import { buildShareableUrl, parseSavedIdsFromUrl } from '@/lib/sidequest/urlSync';
import {
  SidequestToolsContext,
  type SidequestToolsContextValue,
} from './sidequestToolsHook';
import type { SiteHeaderActions } from '@/components/layout/SiteLayout';
import type { EnrichedLaagSpot } from '@/types/spot';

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
const LazySidequestPassportDrawer = lazy(() =>
  import('@/components/passport/SidequestPassportDrawer').then((m) => ({
    default: m.SidequestPassportDrawer,
  }))
);
const LazySidequestPosterModal = lazy(() =>
  import('@/components/poster/SidequestPosterModal').then((m) => ({
    default: m.SidequestPosterModal,
  }))
);

const VALID_SPOT_IDS = new Set(enrichedSpots.map((spot) => spot.id));

export function SidequestToolsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [passport, setPassport] = useState<PassportState>(EMPTY_PASSPORT);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [laagListOpen, setLaagListOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [bisayaOpen, setBisayaOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [itineraryPosterOpen, setItineraryPosterOpen] = useState(false);

  const spotOpenerRef = useRef<((spot: EnrichedLaagSpot) => void) | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const fromUrl = parseSavedIdsFromUrl(VALID_SPOT_IDS);
      setSavedIds(fromUrl !== null ? fromUrl : loadSavedSpotIds(VALID_SPOT_IDS));
      setPassport(loadPassport(VALID_SPOT_IDS));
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
    () => (hydrated ? buildShareableUrl(DEFAULT_FILTERS, savedIds) : '/'),
    [hydrated, savedIds]
  );

  const toggleSave = useCallback((spotId: string) => {
    setSavedIds((prev) =>
      prev.includes(spotId) ? prev.filter((id) => id !== spotId) : [...prev, spotId]
    );
  }, []);

  const toggleVisited = useCallback((spotId: string) => {
    setPassport((prev) => toggleVisitedStamp(prev, spotId));
  }, []);

  const toggleCompare = useCallback((spotId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(spotId)) {
        return prev.filter((id) => id !== spotId);
      }
      const next = prev.length >= 2 ? [...prev.slice(1), spotId] : [...prev, spotId];
      if (next.length === 2) setCompareOpen(true);
      return next;
    });
  }, []);

  const moveSaved = useCallback((spotId: string, direction: 'up' | 'down') => {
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
  }, []);

  const resetPassport = useCallback(() => {
    clearPassportStorage();
    setPassport(EMPTY_PASSPORT);
  }, []);

  const registerSpotOpener = useCallback(
    (fn: ((spot: EnrichedLaagSpot) => void) | null) => {
      spotOpenerRef.current = fn;
    },
    []
  );

  const handleOpenSpot = useCallback(
    (spot: EnrichedLaagSpot) => {
      if (spotOpenerRef.current) {
        spotOpenerRef.current(spot);
      } else {
        navigate(`/spot/${spot.id}`);
      }
    },
    [navigate]
  );

  const handleCompareTopTwo = useCallback(() => {
    if (savedIds.length < 2) return;
    setCompareIds(savedIds.slice(0, 2));
    setLaagListOpen(false);
    setCompareOpen(true);
  }, [savedIds]);

  const headerActions: SiteHeaderActions = useMemo(
    () => ({
      savedCount: savedIds.length,
      compareCount: compareIds.length,
      visitedCount: visitedSet.size,
      totalSpots: enrichedSpots.length,
      onOpenLaagList: () => setLaagListOpen(true),
      onOpenCompare: () => setCompareOpen(true),
      onOpenPassport: () => setPassportOpen(true),
      onOpenBisaya: () => setBisayaOpen(true),
      onOpenCredits: () => setCreditsOpen(true),
    }),
    [savedIds.length, compareIds.length, visitedSet.size]
  );

  const value: SidequestToolsContextValue = useMemo(
    () => ({
      hydrated,
      savedIds,
      setSavedIds,
      savedSet,
      savedSpots,
      passport,
      setPassport,
      visitedSet,
      compareIds,
      setCompareIds,
      compareSet,
      toggleSave,
      toggleVisited,
      toggleCompare,
      moveSaved,
      resetPassport,
      openLaagList: () => setLaagListOpen(true),
      openCompare: () => setCompareOpen(true),
      openPassport: () => setPassportOpen(true),
      openBisaya: () => setBisayaOpen(true),
      openCredits: () => setCreditsOpen(true),
      registerSpotOpener,
      headerActions,
    }),
    [
      hydrated,
      savedIds,
      savedSet,
      savedSpots,
      passport,
      visitedSet,
      compareIds,
      compareSet,
      toggleSave,
      toggleVisited,
      toggleCompare,
      moveSaved,
      resetPassport,
      registerSpotOpener,
      headerActions,
    ]
  );

  return (
    <SidequestToolsContext.Provider value={value}>
      {children}

      {laagListOpen && (
        <Suspense fallback={null}>
          <LazyLaagListDrawer
            open={laagListOpen}
            spots={savedSpots}
            shareUrl={shareUrl}
            onClose={() => setLaagListOpen(false)}
            onOpenSpot={handleOpenSpot}
            onMoveSpot={moveSaved}
            onRemoveSpot={toggleSave}
            onClearAll={() => setSavedIds([])}
            onCompareTopTwo={handleCompareTopTwo}
            onOpenPoster={() => {
              setLaagListOpen(false);
              setItineraryPosterOpen(true);
            }}
          />
        </Suspense>
      )}

      {compareOpen && (
        <Suspense fallback={null}>
          <LazyQuickCompareDrawer
            open={compareOpen}
            spots={comparedSpots}
            userLocation={null}
            onClose={() => setCompareOpen(false)}
            onOpenSpot={handleOpenSpot}
            onRemove={(id) =>
              setCompareIds((prev) => prev.filter((item) => item !== id))
            }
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
            onSelectZone={(zone) => navigate(`/zone/${zone}`)}
            onReplacePassport={setPassport}
            onResetPassport={resetPassport}
          />
        </Suspense>
      )}

      {itineraryPosterOpen && (
        <Suspense fallback={null}>
          <LazySidequestPosterModal
            key="global-itinerary"
            open={itineraryPosterOpen}
            spot={null}
            savedSpots={savedSpots}
            initialMode="itinerary"
            onClose={() => setItineraryPosterOpen(false)}
          />
        </Suspense>
      )}
    </SidequestToolsContext.Provider>
  );
}
