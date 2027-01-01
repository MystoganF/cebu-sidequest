import type { GeoPoint } from '@/lib/sidequest/distance';

export interface OriginSelection {
  label: string;
  sublabel?: string;
  point: GeoPoint;
  kind: 'preset' | 'photon' | 'gps';
}

export const CEBU_ORIGIN_PRESETS: readonly OriginSelection[] = [
  {
    label: 'IT Park',
    sublabel: 'Lahug, Cebu City',
    point: { lat: 10.3304, lng: 123.9064 },
    kind: 'preset',
  },
  {
    label: 'Ayala Center Cebu',
    sublabel: 'Cebu Business Park',
    point: { lat: 10.3181, lng: 123.905 },
    kind: 'preset',
  },
  {
    label: 'Fuente Osmeña',
    sublabel: 'Midtown Cebu City',
    point: { lat: 10.3099, lng: 123.8932 },
    kind: 'preset',
  },
  {
    label: 'SM Seaside City',
    sublabel: 'South Road Properties',
    point: { lat: 10.2814, lng: 123.8805 },
    kind: 'preset',
  },
  {
    label: 'Cebu Pier 1',
    sublabel: 'Bohol & Camotes Ferry Terminal',
    point: { lat: 10.2932, lng: 123.9073 },
    kind: 'preset',
  },
  {
    label: 'Mactan-Cebu Airport',
    sublabel: 'Lapu-Lapu City',
    point: { lat: 10.3075, lng: 123.9794 },
    kind: 'preset',
  },
  {
    label: 'South Bus Terminal',
    sublabel: 'N. Bacalso Ave',
    point: { lat: 10.2981, lng: 123.8933 },
    kind: 'preset',
  },
  {
    label: 'North Bus Terminal',
    sublabel: 'SM City Cebu Area',
    point: { lat: 10.3116, lng: 123.9192 },
    kind: 'preset',
  },
];