import type { AiSidequestResponse } from '@/lib/ai/sidequestAiCore';
import {
  buildOsmDirectionsUrl,
  formatPlanDuration,
  type PlanRouteResult,
} from '@/lib/routing/planRoute';

export function escapeXml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function sanitizeExportFilename(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'cebu-sidequest-plan';
}

export function buildGpxFromPlan(
  plan: AiSidequestResponse,
  route: PlanRouteResult
): string {
  const nowIso = new Date().toISOString();
  const stopMap = new Map(plan.stops.map((s) => [s.spotId, s]));

  const wptLines = route.waypoints.map((wp) => {
    const stop = wp.spotId ? stopMap.get(wp.spotId) : undefined;
    const descParts: string[] = [];
    if (wp.order === 0) {
      descParts.push('Starting point');
    } else if (stop) {
      if (stop.suggestedWindow) descParts.push(`Window: ${stop.suggestedWindow}`);
      if (stop.stayDuration) descParts.push(`Stay: ${stop.stayDuration}`);
      descParts.push(stop.reason);
      if (stop.localTip) descParts.push(`Tip: ${stop.localTip}`);
    }

    const nameXml = escapeXml(wp.label);
    const descXml = escapeXml(descParts.join(' | '));
    return [
      `  <wpt lat="${wp.point.lat.toFixed(6)}" lon="${wp.point.lng.toFixed(6)}">`,
      `    <name>${nameXml}</name>`,
      descXml ? `    <desc>${descXml}</desc>` : null,
      '  </wpt>',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const trackCoords =
    route.geometry.length >= 2
      ? route.geometry
      : route.waypoints.map((w) => [w.point.lng, w.point.lat] as [number, number]);

  const trkpts = trackCoords
    .map(([lng, lat]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}" />`)
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Cebu Sidequest (Migo)" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <metadata>',
    `    <name>${escapeXml(plan.headline)}</name>`,
    `    <desc>${escapeXml(plan.summary)}</desc>`,
    `    <time>${nowIso}</time>`,
    '  </metadata>',
    ...wptLines,
    '  <trk>',
    `    <name>${escapeXml(plan.headline)}</name>`,
    `    <type>${route.provider === 'ors' ? 'road-route' : 'estimated-route'}</type>`,
    '    <trkseg>',
    trkpts,
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
    '',
  ].join('\n');
}

export function buildGeoJsonFromPlan(
  plan: AiSidequestResponse,
  route: PlanRouteResult
): string {
  const stopMap = new Map(plan.stops.map((s) => [s.spotId, s]));

  const features: Array<Record<string, unknown>> = route.waypoints.map((wp) => {
    const stop = wp.spotId ? stopMap.get(wp.spotId) : undefined;
    return {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [Number(wp.point.lng.toFixed(6)), Number(wp.point.lat.toFixed(6))],
      },
      properties: {
        order: wp.order,
        role: wp.order === 0 ? 'origin' : 'stop',
        name: wp.label,
        ...(wp.spotId ? { spotId: wp.spotId } : {}),
        ...(stop?.suggestedWindow ? { suggestedWindow: stop.suggestedWindow } : {}),
        ...(stop?.stayDuration ? { stayDuration: stop.stayDuration } : {}),
        ...(stop?.reason ? { reason: stop.reason } : {}),
        ...(stop?.timingTip ? { timingTip: stop.timingTip } : {}),
        ...(stop?.localTip ? { localTip: stop.localTip } : {}),
      },
    };
  });

  const lineCoords =
    route.geometry.length >= 2
      ? route.geometry
      : route.waypoints.map((w) => [w.point.lng, w.point.lat] as [number, number]);

  if (lineCoords.length >= 2) {
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: lineCoords.map(([lng, lat]) => [
          Number(lng.toFixed(6)),
          Number(lat.toFixed(6)),
        ]),
      },
      properties: {
        headline: plan.headline,
        provider: route.provider,
        totalDistanceKm: route.totalDistanceKm,
        totalDurationMin: route.totalDurationMin,
      },
    });
  }

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      features,
    },
    null,
    2
  );
}

export function buildMarkdownFromPlan(
  plan: AiSidequestResponse,
  route: PlanRouteResult | null
): string {
  const lines: string[] = [
    `# ${plan.headline}`,
    '',
    plan.summary,
    '',
    '## Trip Snapshot',
  ];

  if (plan.bestLeaveTime) lines.push(`- **Best leave time:** ${plan.bestLeaveTime}`);
  if (plan.estimatedBudgetPhp) {
    lines.push(`- **Estimated budget:** ${plan.estimatedBudgetPhp}`);
  }
  lines.push(`- **Budget notes:** ${plan.estimatedBudgetNote}`);
  if (route && route.totalDistanceKm > 0) {
    const label = route.provider === 'ors' ? 'Road route (ORS/OSM)' : 'Estimate';
    lines.push(
      `- **Route:** ~${route.totalDistanceKm.toFixed(1)} km · ~${formatPlanDuration(route.totalDurationMin)} (${label})`
    );
  }
  if (plan.driveTip) lines.push(`- **Drive & parking tip:** ${plan.driveTip}`);
  if (plan.weatherTip) lines.push(`- **Weather note:** ${plan.weatherTip}`);

  lines.push('', '## Stops');

  plan.stops.forEach((stop, idx) => {
    const windowStr = stop.suggestedWindow ? ` (${stop.suggestedWindow})` : '';
    const stayStr = stop.stayDuration ? ` · ${stop.stayDuration}` : '';
    lines.push('', `### ${idx + 1}. ${stop.title}${windowStr}${stayStr}`);
    lines.push(stop.reason);
    if (stop.localTip) lines.push(`- **Local tip:** ${stop.localTip}`);
    else lines.push(`- **Timing:** ${stop.timingTip}`);
  });

  if (route && route.legs.length > 0) {
    lines.push('', '## OpenStreetMap Links');
    const first = route.waypoints[0];
    const last = route.waypoints[route.waypoints.length - 1];
    if (first && last && first !== last) {
      lines.push(
        `- [Full route: ${first.label} to ${last.label}](${buildOsmDirectionsUrl(first.point, last.point)})`
      );
    }
    route.legs.forEach((leg, idx) => {
      lines.push(
        `- [Leg ${idx + 1}: ${leg.fromLabel} -> ${leg.toLabel} (~${leg.distanceKm.toFixed(1)} km, ~${formatPlanDuration(leg.durationMin)})](${buildOsmDirectionsUrl(leg.from, leg.to)})`
      );
    });
  }

  lines.push('', '---', 'Generated with **Cebu Sidequest · Migo**');
  return lines.join('\n');
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
