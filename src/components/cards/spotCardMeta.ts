import {
  Coffee,
  Compass,
  Eye,
  Landmark,
  Moon,
  Mountain,
  Trees,
  Utensils,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { CebuZone, EnrichedLaagSpot, SpotCategory } from '@/types/spot';

export interface SpotCardProps {
  spot: EnrichedLaagSpot;
  distanceKm?: number;
  isSaved: boolean;
  isCompared: boolean;
  onOpen: (spot: EnrichedLaagSpot) => void;
  onToggleSave: (spotId: string) => void;
  onToggleCompare: (spotId: string) => void;
}

export const ZONE_ACCENTS: Record<
  CebuZone,
  { surface: string; bar: string; iconBg: string }
> = {
  'metro-cebu': {
    surface: 'from-[#e9efed] to-[#d9e5e1]',
    bar: 'bg-[#0f766e]',
    iconBg: 'bg-white/80 text-[#0f766e]',
  },
  'busay-tch': {
    surface: 'from-[#e7eee9] to-[#cfe0d5]',
    bar: 'bg-[#2f6f4e]',
    iconBg: 'bg-white/80 text-[#2f6f4e]',
  },
  mactan: {
    surface: 'from-[#e5f0f2] to-[#cde3e7]',
    bar: 'bg-[#0e7490]',
    iconBg: 'bg-white/80 text-[#0e7490]',
  },
  south: {
    surface: 'from-[#e6f1ee] to-[#cbe2dc]',
    bar: 'bg-[#115e59]',
    iconBg: 'bg-white/80 text-[#115e59]',
  },
  north: {
    surface: 'from-[#edf0f4] to-[#d6dfe9]',
    bar: 'bg-[#3b5b7a]',
    iconBg: 'bg-white/80 text-[#3b5b7a]',
  },
  west: {
    surface: 'from-[#f3eee8] to-[#e4d7c8]',
    bar: 'bg-[#b45309]',
    iconBg: 'bg-white/80 text-[#b45309]',
  },
  islands: {
    surface: 'from-[#e3f2f1] to-[#c7e6e3]',
    bar: 'bg-[#0d9488]',
    iconBg: 'bg-white/80 text-[#0d9488]',
  },
};

export const CATEGORY_ICONS: Record<SpotCategory, LucideIcon> = {
  cafe: Coffee,
  beach: Waves,
  mountain: Mountain,
  viewpoint: Eye,
  heritage: Landmark,
  'food-trip': Utensils,
  nature: Trees,
  nightlife: Moon,
  activity: Compass,
};