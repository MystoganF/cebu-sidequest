import { useId, useState } from 'react';
import {
  Coffee,
  Compass,
  Landmark,
  Mountain,
  Trees,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { ZONE_LABELS } from '@/lib/matcher';
import type { EnrichedLaagSpot, SpotCategory } from '@/types/spot';

type SpotImageVariant = 'card' | 'hero' | 'compact';

interface SpotImageProps {
  src?: string | null;
  alt: string;
  spot: EnrichedLaagSpot;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
  variant?: SpotImageVariant;
}

interface FallbackTheme {
  gradient: string;
  iconColor: string;
  labelColor: string;
  icon: LucideIcon;
}

function getFallbackTheme(categories: readonly SpotCategory[]): FallbackTheme {
  const primary = categories[0];

  if (primary === 'beach' || categories.includes('beach')) {
    return {
      gradient: 'from-[#e0f2f1] to-[#c4e3e0]',
      iconColor: 'text-[#0f766e]',
      labelColor: 'text-[#134e4a]',
      icon: Waves,
    };
  }

  if (primary === 'mountain' || primary === 'viewpoint') {
    return {
      gradient: 'from-[#e5eee8] to-[#ccdcd2]',
      iconColor: 'text-[#2f6f4e]',
      labelColor: 'text-[#1e3f2d]',
      icon: Mountain,
    };
  }

  if (primary === 'nature') {
    return {
      gradient: 'from-[#e4efe9] to-[#c8ddd2]',
      iconColor: 'text-[#2a6b4f]',
      labelColor: 'text-[#1a3f2f]',
      icon: Trees,
    };
  }

  if (primary === 'heritage') {
    return {
      gradient: 'from-[#f2ece3] to-[#e1d5c4]',
      iconColor: 'text-[#8c6239]',
      labelColor: 'text-[#4f361e]',
      icon: Landmark,
    };
  }

  if (primary === 'cafe' || primary === 'food-trip') {
    return {
      gradient: 'from-[#f6efe5] to-[#ebd9c3]',
      iconColor: 'text-[#b45309]',
      labelColor: 'text-[#5b2a06]',
      icon: Coffee,
    };
  }

  return {
    gradient: 'from-[#ecf0f4] to-[#d5dfe8]',
    iconColor: 'text-[#3b5b7a]',
    labelColor: 'text-[#1e2f40]',
    icon: Compass,
  };
}

function TopographicPattern({ patternId }: { patternId: string }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-[var(--ink-primary)] opacity-[0.07]"
      viewBox="0 0 360 240"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id={patternId}
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 36 0 L 0 0 0 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
          />
        </pattern>
      </defs>
      <rect width="360" height="240" fill={`url(#${patternId})`} />
      <g fill="none" stroke="currentColor" strokeWidth="1.05">
        <path d="M-20,185 C55,150 105,200 180,165 C250,130 300,158 385,120" />
        <path d="M-20,150 C52,112 115,162 185,126 C255,88 302,122 385,82" />
        <path d="M-20,115 C64,80 124,128 194,90 C260,54 310,84 385,48" />
        <ellipse cx="268" cy="118" rx="44" ry="24" transform="rotate(-12 268 118)" />
        <ellipse cx="268" cy="118" rx="22" ry="11" transform="rotate(-12 268 118)" />
      </g>
    </svg>
  );
}

/**
 * Cohesive image component with styled topographic/category fallback for missing,
 * empty, or broken spot photos. Resets error state cleanly whenever `src` changes.
 */
export function SpotImage({
  src,
  alt,
  spot,
  className = '',
  imgClassName = '',
  loading = 'lazy',
  variant = 'card',
}: SpotImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawId = useId();
  const patternId = `spot-topo-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const hasValidImage = cleanSrc.length > 0 && failedSrc !== cleanSrc;

  if (hasValidImage) {
    return (
      <div className={`relative overflow-hidden bg-[var(--bg-frame)] ${className}`}>
        <img
          src={cleanSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          onError={() => setFailedSrc(cleanSrc)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      </div>
    );
  }

  const theme = getFallbackTheme(spot.categories);
  const Icon = theme.icon;

  if (variant === 'compact') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${theme.gradient} ${className}`}
        role="img"
        aria-label={`${alt} — photo coming soon`}
      >
        <TopographicPattern patternId={patternId} />
        <Icon className={`relative z-10 h-5 w-5 ${theme.iconColor}`} strokeWidth={1.7} />
      </div>
    );
  }

  const isHero = variant === 'hero';

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br px-4 text-center ${theme.gradient} ${className}`}
      role="img"
      aria-label={`${alt} — photo coming soon`}
    >
      <TopographicPattern patternId={patternId} />
      <div className="relative z-10 flex flex-col items-center gap-2">
        <span
          className={`flex items-center justify-center rounded-2xl bg-white/80 shadow-xs backdrop-blur-xs ${
            isHero ? 'h-14 w-14' : 'h-11 w-11'
          }`}
        >
          <Icon
            className={`${isHero ? 'h-7 w-7' : 'h-5 w-5'} ${theme.iconColor}`}
            strokeWidth={1.6}
          />
        </span>
        <div className="space-y-0.5">
          <p
            className={`font-mono font-medium tracking-[0.08em] uppercase ${theme.labelColor} ${
              isHero ? 'text-[11px]' : 'text-[10px]'
            }`}
          >
            {ZONE_LABELS[spot.zone]} · {spot.municipality}
          </p>
          <p className={`font-mono text-[10px] opacity-75 ${theme.labelColor}`}>
            Photo coming soon
          </p>
        </div>
      </div>
    </div>
  );
}
