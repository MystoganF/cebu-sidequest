import { z } from 'zod';
import type { CebuZone, EnrichedLaagSpot } from '@/types/spot';

export const PASSPORT_STORAGE_KEY = 'csq:passport:v1';
export const PASSPORT_SCHEMA_VERSION = 1;
export const MAX_PASSPORT_IMPORT_BYTES = 100 * 1024;
const MAX_VISITED_ENTRIES = 200;

export const PassportStampSchema = z.object({
  spotId: z.string().regex(/^[a-z0-9-]+$/),
  visitedAt: z.string().datetime(),
  note: z.string().max(120).optional(),
});

export const PassportStateSchema = z.object({
  version: z.literal(PASSPORT_SCHEMA_VERSION),
  visited: z.array(PassportStampSchema).max(MAX_VISITED_ENTRIES),
});

export const PassportExportSchema = z.object({
  version: z.literal(PASSPORT_SCHEMA_VERSION),
  exportedAt: z.string().datetime(),
  visited: z.array(PassportStampSchema).max(MAX_VISITED_ENTRIES),
});

export type PassportStamp = z.infer<typeof PassportStampSchema>;
export type PassportState = z.infer<typeof PassportStateSchema>;
export type PassportExport = z.infer<typeof PassportExportSchema>;

export const EMPTY_PASSPORT: PassportState = {
  version: PASSPORT_SCHEMA_VERSION,
  visited: [],
};

export function sanitizePassportStamps(
  stamps: readonly PassportStamp[],
  validIds: ReadonlySet<string>
): PassportStamp[] {
  const seen = new Set<string>();
  const result: PassportStamp[] = [];

  for (const stamp of stamps) {
    if (!validIds.has(stamp.spotId) || seen.has(stamp.spotId)) continue;
    seen.add(stamp.spotId);
    result.push({
      spotId: stamp.spotId,
      visitedAt: stamp.visitedAt,
      ...(stamp.note ? { note: stamp.note.slice(0, 120) } : {}),
    });
    if (result.length >= MAX_VISITED_ENTRIES) break;
  }

  return result;
}

export function loadPassport(validIds: ReadonlySet<string>): PassportState {
  try {
    const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
    if (!raw) return EMPTY_PASSPORT;
    const parsed = PassportStateSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return EMPTY_PASSPORT;
    return {
      version: PASSPORT_SCHEMA_VERSION,
      visited: sanitizePassportStamps(parsed.data.visited, validIds),
    };
  } catch {
    return EMPTY_PASSPORT;
  }
}

export function savePassport(state: PassportState): void {
  try {
    window.localStorage.setItem(
      PASSPORT_STORAGE_KEY,
      JSON.stringify({
        version: PASSPORT_SCHEMA_VERSION,
        visited: state.visited.slice(0, MAX_VISITED_ENTRIES),
      })
    );
  } catch {
    // Ignore quota or private-mode restrictions
  }
}

export function clearPassportStorage(): void {
  try {
    window.localStorage.removeItem(PASSPORT_STORAGE_KEY);
  } catch {
    // Ignore private-mode restrictions
  }
}

export function toggleVisitedStamp(
  state: PassportState,
  spotId: string
): PassportState {
  const exists = state.visited.some((entry) => entry.spotId === spotId);
  if (exists) {
    return {
      version: PASSPORT_SCHEMA_VERSION,
      visited: state.visited.filter((entry) => entry.spotId !== spotId),
    };
  }

  return {
    version: PASSPORT_SCHEMA_VERSION,
    visited: [
      { spotId, visitedAt: new Date().toISOString() },
      ...state.visited,
    ].slice(0, MAX_VISITED_ENTRIES),
  };
}

export function updateStampNote(
  state: PassportState,
  spotId: string,
  note: string
): PassportState {
  const trimmed = note.trim().slice(0, 120);
  return {
    version: PASSPORT_SCHEMA_VERSION,
    visited: state.visited.map((entry) =>
      entry.spotId === spotId
        ? trimmed
          ? { ...entry, note: trimmed }
          : { spotId: entry.spotId, visitedAt: entry.visitedAt }
        : entry
    ),
  };
}

export function buildPassportExportJson(state: PassportState): string {
  const payload: PassportExport = {
    version: PASSPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    visited: state.visited,
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePassportImport(
  rawText: string,
  validIds: ReadonlySet<string>
):
  | { ok: true; stamps: PassportStamp[]; ignoredCount: number }
  | { ok: false; error: string } {
  if (rawText.length > MAX_PASSPORT_IMPORT_BYTES) {
    return { ok: false, error: 'Import file is too large (max 100 KB).' };
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  const parsed = PassportStateSchema.safeParse(rawJson);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Invalid passport backup format (expected version 1 JSON).',
    };
  }

  const clean = sanitizePassportStamps(parsed.data.visited, validIds);
  return {
    ok: true,
    stamps: clean,
    ignoredCount: parsed.data.visited.length - clean.length,
  };
}

export interface ZoneStampProgress {
  zone: CebuZone;
  visitedCount: number;
  totalCount: number;
  pct: number;
  completed: boolean;
}

const ALL_ZONES: readonly CebuZone[] = [
  'metro-cebu',
  'busay-tch',
  'mactan',
  'south',
  'north',
  'west',
  'islands',
];

export function computeZoneProgress(
  spots: readonly EnrichedLaagSpot[],
  visitedSet: ReadonlySet<string>
): ZoneStampProgress[] {
  return ALL_ZONES.map((zone) => {
    const zoneSpots = spots.filter((s) => s.zone === zone);
    const visitedCount = zoneSpots.filter((s) => visitedSet.has(s.id)).length;
    const totalCount = zoneSpots.length;
    const pct = totalCount === 0 ? 0 : Math.round((visitedCount / totalCount) * 100);
    return {
      zone,
      visitedCount,
      totalCount,
      pct,
      completed: totalCount > 0 && visitedCount === totalCount,
    };
  });
}

export interface PassportBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}

export function computePassportBadges(
  spots: readonly EnrichedLaagSpot[],
  visitedSet: ReadonlySet<string>,
  zoneProgress: readonly ZoneStampProgress[]
): PassportBadge[] {
  const visitedSpots = spots.filter((s) => visitedSet.has(s.id));
  const zonesTouched = zoneProgress.filter((z) => z.visitedCount > 0).length;
  const zonesCompleted = zoneProgress.filter((z) => z.completed).length;
  const highlandCount = visitedSpots.filter(
    (s) => s.zone === 'busay-tch' || s.categories.includes('mountain')
  ).length;
  const islandCount = visitedSpots.filter(
    (s) => s.zone === 'islands' || s.categories.includes('beach')
  ).length;

  return [
    {
      id: 'first-stamp',
      title: 'First Stamp',
      description: 'Log your first Cebu spot.',
      earned: visitedSpots.length >= 1,
    },
    {
      id: 'weekend-drifter',
      title: 'Weekend Explorer',
      description: 'Visit 5 curated spots.',
      earned: visitedSpots.length >= 5,
    },
    {
      id: 'cross-zone',
      title: 'Cross-Zone Roamer',
      description: 'Collect stamps in 3 different Cebu zones.',
      earned: zonesTouched >= 3,
    },
    {
      id: 'ridge-runner',
      title: 'Ridge Runner',
      description: 'Visit 2 Busay/TCH or mountain spots.',
      earned: highlandCount >= 2,
    },
    {
      id: 'island-hopper',
      title: 'Coast & Island Hopper',
      description: 'Visit 2 beach or island spots.',
      earned: islandCount >= 2,
    },
    {
      id: 'zone-complete',
      title: 'Zone Finisher',
      description: 'Complete every spot in any Cebu zone.',
      earned: zonesCompleted >= 1,
    },
    {
      id: 'island-veteran',
      title: 'Cebu Grand Roamer',
      description: 'Log 15 visited spots or explore 5 different Cebu zones.',
      earned: visitedSpots.length >= 15 || zonesTouched >= 5,
    },
  ];
}
