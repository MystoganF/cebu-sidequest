import type { EnrichedLaagSpot } from '@/types/spot';

const REPO_ISSUES_URL = 'https://github.com/MystoganF/cebu-sidequest/issues/new';

export function buildSuggestSpotUrl(): string {
  const params = new URLSearchParams({
    title: '[Spot Suggestion] ',
    body: [
      '**Spot name:**',
      '**Zone / Municipality:**',
      '**Google Maps link:**',
      '**Budget tier (free / budget / mid / splurge):**',
      '**Access (commute / motorcycle / car / boat):**',
      '**Quick tip or road note:**',
    ].join('\n'),
  });
  return `${REPO_ISSUES_URL}?${params.toString()}`;
}

export function buildReportSpotUrl(spot: EnrichedLaagSpot): string {
  const params = new URLSearchParams({
    title: `[Spot Update] ${spot.name} (${spot.id})`,
    body: [
      `**Spot ID:** \`${spot.id}\``,
      `**Spot:** ${spot.name}`,
      `**Current status:** ${spot.status}`,
      `**What changed?** (e.g., closed, wrong pin, updated fee, road condition)`,
      '',
      '**Details / source:**',
    ].join('\n'),
  });
  return `${REPO_ISSUES_URL}?${params.toString()}`;
}