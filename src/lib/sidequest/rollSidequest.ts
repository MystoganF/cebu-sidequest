    import type { EnrichedLaagSpot } from '@/types/spot';
import { getCurrentTimeSlot, scoreSpotForNow } from './contextSort';

interface RollOptions {
  spots: readonly EnrichedLaagSpot[];
  excludeId?: string;
  rainChancePct?: number;
}

export function rollSidequest({
  spots,
  excludeId,
  rainChancePct,
}: RollOptions): EnrichedLaagSpot | null {
  const activePool = spots.filter((s) => s.status !== 'temporarily-closed');
  if (activePool.length === 0) return null;

  const pool =
    activePool.length > 1 && excludeId
      ? activePool.filter((s) => s.id !== excludeId)
      : activePool;

  const slot = getCurrentTimeSlot();
  const ranked = pool
    .map((spot) => ({
      spot,
      score: scoreSpotForNow(spot, slot, rainChancePct),
    }))
    .sort((a, b) => b.score - a.score);

  // Pick randomly from the top ~40% (minimum 4 spots) so rolls feel fresh yet realistic
  const topCount = Math.min(ranked.length, Math.max(4, Math.ceil(ranked.length * 0.4)));
  const candidates = ranked.slice(0, topCount);
  const pick = candidates[Math.floor(Math.random() * candidates.length)];

  return pick?.spot ?? null;
}