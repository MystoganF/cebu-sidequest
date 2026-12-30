import { useEffect, useState } from 'react';
import {
  Bike,
  Clock,
  Compass,
  MapPin,
  Menu,
  Sparkles,
} from 'lucide-react';
import type { HeroSlide } from '@/data/spots/heroSlides';
import { FilterDropdown } from './FilterDropdown';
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

type OpenDropdownKey = 'zone' | 'time' | 'vibe' | 'transpo' | null;

const ZONE_OPTIONS = [
  { value: 'all' as const, label: 'All of Cebu' },
  ...ZONE_KEYS.map((zone) => ({ value: zone, label: ZONE_LABELS[zone] })),
];

const TIME_OPTIONS = [
  { value: 'all' as const, label: 'Any window' },
  ...TIME_KEYS.map((time) => ({ value: time, label: BEST_TIME_LABELS[time] })),
];

const VIBE_OPTIONS = [
  { value: 'all' as const, label: 'Any vibe' },
  ...VIBE_KEYS.map((vibe) => ({ value: vibe, label: VIBE_LABELS[vibe] })),
];

const TRANSPO_OPTIONS = [
  { value: 'all' as const, label: 'Any access' },
  ...TRANSPO_KEYS.map((mode) => ({ value: mode, label: TRANSPO_LABELS[mode] })),
];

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
  const [openDropdown, setOpenDropdown] = useState<OpenDropdownKey>(null);

  const toggleDropdown = (key: Exclude<OpenDropdownKey, null>) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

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
      <div className="relative z-20 border-t border-white/25 bg-white/15 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_auto] md:items-center md:gap-0">
          <FilterDropdown
            label="Zone"
            value={filters.zone}
            options={ZONE_OPTIONS}
            icon={<MapPin className="h-3.5 w-3.5" />}
            open={openDropdown === 'zone'}
            onToggle={() => toggleDropdown('zone')}
            onClose={() => setOpenDropdown(null)}
            onChange={(zone) => onFilterChange({ zone })}
            className="md:border-r md:border-white/20 md:pr-5"
          />

          <FilterDropdown
            label="Best time"
            value={filters.bestTime}
            options={TIME_OPTIONS}
            icon={<Clock className="h-3.5 w-3.5" />}
            open={openDropdown === 'time'}
            onToggle={() => toggleDropdown('time')}
            onClose={() => setOpenDropdown(null)}
            onChange={(bestTime) => onFilterChange({ bestTime })}
            className="md:border-r md:border-white/20 md:px-5"
          />

          <FilterDropdown
            label="Vibe"
            value={filters.vibe}
            options={VIBE_OPTIONS}
            icon={<Sparkles className="h-3.5 w-3.5" />}
            open={openDropdown === 'vibe'}
            onToggle={() => toggleDropdown('vibe')}
            onClose={() => setOpenDropdown(null)}
            onChange={(vibe) => onFilterChange({ vibe })}
            className="md:border-r md:border-white/20 md:px-5"
          />

          <FilterDropdown
            label="Transpo"
            value={filters.transpo}
            options={TRANSPO_OPTIONS}
            icon={<Bike className="h-3.5 w-3.5" />}
            open={openDropdown === 'transpo'}
            onToggle={() => toggleDropdown('transpo')}
            onClose={() => setOpenDropdown(null)}
            onChange={(transpo) => onFilterChange({ transpo })}
            className="md:px-5"
          />

          {/* CTA */}
          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              onApply();
            }}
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