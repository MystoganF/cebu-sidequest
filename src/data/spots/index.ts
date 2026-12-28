import { z } from 'zod';
import {
  LaagSpotSchema,
  type CebuZone,
  type LaagSpot,
  type SpotCategory,
} from '../../types/spot';
import { metroCebuSpots } from './metroCebu';
import { busayTchSpots } from './busayTch';
import { mactanSpots } from './mactan';
import { southCebuSpots } from './southCebu';
import { northCebuSpots } from './northCebu';
import { westCebuSpots } from './westCebu';
import { islandsSpots } from './islands';

const rawSpots: unknown[] = [
  ...metroCebuSpots,
  ...busayTchSpots,
  ...mactanSpots,
  ...southCebuSpots,
  ...northCebuSpots,
  ...westCebuSpots,
  ...islandsSpots,
];

const validatedSpots = z.array(LaagSpotSchema).parse(rawSpots);

// Guard against duplicate slug IDs across zone files
const seenIds = new Set<string>();
for (const spot of validatedSpots) {
  if (seenIds.has(spot.id)) {
    throw new Error(`Duplicate spot id detected: "${spot.id}"`);
  }
  seenIds.add(spot.id);
}

export const allSpots: readonly LaagSpot[] = validatedSpots;

const spotMap = new Map<string, LaagSpot>(allSpots.map((s) => [s.id, s]));

export function getSpotById(id: string): LaagSpot | undefined {
  return spotMap.get(id);
}

export function getSpotsByZone(zone: CebuZone): LaagSpot[] {
  return allSpots.filter((s) => s.zone === zone);
}

export function getHighlightSpots(): LaagSpot[] {
  return allSpots.filter((s) => Boolean(s.localImage?.startsWith('/images/highlights/')));
}

export function getZoneCounts(): Record<CebuZone, number> {
  const counts: Record<CebuZone, number> = {
    'metro-cebu': 0,
    'busay-tch': 0,
    mactan: 0,
    south: 0,
    north: 0,
    west: 0,
    islands: 0,
  };
  for (const spot of allSpots) counts[spot.zone] += 1;
  return counts;
}

export function getCategoryCounts(): Record<SpotCategory, number> {
  const counts: Record<SpotCategory, number> = {
    cafe: 0,
    beach: 0,
    mountain: 0,
    viewpoint: 0,
    heritage: 0,
    'food-trip': 0,
    nature: 0,
    nightlife: 0,
    activity: 0,
  };
  for (const spot of allSpots) {
    for (const cat of spot.categories) counts[cat] += 1;
  }
  return counts;
}