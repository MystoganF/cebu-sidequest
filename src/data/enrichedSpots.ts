import { z } from 'zod';
import {
  ElevationMapSchema,
  EssentialsMapSchema,
  HolidayEntrySchema,
  WikiImageMapSchema,
  type EnrichedLaagSpot,
  type HolidayEntry,
} from '@/types/spot';
import { allSpots } from './spots';
import wikiImagesRaw from './wikiImages.json';
import elevationRaw from './elevation.json';
import essentialsRaw from './essentials.json';
import holidaysRaw from './holidays.json';

const wikiMap = WikiImageMapSchema.safeParse(wikiImagesRaw);
const elevationMap = ElevationMapSchema.safeParse(elevationRaw);
const essentialsMap = EssentialsMapSchema.safeParse(essentialsRaw);
const holidaysList = z.array(HolidayEntrySchema).safeParse(holidaysRaw);

const wikiData = wikiMap.success ? wikiMap.data : {};
const elevationData = elevationMap.success ? elevationMap.data : {};
const essentialsData = essentialsMap.success ? essentialsMap.data : {};

export const holidays2027: readonly HolidayEntry[] = holidaysList.success
  ? holidaysList.data
  : [];

export const enrichedSpots: readonly EnrichedLaagSpot[] = allSpots.map((spot) => {
  const wikiImage = wikiData[spot.id];
  const elevation = elevationData[spot.id];
  const essentials = essentialsData[spot.id];

  return {
    ...spot,
    ...(wikiImage ? { wikiImage } : {}),
    ...(elevation ? { elevationM: elevation.elevationM } : {}),
    ...(essentials ? { essentials } : {}),
  };
});

const enrichedMap = new Map<string, EnrichedLaagSpot>(
  enrichedSpots.map((spot) => [spot.id, spot])
);

export function getEnrichedSpotById(id: string): EnrichedLaagSpot | undefined {
  return enrichedMap.get(id);
}

export function getEnrichedHighlightSpots(): EnrichedLaagSpot[] {
  return enrichedSpots.filter((spot) =>
    Boolean(spot.localImage?.startsWith('/images/highlights/'))
  );
}

export interface ResolvedSpotImage {
  src: string;
  credit: string;
  license?: string;
  licenseUrl?: string;
  sourcePage?: string;
  isLocal: boolean;
}

export function resolveSpotImage(spot: EnrichedLaagSpot): ResolvedSpotImage | null {
  if (spot.localImage) {
    return {
      src: spot.localImage,
      credit: spot.photoCredit ?? 'Curated Cebu Sidequest asset',
      isLocal: true,
    };
  }

  if (spot.wikiImage) {
    return {
      src: spot.wikiImage.url,
      credit: spot.wikiImage.artist,
      license: spot.wikiImage.license,
      licenseUrl: spot.wikiImage.licenseUrl,
      sourcePage: spot.wikiImage.sourcePage,
      isLocal: false,
    };
  }

  return null;
}