import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  Route,
  X,
} from 'lucide-react';
import { BUDGET_LABELS, TRANSPO_LABELS, ZONE_LABELS } from '@/lib/matcher';
import type { OriginSelection } from '@/lib/routing/originPresets';
import {
  formatDurationMin,
  type RouteEstimate,
} from '@/lib/routing/routeClient';
import {
  formatPlanDuration,
  type PlanRouteResult,
} from '@/lib/routing/planRoute';
import { OriginPicker } from './OriginPicker';
import type { CebuZone, EnrichedLaagSpot } from '@/types/spot';

maplibregl.setWorkerUrl(workerUrl);

type MapStyleKey = 'positron' | 'liberty';

const MAP_STYLES: Record<MapStyleKey, { label: string; url: string }> = {
  positron: {
    label: 'Positron',
    url: 'https://tiles.openfreemap.org/styles/positron',
  },
  liberty: {
    label: 'Liberty',
    url: 'https://tiles.openfreemap.org/styles/liberty',
  },
};

const ZONE_PIN_COLORS: Record<CebuZone, string> = {
  'metro-cebu': '#0f766e',
  'busay-tch': '#2f6f4e',
  mactan: '#0e7490',
  south: '#115e59',
  north: '#3b5b7a',
  west: '#b45309',
  islands: '#0d9488',
};

const CEBU_BOUNDS: [[number, number], [number, number]] = [
  [123.25, 9.4],
  [124.6, 11.4],
];

const ROUTE_SOURCE_ID = 'csq-route-source';
const ROUTE_LAYER_ID = 'csq-route-layer';
const PLAN_ROUTE_SOURCE_ID = 'csq-plan-route-source';
const PLAN_ROUTE_LAYER_ID = 'csq-plan-route-layer';

interface CebuMapSectionProps {
  spots: readonly EnrichedLaagSpot[];
  savedSet: ReadonlySet<string>;
  origin: OriginSelection | null;
  activeSpot: EnrichedLaagSpot | null;
  routeEstimate: RouteEstimate | null;
  routeLoading: boolean;
  planRoute?: PlanRouteResult | null;
  onClearPlanRoute?: () => void;
  locating: boolean;
  locationError: string | null;
  onSelectMapSpot: (spot: EnrichedLaagSpot | null) => void;
  onOpenDetails: (spot: EnrichedLaagSpot) => void;
  onToggleSave: (spotId: string) => void;
  onSelectOrigin: (origin: OriginSelection) => void;
  onClearOrigin: () => void;
  onUseGps: () => void;
}

function fitToSpots(
  map: maplibregl.Map,
  spots: readonly EnrichedLaagSpot[],
  origin: OriginSelection | null
): void {
  const bounds = new maplibregl.LngLatBounds();
  let count = 0;

  for (const spot of spots) {
    bounds.extend([spot.coords.lng, spot.coords.lat]);
    count += 1;
  }
  if (origin) {
    bounds.extend([origin.point.lng, origin.point.lat]);
    count += 1;
  }

  if (count === 0) {
    map.fitBounds(CEBU_BOUNDS, { padding: 40, duration: 500 });
    return;
  }
  if (count === 1) {
    const first = spots[0]?.coords ?? origin?.point;
    if (first) {
      map.flyTo({ center: [first.lng, first.lat], zoom: 12.5, duration: 500 });
    }
    return;
  }

  map.fitBounds(bounds, { padding: 56, maxZoom: 13.5, duration: 550 });
}

export function CebuMapSection({
  spots,
  savedSet,
  origin,
  activeSpot,
  routeEstimate,
  routeLoading,
  planRoute = null,
  onClearPlanRoute,
  locating,
  locationError,
  onSelectMapSpot,
  onOpenDetails,
  onToggleSave,
  onSelectOrigin,
  onClearOrigin,
  onUseGps,
}: CebuMapSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const planMarkersRef = useRef<maplibregl.Marker[]>([]);

  const [styleKey, setStyleKey] = useState<MapStyleKey>('positron');
  const [mapReady, setMapReady] = useState(false);
  const [styleVersion, setStyleVersion] = useState(0);
  const [mapError, setMapError] = useState<string | null>(null);

  // Initialize MapLibre once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: MAP_STYLES.positron.url,
        center: [123.8854, 10.3157],
        zoom: 9.2,
        attributionControl: false,
      });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) {
          setMapError('Interactive map needs WebGL enabled in this browser.');
        }
      });
      return () => {
        cancelled = true;
      };
    }

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      'top-right'
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right'
    );

    map.on('load', () => {
      setMapReady(true);
      setStyleVersion((v) => v + 1);
      map.fitBounds(CEBU_BOUNDS, { padding: 36, duration: 0 });
    });

    map.on('style.load', () => {
      setStyleVersion((v) => v + 1);
    });

    mapRef.current = map;

    return () => {
      cancelled = true;
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
      for (const marker of planMarkersRef.current) marker.remove();
      planMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Switch basemap style
  const handleSwitchStyle = (next: MapStyleKey) => {
    if (next === styleKey) return;
    setStyleKey(next);
    mapRef.current?.setStyle(MAP_STYLES[next].url);
  };

  // Sync filtered spot markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const marker of markersRef.current) marker.remove();
    markersRef.current = [];

    for (const spot of spots) {
      const isSelected = activeSpot?.id === spot.id;
      const isSaved = savedSet.has(spot.id);
      const color = ZONE_PIN_COLORS[spot.zone];

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Select ${spot.name} on map`);
      el.title = spot.name;
      el.style.width = isSelected ? '22px' : '16px';
      el.style.height = isSelected ? '22px' : '16px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = isSelected ? '#111c1a' : color;
      el.style.border = isSaved ? '3px solid #f59e0b' : '2.5px solid #ffffff';
      el.style.boxShadow = isSelected
        ? '0 0 0 4px rgba(15, 118, 110, 0.35), 0 4px 12px rgba(0, 0, 0, 0.35)'
        : '0 2px 6px rgba(0, 0, 0, 0.28)';
      el.style.cursor = 'pointer';
      el.style.transition = 'transform 140ms ease';

      el.addEventListener('click', (event) => {
        event.stopPropagation();
        onSelectMapSpot(spot);
        map.easeTo({
          center: [spot.coords.lng, spot.coords.lat],
          zoom: Math.max(map.getZoom(), 11.2),
          duration: 380,
        });
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([spot.coords.lng, spot.coords.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [spots, savedSet, activeSpot?.id, mapReady, onSelectMapSpot]);

  // Sync origin marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    originMarkerRef.current?.remove();
    originMarkerRef.current = null;

    if (!origin) return;

    const el = document.createElement('div');
    el.setAttribute('aria-label', `Starting point: ${origin.label}`);
    el.title = `Start: ${origin.label}`;
    el.style.width = '18px';
    el.style.height = '18px';
    el.style.borderRadius = '9999px';
    el.style.backgroundColor = '#c2410c';
    el.style.border = '3px solid #ffffff';
    el.style.boxShadow = '0 0 0 5px rgba(194, 65, 12, 0.25)';

    originMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([origin.point.lng, origin.point.lat])
      .addTo(map);
  }, [origin, mapReady]);

  // Sync route GeoJSON layer (re-runs after every style.load)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.isStyleLoaded()) return;

    if (map.getLayer(ROUTE_LAYER_ID)) map.removeLayer(ROUTE_LAYER_ID);
    if (map.getSource(ROUTE_SOURCE_ID)) map.removeSource(ROUTE_SOURCE_ID);

    if (!routeEstimate || !activeSpot || !origin) return;

    map.addSource(ROUTE_SOURCE_ID, {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: routeEstimate.geometry,
        },
      },
    });

    const isRoad = routeEstimate.source === 'openrouteservice';
    map.addLayer({
      id: ROUTE_LAYER_ID,
      type: 'line',
      source: ROUTE_SOURCE_ID,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': isRoad ? '#0f766e' : '#c2410c',
        'line-width': isRoad ? 4 : 3,
        'line-opacity': 0.88,
        ...(isRoad ? {} : { 'line-dasharray': [2, 2] }),
      },
    });
  }, [routeEstimate, activeSpot, origin, mapReady, styleVersion]);

  // Sync Migo multi-stop plan route polyline + numbered markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const marker of planMarkersRef.current) marker.remove();
    planMarkersRef.current = [];

    if (map.isStyleLoaded()) {
      if (map.getLayer(PLAN_ROUTE_LAYER_ID)) map.removeLayer(PLAN_ROUTE_LAYER_ID);
      if (map.getSource(PLAN_ROUTE_SOURCE_ID)) map.removeSource(PLAN_ROUTE_SOURCE_ID);
    }

    if (!planRoute || planRoute.waypoints.length === 0) return;

    if (map.isStyleLoaded() && planRoute.geometry.length >= 2) {
      map.addSource(PLAN_ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: planRoute.geometry,
          },
        },
      });

      const isRoad = planRoute.provider === 'ors';
      map.addLayer({
        id: PLAN_ROUTE_LAYER_ID,
        type: 'line',
        source: PLAN_ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': isRoad ? '#0f766e' : '#c2410c',
          'line-width': isRoad ? 5 : 3.5,
          'line-opacity': 0.92,
          ...(isRoad ? {} : { 'line-dasharray': [2, 2] }),
        },
      });
    }

    const bounds = new maplibregl.LngLatBounds();
    for (const wp of planRoute.waypoints) {
      const el = document.createElement('div');
      const isOrigin = wp.order === 0;
      el.setAttribute('aria-label', isOrigin ? `Start: ${wp.label}` : `Stop ${wp.order}: ${wp.label}`);
      el.title = isOrigin ? `Start: ${wp.label}` : `${wp.order}. ${wp.label}`;
      el.textContent = isOrigin ? 'S' : String(wp.order);
      el.style.width = isOrigin ? '26px' : '28px';
      el.style.height = isOrigin ? '26px' : '28px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = isOrigin ? '#c2410c' : '#111c1a';
      el.style.color = '#ffffff';
      el.style.fontFamily = 'ui-monospace, monospace';
      el.style.fontSize = '11px';
      el.style.fontWeight = '700';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.border = '2.5px solid #ffffff';
      el.style.boxShadow = '0 3px 10px rgba(0, 0, 0, 0.35)';

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([wp.point.lng, wp.point.lat])
        .addTo(map);
      planMarkersRef.current.push(marker);
      bounds.extend([wp.point.lng, wp.point.lat]);
    }

    if (planRoute.waypoints.length >= 2) {
      map.fitBounds(bounds, { padding: 64, maxZoom: 13.5, duration: 550 });
    }
  }, [planRoute, mapReady, styleVersion]);

  const handleFitMatches = () => {
    if (!mapRef.current) return;
    fitToSpots(mapRef.current, spots, origin);
  };

  return (
    <section
      id="map-view"
      aria-label="Interactive Cebu map"
      className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-8"
    >
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
            <MapPin className="h-3.5 w-3.5" />
            Interactive Map · OpenFreeMap
          </p>
          <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
            {spots.length} matched pin{spots.length === 1 ? '' : 's'} across Cebu
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="#directory"
            className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] md:hidden"
          >
            Jump to list
          </a>
          <div
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-white p-0.5"
            role="group"
            aria-label="Map style"
          >
            {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSwitchStyle(key)}
                aria-pressed={styleKey === key}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-[10px] transition cursor-pointer ${
                  styleKey === key
                    ? 'bg-[var(--ink-primary)] text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {key === 'positron' && <Layers className="h-3 w-3" />}
                {MAP_STYLES[key].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleFitMatches}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-2 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
          >
            <Maximize2 className="h-3 w-3 text-[var(--accent-primary)]" />
            Fit pins
          </button>
        </div>
      </div>

      {/* Origin picker */}
      <div className="mt-4">
        <OriginPicker
          origin={origin}
          locating={locating}
          locationError={locationError}
          onSelectOrigin={onSelectOrigin}
          onClearOrigin={onClearOrigin}
          onUseGps={onUseGps}
        />
      </div>

      {/* Map canvas */}
      <div className="relative mt-4 h-[50dvh] min-h-[320px] max-h-[460px] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#dde6e3] sm:h-[440px]">
        {mapError ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-[var(--ink-muted)]">
            <AlertTriangle className="h-7 w-7 text-[var(--accent-sun)]" />
            <p className="mt-2 font-medium text-[var(--ink-primary)]">{mapError}</p>
            <p className="mt-1 text-xs">You can still browse all {spots.length} spots in the directory below.</p>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full" />
        )}

        {/* Active Migo plan route banner */}
        {planRoute && planRoute.waypoints.length >= 2 && (
          <div className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white/95 px-3 py-1.5 font-mono text-[10px] text-[var(--ink-primary)] shadow-md backdrop-blur-sm">
            <Route className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>
              ~{planRoute.totalDistanceKm.toFixed(1)} km · ~{formatPlanDuration(planRoute.totalDurationMin)} ·{' '}
              {planRoute.provider === 'ors' ? 'OSM' : 'Est.'}
            </span>
            {onClearPlanRoute && (
              <button
                type="button"
                onClick={onClearPlanRoute}
                aria-label="Clear Migo plan route from map"
                className="rounded-full p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Legend pill */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white/92 px-3 py-1.5 font-mono text-[10px] text-[var(--ink-muted)] shadow-xs backdrop-blur-sm">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />
            Spot
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-[#f59e0b] bg-[#0f766e]" />
            Saved
          </span>
          {(origin || planRoute) && (
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#c2410c]" />
              Start (S)
            </span>
          )}
        </div>

        {/* Selected pin preview card (pure React, XSS-safe) */}
        {activeSpot && (
          <div className="absolute bottom-3 left-3 right-3 z-20 max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-white/96 p-4 shadow-xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                  {ZONE_LABELS[activeSpot.zone]} · {activeSpot.municipality}
                </p>
                <h3 className="mt-0.5 truncate font-serif text-2xl leading-tight text-[var(--ink-primary)]">
                  {activeSpot.name}
                </h3>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                  {BUDGET_LABELS[activeSpot.budgetTier]} · {TRANSPO_LABELS[activeSpot.transpoAccess[0]]}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectMapSpot(null)}
                aria-label="Dismiss map preview"
                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Route estimate readout */}
            {origin && (
              <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                    <Route className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    From {origin.label}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    {routeLoading
                      ? 'Calculating...'
                      : routeEstimate
                        ? routeEstimate.source === 'openrouteservice'
                          ? 'Road route'
                          : 'Straight-line'
                        : '—'}
                  </span>
                </div>
                {routeEstimate && !routeLoading && (
                  <>
                    <p className="mt-1 font-mono text-xs font-semibold text-[var(--ink-primary)]">
                      {routeEstimate.distanceKm.toFixed(1)} km · ~{formatDurationMin(routeEstimate.durationMin)}
                    </p>
                    {routeEstimate.disclaimers[0] && (
                      <p className="mt-1 text-[10px] leading-relaxed text-[var(--ink-muted)]">
                        {routeEstimate.disclaimers[0]}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDetails(activeSpot)}
                className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--ink-primary)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                Open details
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(activeSpot.id)}
                aria-label={
                  savedSet.has(activeSpot.id)
                    ? `Remove ${activeSpot.name} from Saved Trip List`
                    : `Save ${activeSpot.name} to Saved Trip List`
                }
                aria-pressed={savedSet.has(activeSpot.id)}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition cursor-pointer ${
                  savedSet.has(activeSpot.id)
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                {savedSet.has(activeSpot.id) ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>
              <a
                href={`https://waze.com/ul?ll=${activeSpot.coords.lat.toFixed(5)},${activeSpot.coords.lng.toFixed(5)}&navigate=yes`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Navigate to ${activeSpot.name} in Waze`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
              >
                <Navigation className="h-4 w-4 text-[var(--accent-primary)]" />
              </a>
              <a
                href={activeSpot.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${activeSpot.name} on Google Maps`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}