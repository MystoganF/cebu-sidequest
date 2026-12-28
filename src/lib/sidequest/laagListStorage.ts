import { z } from 'zod';

const STORAGE_KEY = 'csq:laag-list:v1';
const MAX_SAVED_SPOTS = 25;
const SavedIdsSchema = z.array(z.string().regex(/^[a-z0-9-]+$/));

export function sanitizeSpotIds(
  ids: readonly string[],
  validIds: ReadonlySet<string>
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const id of ids) {
    if (!validIds.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= MAX_SAVED_SPOTS) break;
  }

  return result;
}

export function loadSavedSpotIds(validIds: ReadonlySet<string>): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = SavedIdsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return sanitizeSpotIds(parsed.data, validIds);
  } catch {
    return [];
  }
}

export function saveSpotIds(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(ids.slice(0, MAX_SAVED_SPOTS))
    );
  } catch {
    // Ignore quota or private-mode restrictions
  }
}