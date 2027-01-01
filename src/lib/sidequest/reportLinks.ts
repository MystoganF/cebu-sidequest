import { CONTACT_EMAIL } from '@/config/site';
import type { EnrichedLaagSpot } from '@/types/spot';

function buildMailtoUrl(subject: string, lines: readonly string[]): string {
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(lines.join('\n'));
  return `mailto:${CONTACT_EMAIL}?subject=${encodedSubject}&body=${encodedBody}`;
}

export function buildSuggestSpotUrl(pagePath?: string): string {
  return buildMailtoUrl('[Cebu Sidequest] Spot Suggestion or Update', [
    ...(pagePath ? [`Page / Route: ${pagePath}`, ''] : []),
    'Spot name:',
    'Zone / Municipality:',
    'Google Maps link:',
    'Budget tier (free / budget / mid / splurge):',
    'Access (commute / motorcycle / car / boat):',
    'Quick tip or road note:',
  ]);
}

export function buildReportSpotUrl(spot: EnrichedLaagSpot): string {
  return buildMailtoUrl(`[Cebu Sidequest] Spot Update: ${spot.name}`, [
    `Spot ID: ${spot.id}`,
    `Spot: ${spot.name}`,
    `Current status: ${spot.status}`,
    'What changed? (e.g., closed, wrong pin, updated fee, road condition):',
    '',
    'Details / source:',
  ]);
}
