import type {
  BestTime,
  BudgetTier,
  CebuZone,
  EnrichedLaagSpot,
  GroupFit,
  SpotCategory,
  SpotVibe,
  TranspoAccess,
} from '@/types/spot';

export interface MatcherFilters {
  zone: CebuZone | 'all';
  bestTime: BestTime | 'all';
  vibe: SpotVibe | 'all';
  transpo: TranspoAccess | 'all';
  category: SpotCategory | 'all';
  budget: BudgetTier | 'all';
  query: string;
}

export const DEFAULT_FILTERS: MatcherFilters = {
  zone: 'all',
  bestTime: 'all',
  vibe: 'all',
  transpo: 'all',
  category: 'all',
  budget: 'all',
  query: '',
};

export const ZONE_LABELS: Record<CebuZone, string> = {
  'metro-cebu': 'Metro Cebu',
  'busay-tch': 'Busay & TCH',
  mactan: 'Mactan & Olango',
  south: 'South Cebu',
  north: 'North Cebu',
  west: 'West Cebu',
  islands: 'Islands',
};

export const BEST_TIME_LABELS: Record<BestTime, string> = {
  sunrise: 'Sunrise',
  morning: 'Morning',
  afternoon: 'Afternoon',
  sunset: 'Sunset',
  night: 'Night',
  anytime: 'Anytime',
};

export const VIBE_LABELS: Record<SpotVibe, string> = {
  chill: 'Chill',
  scenic: 'Scenic',
  romantic: 'Romantic',
  adventurous: 'Adventurous',
  aesthetic: 'Aesthetic',
  'crowded-lively': 'Lively',
  quiet: 'Quiet',
};

export const TRANSPO_LABELS: Record<TranspoAccess, string> = {
  'commute-easy': 'Easy commute',
  'commute-transfer': 'Commute + transfer',
  'motorcycle-friendly': 'Motorcycle-friendly',
  'car-recommended': 'Car recommended',
  'boat-needed': 'Boat / ferry',
};

export const BUDGET_LABELS: Record<BudgetTier, string> = {
  free: 'Free',
  budget: 'Budget',
  mid: 'Mid-range',
  splurge: 'Splurge',
};

export const GROUP_LABELS: Record<GroupFit, string> = {
  solo: 'Solo',
  couple: 'Couple',
  barkada: 'Group',
  family: 'Family',
};

export const CATEGORY_LABELS: Record<SpotCategory, string> = {
  cafe: 'Cafes',
  beach: 'Beaches',
  mountain: 'Mountains',
  viewpoint: 'Viewpoints',
  heritage: 'Heritage',
  'food-trip': 'Food spots',
  nature: 'Nature & falls',
  nightlife: 'Night spots',
  activity: 'Activities',
};

export interface HeroCategoryRow {
  label: string;
  category: SpotCategory;
  count: number;
}

const FEATURED_HERO_CATEGORIES: ReadonlyArray<{
  label: string;
  category: SpotCategory;
}> = [
  { label: 'Viewpoints & ridges', category: 'viewpoint' },
  { label: 'Beaches & islands', category: 'beach' },
  { label: 'Nature & waterfalls', category: 'nature' },
  { label: 'Heritage & culture', category: 'heritage' },
  { label: 'Food & cafes', category: 'food-trip' },
];

export function buildHeroCategoryRows(
  spots: readonly EnrichedLaagSpot[]
): HeroCategoryRow[] {
  return FEATURED_HERO_CATEGORIES.map((item) => ({
    label: item.label,
    category: item.category,
    count: spots.filter((s) => {
      if (item.category === 'food-trip') {
        return s.categories.includes('food-trip') || s.categories.includes('cafe');
      }
      return s.categories.includes(item.category);
    }).length,
  }));
}

interface IndexedSpot {
  spot: EnrichedLaagSpot;
  haystack: string;
}

const KEYWORD_SYNONYMS: Record<string, string[]> = {
  motor: ['motorcycle', 'scooter', 'ride', 'tch', 'busay'],
  scooter: ['motorcycle', 'ride', 'busay', 'tch'],
  date: ['romantic', 'sunset', 'couple', 'quiet'],
  rain: ['rain-friendly', 'cafe', 'heritage'],
  rainy: ['rain-friendly', 'cafe', 'heritage'],
  cheap: ['free', 'budget'],
  barkada: ['barkada', 'group'],
  falls: ['waterfall', 'nature', 'kawasan', 'inambakan', 'aguinid', 'tumalog'],
  coffee: ['cafe', 'stamp', 'la vie'],
  hike: ['mountain', 'peak', 'trail', 'trek'],
  snorkel: ['reef', 'beach', 'island', 'pescador', 'san vicente'],
  ferry: ['boat-needed', 'bantayan', 'camotes', 'malapascua', 'olango', 'sumilon'],
};

const indexCache = new WeakMap<readonly EnrichedLaagSpot[], IndexedSpot[]>();

function getIndex(spots: readonly EnrichedLaagSpot[]): IndexedSpot[] {
  const existing = indexCache.get(spots);
  if (existing) return existing;

  const built = spots.map((spot) => ({
    spot,
    haystack: [
      spot.name,
      spot.municipality,
      spot.zone,
      ZONE_LABELS[spot.zone],
      ...spot.categories,
      ...spot.vibes,
      ...spot.groupFit,
      spot.budgetTier,
      ...spot.transpoAccess,
      ...spot.bestTime,
      spot.weatherFit,
      spot.roadNote ?? '',
      ...spot.highlights,
    ]
      .join(' ')
      .toLowerCase(),
  }));

  indexCache.set(spots, built);
  return built;
}

function expandTokens(rawQuery: string): string[] {
  const baseTokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2);

  const expanded = new Set<string>(baseTokens);
  for (const token of baseTokens) {
    const extras = KEYWORD_SYNONYMS[token];
    if (extras) {
      for (const item of extras) expanded.add(item);
    }
  }
  return Array.from(expanded);
}

export function matchSpots(
  spots: readonly EnrichedLaagSpot[],
  filters: MatcherFilters
): EnrichedLaagSpot[] {
  const indexed = getIndex(spots);
  const queryTokens = expandTokens(filters.query);

  const scored: Array<{ spot: EnrichedLaagSpot; score: number }> = [];

  for (const entry of indexed) {
    const { spot, haystack } = entry;

    if (filters.zone !== 'all' && spot.zone !== filters.zone) continue;
    if (filters.bestTime !== 'all' && !spot.bestTime.includes(filters.bestTime)) {
      continue;
    }
    if (filters.vibe !== 'all' && !spot.vibes.includes(filters.vibe)) continue;
    if (filters.transpo !== 'all' && !spot.transpoAccess.includes(filters.transpo)) {
      continue;
    }
    if (filters.category !== 'all') {
      const matchFoodCafe =
        filters.category === 'food-trip' &&
        (spot.categories.includes('food-trip') || spot.categories.includes('cafe'));
      if (!matchFoodCafe && !spot.categories.includes(filters.category)) continue;
    }
    if (filters.budget !== 'all' && spot.budgetTier !== filters.budget) {
      continue;
    }

    let score = 0;
    if (spot.status === 'active') score += 5;
    if (spot.localImage) score += 2;

    if (queryTokens.length > 0) {
      let tokenHits = 0;
      for (const token of queryTokens) {
        if (spot.name.toLowerCase().includes(token)) {
          score += 8;
          tokenHits += 1;
        } else if (haystack.includes(token)) {
          score += 3;
          tokenHits += 1;
        }
      }
      if (tokenHits === 0) continue;
    }

    scored.push({ spot, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.spot.name.localeCompare(b.spot.name))
    .map((item) => item.spot);
}