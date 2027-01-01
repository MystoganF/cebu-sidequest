import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AlertTriangle } from 'lucide-react';
import type { PlanRouteResult } from '@/lib/routing/planRoute';

maplibregl.setWorkerUrl(workerUrl);

const POSITRON_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const SOURCE_ID = 'csq-guide-route-source';
const LAYER_ID = 'csq-guide-route-layer';

interface RoutePreviewMapProps {
  route: PlanRouteResult;
  className?: string;
}

export function RoutePreviewMap({ route, className = '' }: RoutePreviewMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: POSITRON_STYLE_URL,
        center: [123.8854, 10.3157],
        zoom: 10,
        cooperativeGestures: true,
        attributionControl: false,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    } catch {
      queueMicrotask(() => setMapError('Interactive map is unavailable in this browser.'));
      return;
    }

    mapRef.current = map;

    map.on('load', () => {
      setMapReady(true);
    });

    map.on('error', (event) => {
      if (!mapReady && event?.error) {
        setMapError('Could not load OpenFreeMap tiles right now.');
      }
    });

    return () => {
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || route.waypoints.length === 0) return;

    for (const marker of markersRef.current) marker.remove();
    markersRef.current = [];

    if (map.isStyleLoaded()) {
      if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID);
      if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);

      if (route.geometry.length >= 2) {
        map.addSource(SOURCE_ID, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: route.geometry,
            },
          },
        });

        const isRoad = route.provider === 'ors';
        map.addLayer({
          id: LAYER_ID,
          type: 'line',
          source: SOURCE_ID,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isRoad ? '#0f766e' : '#c2410c',
            'line-width': isRoad ? 4.5 : 3.2,
            'line-opacity': 0.92,
            ...(isRoad ? {} : { 'line-dasharray': [2, 2] }),
          },
        });
      }
    }

    const bounds = new maplibregl.LngLatBounds();
    for (const wp of route.waypoints) {
      const el = document.createElement('div');
      const isOrigin = wp.order === 0;
      el.setAttribute(
        'aria-label',
        isOrigin ? `Start: ${wp.label}` : `Stop ${wp.order}: ${wp.label}`
      );
      el.title = isOrigin ? `Start: ${wp.label}` : `${wp.order}. ${wp.label}`;
      el.textContent = isOrigin ? 'S' : String(wp.order);
      el.style.width = isOrigin ? '24px' : '26px';
      el.style.height = isOrigin ? '24px' : '26px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = isOrigin ? '#c2410c' : '#111c1a';
      el.style.color = '#ffffff';
      el.style.fontFamily = 'ui-monospace, monospace';
      el.style.fontSize = '11px';
      el.style.fontWeight = '700';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.border = '2px solid #ffffff';
      el.style.boxShadow = '0 3px 8px rgba(0, 0, 0, 0.32)';

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([wp.point.lng, wp.point.lat])
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([wp.point.lng, wp.point.lat]);
    }

    if (route.waypoints.length >= 2) {
      map.fitBounds(bounds, { padding: 48, maxZoom: 13.5, duration: 400 });
    }
  }, [route, mapReady]);

  if (mapError) {
    return (
      <div
        className={`flex h-[260px] flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#dde6e3] p-4 text-center text-xs text-[var(--ink-muted)] sm:h-[320px] ${className}`}
      >
        <AlertTriangle className="h-5 w-5 text-[var(--accent-sun)]" />
        <p className="mt-1.5 font-medium text-[var(--ink-primary)]">{mapError}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative h-[260px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#dde6e3] sm:h-[320px] ${className}`}
    >
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white/92 px-2.5 py-1 font-mono text-[10px] text-[var(--ink-muted)] shadow-xs backdrop-blur-sm">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#c2410c]" />
          Start
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#111c1a]" />
          Stops
        </span>
      </div>
    </div>
  );
}
