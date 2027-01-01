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

function buildRouteSvgDiagram(route: PlanRouteResult): string {
  const coords =
    route.geometry.length >= 2
      ? route.geometry
      : route.waypoints.map((w) => [w.point.lng, w.point.lat] as [number, number]);

  if (coords.length === 0) return '';

  const width = 640;
  const height = 220;
  const pad = 28;

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  for (const wp of route.waypoints) {
    if (wp.point.lng < minLng) minLng = wp.point.lng;
    if (wp.point.lng > maxLng) maxLng = wp.point.lng;
    if (wp.point.lat < minLat) minLat = wp.point.lat;
    if (wp.point.lat > maxLat) maxLat = wp.point.lat;
  }

  const spanLng = Math.max(0.01, maxLng - minLng);
  const spanLat = Math.max(0.01, maxLat - minLat);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const scale = Math.min(innerW / spanLng, innerH / spanLat);
  const offsetX = pad + (innerW - spanLng * scale) / 2;
  const offsetY = pad + (innerH - spanLat * scale) / 2;

  const project = (lng: number, lat: number): [number, number] => [
    offsetX + (lng - minLng) * scale,
    offsetY + (maxLat - lat) * scale,
  ];

  const pointsAttr = coords
    .map(([lng, lat]) => {
      const [x, y] = project(lng, lat);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const isRoad = route.provider === 'ors';
  const strokeColor = isRoad ? '#0f766e' : '#c2410c';
  const dashAttr = isRoad ? '' : ' stroke-dasharray="5 4"';

  const markerNodes = route.waypoints
    .map((wp) => {
      const [x, y] = project(wp.point.lng, wp.point.lat);
      const isOrigin = wp.order === 0;
      const fill = isOrigin ? '#c2410c' : '#111c1a';
      const label = isOrigin ? 'S' : String(wp.order);
      return `<g>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${fill}" stroke="#ffffff" stroke-width="2" />
        <text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-family="ui-monospace, monospace" font-size="10" font-weight="700">${escapeXml(label)}</text>
      </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="220" role="img" aria-label="OpenStreetMap route overview">
    <rect width="${width}" height="${height}" rx="12" fill="#f2f6f4" stroke="#d5dfdb" />
    <g stroke="#dce5e1" stroke-width="0.8">
      <line x1="0" y1="55" x2="${width}" y2="55" />
      <line x1="0" y1="110" x2="${width}" y2="110" />
      <line x1="0" y1="165" x2="${width}" y2="165" />
      <line x1="160" y1="0" x2="160" y2="${height}" />
      <line x1="320" y1="0" x2="320" y2="${height}" />
      <line x1="480" y1="0" x2="480" y2="${height}" />
    </g>
    <polyline fill="none" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"${dashAttr} points="${pointsAttr}" />
    ${markerNodes}
  </svg>`;
}

export function buildPrintablePlanHtml(
  plan: AiSidequestResponse,
  route: PlanRouteResult | null
): string {
  const esc = escapeXml;
  const routeSvg = route ? buildRouteSvgDiagram(route) : '';

  const first = route?.waypoints[0];
  const last = route?.waypoints[route.waypoints.length - 1];
  const fullOsmUrl =
    first && last && first !== last
      ? buildOsmDirectionsUrl(first.point, last.point)
      : null;

  const stopsHtml = plan.stops
    .map((stop, idx) => {
      const meta = [stop.suggestedWindow, stop.stayDuration]
        .filter(Boolean)
        .map((v) => esc(v!))
        .join(' · ');
      return `<li class="stop-card">
        <div class="stop-head">
          <span class="badge">${idx + 1}</span>
          <div>
            <h3>${esc(stop.title)}</h3>
            ${meta ? `<p class="meta">${meta}</p>` : ''}
          </div>
        </div>
        <p class="reason">${esc(stop.reason)}</p>
        ${stop.localTip ? `<p class="tip"><strong>Local tip:</strong> ${esc(stop.localTip)}</p>` : ''}
        ${stop.timingTip ? `<p class="tip"><strong>Timing:</strong> ${esc(stop.timingTip)}</p>` : ''}
      </li>`;
    })
    .join('\n');

  const legsHtml =
    route && route.legs.length > 0
      ? `<div class="section">
          <h2>OpenStreetMap Route Legs</h2>
          <table class="legs">
            <thead><tr><th>Leg</th><th>Distance</th><th>Est. Drive</th><th>OSM Link</th></tr></thead>
            <tbody>
              ${route.legs
                .map((leg, i) => {
                  const legUrl = buildOsmDirectionsUrl(leg.from, leg.to);
                  return `<tr>
                    <td>${i + 1}. ${esc(leg.fromLabel)} &rarr; ${esc(leg.toLabel)}</td>
                    <td>~${leg.distanceKm.toFixed(1)} km</td>
                    <td>~${esc(formatPlanDuration(leg.durationMin))}</td>
                    <td><a href="${esc(legUrl)}" target="_blank" rel="noopener noreferrer">Open leg</a></td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(plan.headline)} — Cebu Sidequest</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #111c1a; background: #ffffff; line-height: 1.45; }
  .wrap { max-width: 760px; margin: 0 auto; }
  .eyebrow { font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: #0f766e; margin: 0 0 4px; }
  h1 { font-family: Georgia, serif; font-size: 26px; font-weight: 400; margin: 0 0 8px; line-height: 1.15; }
  h2 { font-family: Georgia, serif; font-size: 17px; font-weight: 400; margin: 0 0 8px; border-bottom: 1px solid #d5dfdb; padding-bottom: 4px; }
  .summary { font-size: 13px; color: #3d4f4b; margin: 0 0 14px; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }
  .fact { border: 1px solid #d5dfdb; border-radius: 10px; padding: 8px 10px; background: #f8faf9; }
  .fact-label { font-family: ui-monospace, monospace; font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #566864; margin: 0 0 2px; }
  .fact-val { font-size: 12px; font-weight: 600; margin: 0; }
  .notes { border: 1px solid #d5dfdb; border-radius: 10px; padding: 10px 12px; font-size: 12px; margin-bottom: 14px; background: #fcfdfd; }
  .notes p { margin: 4px 0; }
  .section { margin-top: 16px; page-break-inside: avoid; }
  .stops { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .stop-card { border: 1px solid #d5dfdb; border-radius: 12px; padding: 10px 12px; page-break-inside: avoid; }
  .stop-head { display: flex; align-items: flex-start; gap: 10px; }
  .badge { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 999px; background: #e1f1ed; color: #0f766e; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 700; flex-shrink: 0; }
  .stop-card h3 { margin: 0; font-size: 14px; }
  .meta { margin: 2px 0 0; font-family: ui-monospace, monospace; font-size: 10px; color: #566864; }
  .reason { margin: 6px 0 4px; font-size: 12px; color: #2b3a37; }
  .tip { margin: 2px 0 0; font-size: 11px; color: #475a56; }
  .legs { width: 100%; border-collapse: collapse; font-size: 11px; }
  .legs th, .legs td { border-bottom: 1px solid #e4ece9; padding: 6px 6px; text-align: left; }
  .legs th { font-family: ui-monospace, monospace; font-size: 9px; text-transform: uppercase; color: #566864; }
  a { color: #0f766e; }
  .footer { margin-top: 18px; border-top: 1px solid #d5dfdb; padding-top: 8px; font-family: ui-monospace, monospace; font-size: 9px; color: #566864; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="wrap">
    <p class="eyebrow">Cebu Sidequest · Trip Plan &amp; OpenStreetMap Route</p>
    <h1>${esc(plan.headline)}</h1>
    <p class="summary">${esc(plan.summary)}</p>

    <div class="grid">
      <div class="fact"><p class="fact-label">Leave Time</p><p class="fact-val">${esc(plan.bestLeaveTime || 'Flexible')}</p></div>
      <div class="fact"><p class="fact-label">Budget</p><p class="fact-val">${esc(plan.estimatedBudgetPhp || plan.estimatedBudgetNote)}</p></div>
      <div class="fact"><p class="fact-label">Route Total</p><p class="fact-val">${route ? `~${route.totalDistanceKm.toFixed(1)} km · ~${esc(formatPlanDuration(route.totalDurationMin))}` : `${plan.stops.length} stops`}</p></div>
    </div>

    ${(plan.driveTip || plan.weatherTip) ? `<div class="notes">
      ${plan.driveTip ? `<p><strong>Road &amp; driving:</strong> ${esc(plan.driveTip)}</p>` : ''}
      ${plan.weatherTip ? `<p><strong>Weather note:</strong> ${esc(plan.weatherTip)}</p>` : ''}
      ${fullOsmUrl ? `<p><strong>OpenStreetMap full route:</strong> <a href="${esc(fullOsmUrl)}" target="_blank" rel="noopener noreferrer">${esc(fullOsmUrl)}</a></p>` : ''}
    </div>` : ''}

    ${routeSvg ? `<div class="section">
      <h2>Route Map (${route?.provider === 'ors' ? 'OpenRouteService / OSM' : 'Estimated Waypoint Path'})</h2>
      ${routeSvg}
    </div>` : ''}

    <div class="section">
      <h2>Stop-by-Stop Plan</h2>
      <ol class="stops">${stopsHtml}</ol>
    </div>

    ${legsHtml}

    <div class="footer">
      <span>Generated with Cebu Sidequest</span>
      <span>Verify local road, ferry, and entrance fees before departure.</span>
    </div>
  </div>
</body>
</html>`;
}

export function triggerPrintPlanPdf(
  plan: AiSidequestResponse,
  route: PlanRouteResult | null
): void {
  const html = buildPrintablePlanHtml(plan, route);
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;

  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 1500);
  };

  iframe.onload = () => {
    try {
      const win = iframe.contentWindow;
      if (win) {
        win.addEventListener('afterprint', cleanup, { once: true });
        win.focus();
        win.print();
        window.setTimeout(cleanup, 60_000);
        return;
      }
    } catch {
      // Fallback below if frame print fails
    }
    cleanup();
  };

  document.body.appendChild(iframe);
}
