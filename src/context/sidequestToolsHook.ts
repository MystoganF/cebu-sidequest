import { createContext, useContext } from 'react';
import type { SiteHeaderActions } from '@/components/layout/SiteLayout';
import type { PassportState } from '@/lib/sidequest/passportStorage';
import type { EnrichedLaagSpot } from '@/types/spot';

export interface SidequestToolsContextValue {
  hydrated: boolean;
  savedIds: string[];
  setSavedIds: React.Dispatch<React.SetStateAction<string[]>>;
  savedSet: ReadonlySet<string>;
  savedSpots: readonly EnrichedLaagSpot[];
  passport: PassportState;
  setPassport: React.Dispatch<React.SetStateAction<PassportState>>;
  visitedSet: ReadonlySet<string>;
  compareIds: string[];
  setCompareIds: React.Dispatch<React.SetStateAction<string[]>>;
  compareSet: ReadonlySet<string>;
  toggleSave: (spotId: string) => void;
  toggleVisited: (spotId: string) => void;
  toggleCompare: (spotId: string) => void;
  moveSaved: (spotId: string, direction: 'up' | 'down') => void;
  resetPassport: () => void;
  openLaagList: () => void;
  openCompare: () => void;
  openPassport: () => void;
  openBisaya: () => void;
  openCredits: () => void;
  registerSpotOpener: (fn: ((spot: EnrichedLaagSpot) => void) | null) => void;
  headerActions: SiteHeaderActions;
}

export const SidequestToolsContext = createContext<SidequestToolsContextValue | null>(
  null
);

export function useSidequestTools(): SidequestToolsContextValue {
  const ctx = useContext(SidequestToolsContext);
  if (!ctx) {
    throw new Error('useSidequestTools must be used within SidequestToolsProvider');
  }
  return ctx;
}

export function useOptionalSidequestTools(): SidequestToolsContextValue | null {
  return useContext(SidequestToolsContext);
}
