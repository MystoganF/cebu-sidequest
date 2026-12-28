import { useEffect, useState } from 'react';
import {
  Bike,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  Menu,
  Sparkles,
} from 'lucide-react';
import type { HeroSlide } from '@/data/spots/heroSlides';
import {
  BEST_TIME_LABELS,
  TRANSPO_LABELS,
  VIBE_LABELS,
  ZONE_LABELS,
  type HeroCategoryRow,
  type MatcherFilters,
} from '@/lib/matcher';
import type {
  BestTime,
  CebuZone,
  SpotCategory,
  SpotVibe,
  TranspoAccess,
} from '@/types/spot';

interface HeroSectionProps {
  slides: readonly HeroSlide[];
  categoryRows: readonly HeroCategoryRow[];
  filters: MatcherFilters;
  onFilterChange: (patch: Partial<MatcherFilters>) => void;
  onApply: () => void;
  onSelectCategory: (category: SpotCategory) => void;
  onOpenMenu: () => void;
  onOpenSpot: (spotId: string) => void;
}

const ZONE_KEYS = Object.keys(ZONE_LABELS) as CebuZone[];
const TIME_KEYS = Object.keys(BEST_TIME_LABELS) as BestTime[];
const VIBE_KEYS = Object.keys(VIBE_LABELS) as SpotVibe[];
const TRANSPO_KEYS = Object.keys(TRANSPO_LABELS) as TranspoAccess[];

export function HeroSection({
  slides,
  categoryRows,
  filters,
  onFilterChange,
  onApply,
  onSelectCategory,
  onOpenMenu,
  onOpenSpot,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7_500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  const nextIndex = slides.length > 0 ? (activeIndex + 1) % slides.length : 0;
  const nextSlide = slides[nextIndex];

  if (!activeSlide) return null;

  return (
    <section
      aria-label="Explore Cebu Sidequest"
      className="relative flex min-h-[600px] lg:min-h-[680px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0f2421] shadow-[0_24px_60px_-24px_rgba(17,28,26,0.22)]"
    >
      {/* Cross-fading full-bleed backgrounds */}
      {slides.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.locationLabel}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
          loading={idx === 0 ? 'eager' : 'lazy'}
        />
      ))}

      {/* Directional contrast scrims so white serif text stays crisp on bright skies */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b1917]/70 via-[#0b1917]/28 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1917]/72 via-transparent to-[#0b1917]/32"
      />

      {/* Top overlay header */}
      <header className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-9 sm:pt-7">
        <button
          type="button"
          onClick={() => onOpenSpot(activeSlide.spotId)}
          className="inline-flex items-center gap-2.5 text-white transition hover:opacity-85 cursor-pointer"
        >
          <Compass className="h-4.5 w-4.5 text-[var(--accent-soft)]" />
          <span className="text-[11px] font-semibold tracking-[0.22em] uppercase">
            Cebu Sidequest
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 cursor-pointer"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>
      </header>

      {/* Main content area */}
      <div className="relative z-10 flex flex-1 flex-col justify-between gap-10 px-6 pb-6 pt-12 sm:px-9 sm:pb-7 lg:pt-14">
        {/* Hero Headline */}
        <div className="max-w-2xl">
          <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-white/80 uppercase">
            {activeSlide.eyebrow} · {activeSlide.locationLabel}
          </p>
          <h1 className="font-serif text-5xl font-normal leading-[1.01] tracking-[-0.02em] text-white sm:text-6xl lg:text-[74px]">
            {activeSlide.title}
          </h1>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/88 sm:text-[15px]">
            {activeSlide.subtitle}
          </p>
        </div>

        {/* Lower row: category counts left + next slide preview right */}
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <ul
            aria-label="Browse by category"
            className="w-full max-w-[270px] divide-y divide-white/20 border-y border-white/20"
          >
            {categoryRows.map((row) => {
              const isSelected = filters.category === row.category;
              return (
                <li key={row.category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(row.category)}
                    className={`flex w-full items-center justify-between py-2.5 text-left text-[13px] transition cursor-pointer ${
                      isSelected
                        ? 'font-semibold text-[var(--accent-soft)]'
                        : 'text-white/90 hover:text-white'
                    }`}
                  >
                    <span>{row.label}</span>
                    <span className="font-mono text-xs tabular-nums text-white/75">
                      {row.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {nextSlide && (
            <button
              type="button"
              onClick={() => setActiveIndex(nextIndex)}
              aria-label={`Preview next highlight: ${nextSlide.locationLabel}`}
              className="group relative hidden aspect-[16/10] w-[220px] shrink-0 overflow-hidden rounded-2xl border border-white/30 shadow-xl transition hover:scale-[1.02] sm:block lg:w-[252px] cursor-pointer"
            >
              <img
                src={nextSlide.image}
                alt={nextSlide.locationLabel}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <span className="absolute bottom-2.5 left-3 right-3 truncate text-left font-mono text-[10px] tracking-[0.06em] text-white/95 uppercase">
                Next · {nextSlide.locationLabel}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom frosted-glass Option A filter dock */}
      <div className="relative z-10 border-t border-white/25 bg-white/15 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_auto] md:items-center md:gap-0">
          {/* Zone */}
          <label className="relative flex flex-col gap-0.5 md:pr-5 md:border-r md:border-white/20">
            <span className="text-[11px] font-medium text-white/75">Zone</span>
            <div className="relative flex items-center">
              <select
                value={filters.zone}
                onChange={(e) =>
                  onFilterChange({ zone: e.target.value as CebuZone | 'all' })
                }
                className="w-full appearance-none bg-transparent pr-6 text-sm font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-white text-[#111c1a]">
                  All of Cebu
                </option>
                {ZONE_KEYS.map((zone) => (
                  <option key={zone} value={zone} className="bg-white text-[#111c1a]">
                    {ZONE_LABELS[zone]}
                  </option>
                ))}
              </select>
              <MapPin className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/80" />
            </div>
          </label>

          {/* Best time */}
          <label className="relative flex flex-col gap-0.5 md:px-5 md:border-r md:border-white/20">
            <span className="text-[11px] font-medium text-white/75">Best time</span>
            <div className="relative flex items-center">
              <select
                value={filters.bestTime}
                onChange={(e) =>
                  onFilterChange({ bestTime: e.target.value as BestTime | 'all' })
                }
                className="w-full appearance-none bg-transparent pr-6 text-sm font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-white text-[#111c1a]">
                  Anytime
                </option>
                {TIME_KEYS.map((time) => (
                  <option key={time} value={time} className="bg-white text-[#111c1a]">
                    {BEST_TIME_LABELS[time]}
                  </option>
                ))}
              </select>
              <Clock className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/80" />
            </div>
          </label>

          {/* Vibe */}
          <label className="relative flex flex-col gap-0.5 md:px-5 md:border-r md:border-white/20">
            <span className="text-[11px] font-medium text-white/75">Vibe</span>
            <div className="relative flex items-center">
              <select
                value={filters.vibe}
                onChange={(e) =>
                  onFilterChange({ vibe: e.target.value as SpotVibe | 'all' })
                }
                className="w-full appearance-none bg-transparent pr-6 text-sm font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-white text-[#111c1a]">
                  Any vibe
                </option>
                {VIBE_KEYS.map((vibe) => (
                  <option key={vibe} value={vibe} className="bg-white text-[#111c1a]">
                    {VIBE_LABELS[vibe]}
                  </option>
                ))}
              </select>
              <Sparkles className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/80" />
            </div>
          </label>

          {/* Transport */}
          <label className="relative flex flex-col gap-0.5 md:px-5">
            <span className="text-[11px] font-medium text-white/75">Transpo</span>
            <div className="relative flex items-center">
              <select
                value={filters.transpo}
                onChange={(e) =>
                  onFilterChange({ transpo: e.target.value as TranspoAccess | 'all' })
                }
                className="w-full appearance-none bg-transparent pr-6 text-sm font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-white text-[#111c1a]">
                  Any access
                </option>
                {TRANSPO_KEYS.map((mode) => (
                  <option key={mode} value={mode} className="bg-white text-[#111c1a]">
                    {TRANSPO_LABELS[mode]}
                  </option>
                ))}
              </select>
              {filters.transpo === 'all' ? (
                <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/80" />
              ) : (
                <Bike className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-white/80" />
              )}
            </div>
          </label>

          {/* CTA */}
          <button
            type="button"
            onClick={onApply}
            className="col-span-2 mt-1 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-[var(--ink-primary)] shadow-sm transition hover:bg-[#eef3f1] md:col-span-1 md:ml-4 md:mt-0 whitespace-nowrap cursor-pointer"
          >
            Find my sidequest
          </button>
        </div>
      </div>

      {/* Tiny inline photo attribution for active hero slide */}
      <span className="pointer-events-none absolute right-4 top-20 z-10 hidden font-mono text-[10px] text-white/60 sm:block">
        Photo: {activeSlide.credit}
      </span>
    </section>
  );
}