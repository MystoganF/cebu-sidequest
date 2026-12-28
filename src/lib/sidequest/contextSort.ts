import { getManilaHour } from '@/lib/solar/sun';
import type { BestTime, EnrichedLaagSpot } from '@/types/spot';

export const TIME_SLOT_LABELS: Record<Exclude<BestTime, 'anytime'>, string> = {
  sunrise: 'Sunrise window',
  morning: 'Morning window',
  afternoon: 'Afternoon window',
  sunset: 'Sunset window',
  night: 'Night hangouts',
};

export function getCurrentTimeSlot(date: Date = new Date()): Exclude<BestTime, 'anytime'> {
  const hour = getManilaHour(date);
  if (hour >= 4 && hour <= 6) return 'sunrise';
  if (hour >= 7 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 15) return 'afternoon';
  if (hour >= 16 && hour <= 18) return 'sunset';
  return 'night';
}

export function scoreSpotForNow(
  spot: EnrichedLaagSpot,
  slot: Exclude<BestTime, 'anytime'>,
  rainChancePct?: number
): number {
  let score = 0;

  if (spot.status === 'active') score += 8;
  if (spot.status === 'needs-recheck') score -= 2;
  if (spot.status === 'temporarily-closed') score -= 25;

  if (spot.bestTime.includes(slot)) score += 14;
  else if (spot.bestTime.includes('anytime')) score += 6;

  if (rainChancePct !== undefined) {
    if (rainChancePct >= 55) {
      if (spot.weatherFit === 'rain-friendly') score += 14;
      else if (spot.weatherFit === 'mixed') score += 4;
      else score -= 12;
    } else if (rainChancePct <= 25 && spot.weatherFit === 'best-dry') {
      score += 5;
    }
  }

  if (spot.localImage) score += 2;
  return score;
}

export function sortSpotsForRightNow(
  spots: readonly EnrichedLaagSpot[],
  rainChancePct?: number,
  date: Date = new Date()
): EnrichedLaagSpot[] {
  const slot = getCurrentTimeSlot(date);
  return [...spots].sort((a, b) => {
    const diff =
      scoreSpotForNow(b, slot, rainChancePct) - scoreSpotForNow(a, slot, rainChancePct);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
}