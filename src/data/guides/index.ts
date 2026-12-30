import { guidesPart1 } from './guidesPart1';
import { guidesPart2 } from './guidesPart2';
import type { TravelGuide } from './types';

export type { GuideSection, TravelGuide } from './types';

export const allGuides: readonly TravelGuide[] = [...guidesPart1, ...guidesPart2];

const guideMap = new Map<string, TravelGuide>(
  allGuides.map((guide) => [guide.slug, guide])
);

export function getGuideBySlug(slug: string): TravelGuide | undefined {
  return guideMap.get(slug);
}
