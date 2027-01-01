import { getEnrichedSpotById } from '@/data/enrichedSpots';
import type { TravelGuide } from '@/data/guides';
import type { AiSidequestResponse } from '@/lib/ai/sidequestAiCore';
import type { GeoPoint } from '@/lib/sidequest/distance';
import type { PlanWaypoint } from './planRoute';

export interface GuideOriginHub {
  label: string;
  point: GeoPoint;
}

const KNOWN_HUBS: ReadonlyArray<{ match: RegExp; label: string; point: GeoPoint }> = [
  {
    match: /it park|jy square|lahug/i,
    label: 'IT Park / JY Square, Lahug',
    point: { lat: 10.3304, lng: 123.9064 },
  },
  {
    match: /south bus|csbt|bacalso/i,
    label: 'Cebu South Bus Terminal',
    point: { lat: 10.2981, lng: 123.8933 },
  },
  {
    match: /north bus|sm city/i,
    label: 'Cebu North Bus Terminal',
    point: { lat: 10.3116, lng: 123.9192 },
  },
  {
    match: /mactan|airport|mcit|lapu-lapu/i,
    label: 'Mactan-Cebu Airport',
    point: { lat: 10.3075, lng: 123.9794 },
  },
  {
    match: /pier\s*1|downtown|colon|srp/i,
    label: 'Pier 1 / Downtown Cebu',
    point: { lat: 10.2932, lng: 123.9073 },
  },
  {
    match: /hagnaya/i,
    label: 'Hagnaya Port, San Remigio',
    point: { lat: 11.1145, lng: 123.9389 },
  },
  {
    match: /maya/i,
    label: 'Maya Port, Daanbantayan',
    point: { lat: 11.2752, lng: 124.0512 },
  },
  {
    match: /danao/i,
    label: 'Danao Port',
    point: { lat: 10.5218, lng: 124.0273 },
  },
];

export function resolveGuideOrigin(guide: TravelGuide): GuideOriginHub {
  const factText = guide.quickFacts
    .map((f) => `${f.label} ${f.value}`)
    .join(' ');
  const combined = `${factText} ${guide.title}`;

  for (const hub of KNOWN_HUBS) {
    if (hub.match.test(combined)) {
      return { label: hub.label, point: hub.point };
    }
  }

  return {
    label: 'Cebu City Center',
    point: { lat: 10.3157, lng: 123.8854 },
  };
}

export function buildGuideWaypoints(guide: TravelGuide, maxStops = 5): PlanWaypoint[] {
  const origin = resolveGuideOrigin(guide);
  const seen = new Set<string>();
  const orderedIds: string[] = [];

  for (const section of guide.sections) {
    for (const link of section.spotLinks ?? []) {
      if (!seen.has(link.spotId)) {
        seen.add(link.spotId);
        orderedIds.push(link.spotId);
      }
    }
  }

  for (const id of guide.relatedSpotIds) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }

  const waypoints: PlanWaypoint[] = [
    {
      label: origin.label,
      point: origin.point,
      order: 0,
    },
  ];

  for (const id of orderedIds) {
    if (waypoints.length > maxStops) break;
    const spot = getEnrichedSpotById(id);
    if (!spot) continue;
    waypoints.push({
      label: spot.name,
      point: spot.coords,
      spotId: spot.id,
      order: waypoints.length,
    });
  }

  return waypoints;
}

export function buildGuideExportPlan(
  guide: TravelGuide,
  waypoints: readonly PlanWaypoint[]
): AiSidequestResponse {
  const stopNotes = new Map<string, string>();
  for (const section of guide.sections) {
    for (const link of section.spotLinks ?? []) {
      if (!stopNotes.has(link.spotId)) {
        stopNotes.set(link.spotId, link.note);
      }
    }
  }

  return {
    headline: guide.shortTitle,
    summary: guide.excerpt,
    estimatedBudgetNote: 'See the full Cebu Sidequest guide for current fare and entrance fee notes.',
    weatherTip: 'Check local weather and road advisories before departing.',
    stops: waypoints
      .filter((wp) => wp.order > 0 && wp.spotId)
      .map((wp) => ({
        spotId: wp.spotId!,
        title: wp.label,
        reason: stopNotes.get(wp.spotId!) ?? 'Featured stop in this Cebu Sidequest guide.',
        timingTip: 'Check local hours and conditions.',
      })),
  };
}
