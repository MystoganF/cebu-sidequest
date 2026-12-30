import {
  BestTimeSchema,
  BudgetTierSchema,
  CebuZoneSchema,
  SpotCategorySchema,
  SpotVibeSchema,
  TranspoAccessSchema,
} from '@/types/spot';
import { DEFAULT_FILTERS, type MatcherFilters } from '@/lib/matcher';
import { sanitizeSpotIds } from './laagListStorage';

const MAX_QUERY_LEN = 120;

export function parseFiltersFromUrl(): MatcherFilters {
  if (typeof window === 'undefined') return DEFAULT_FILTERS;
  const params = new URLSearchParams(window.location.search);

  const zone = CebuZoneSchema.safeParse(params.get('zone'));
  const bestTime = BestTimeSchema.safeParse(params.get('time'));
  const vibe = SpotVibeSchema.safeParse(params.get('vibe'));
  const transpo = TranspoAccessSchema.safeParse(params.get('transpo'));
  const category = SpotCategorySchema.safeParse(params.get('category'));
  const budget = BudgetTierSchema.safeParse(params.get('budget'));
  const rawQuery = (params.get('q') ?? '').trim().slice(0, MAX_QUERY_LEN);

  return {
    zone: zone.success ? zone.data : DEFAULT_FILTERS.zone,
    bestTime: bestTime.success ? bestTime.data : DEFAULT_FILTERS.bestTime,
    vibe: vibe.success ? vibe.data : DEFAULT_FILTERS.vibe,
    transpo: transpo.success ? transpo.data : DEFAULT_FILTERS.transpo,
    category: category.success ? category.data : DEFAULT_FILTERS.category,
    budget: budget.success ? budget.data : DEFAULT_FILTERS.budget,
    query: rawQuery,
  };
}

export function parseSavedIdsFromUrl(
  validIds: ReadonlySet<string>
): string[] | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawList = params.get('list');
  if (rawList === null) return null;

  const ids = rawList
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return sanitizeSpotIds(ids, validIds);
}

export function buildShareableUrl(
  filters: MatcherFilters,
  savedIds: readonly string[]
): string {
  const params = new URLSearchParams();

  if (filters.zone !== 'all') params.set('zone', filters.zone);
  if (filters.bestTime !== 'all') params.set('time', filters.bestTime);
  if (filters.vibe !== 'all') params.set('vibe', filters.vibe);
  if (filters.transpo !== 'all') params.set('transpo', filters.transpo);
  if (filters.category !== 'all') params.set('category', filters.category);
  if (filters.budget !== 'all') params.set('budget', filters.budget);

  const trimmedQuery = filters.query.trim().slice(0, MAX_QUERY_LEN);
  if (trimmedQuery) params.set('q', trimmedQuery);
  if (savedIds.length > 0) params.set('list', savedIds.join(','));

  const qs = params.toString();
  if (typeof window === 'undefined') {
    return qs ? `/?${qs}` : '/';
  }
  return `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
}

export function replaceUrlState(
  filters: MatcherFilters,
  savedIds: readonly string[]
): void {
  if (typeof window === 'undefined') return;
  try {
    const nextUrl = buildShareableUrl(filters, savedIds);
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Ignore history API restrictions
  }
}