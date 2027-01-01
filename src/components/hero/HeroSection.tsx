import { useEffect, useState } from 'react';
import {
  Bike,
  Clock,
  MapPin,
  SlidersHorizontal,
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
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<OpenDropdownKey>(null);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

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
  const extraFilterCount =
    (filters.bestTime !== 'all' ? 1 : 0) + (filters.transpo !== 'all' ? 1 : 0);

  if (!activeSlide) return null;

  return (
    <section
      aria-label="Explore Cebu Sidequest"
      className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0f2421] shadow-[0_24px_60px_-24px_rgba(17,28,26,0.22)] sm:min-h-[520px] lg:min-h-[560px]"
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

      {/* Directional contrast scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b1917]/74 via-[#0b1917]/32 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1917]/76 via-transparent to-[#0b1917]/28"
      />

      {/* Photo credit */}
      <span className="pointer-events-none absolute right-5 top-4 z-10 hidden font-mono text-[10px] text-white/65 sm:block">
        Photo: {activeSlide.credit}
      </span>

      {/* Main hero content */}
      <div className="relative z-10 flex flex-1 flex-col justify-end gap-6 px-5 pb-6 pt-10 sm:px-9 sm:pb-7 lg:pt-12">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-2.5 font-mono text-[11px] tracking-[0.14em] text-white/80 uppercase">
              {activeSlide.eyebrow} · {activeSlide.locationLabel}
            </p>
            <h1 className="font-serif text-4xl font-normal leading-[1.03] tracking-[-0.02em] text-white sm:text-6xl lg:text-[68px]">
              {activeSlide.title}
            </h1>
            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-white/90 sm:text-[15px]">
              {activeSlide.subtitle}
            </p>
          </div>

          {nextSlide && (
            <button
              type="button"
              onClick={() => setActiveIndex(nextIndex)}
              aria-label={`Preview next highlight: ${nextSlide.locationLabel}`}
              className="group relative hidden aspect-[16/10] w-[208px] shrink-0 overflow-hidden rounded-2xl border border-white/30 shadow-xl transition hover:scale-[1.02] lg:block cursor-pointer"
            >
              <img
                src={nextSlide.image}
                alt={nextSlide.locationLabel}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <span className="absolute bottom-2 left-3 right-3 truncate text-left font-mono text-[10px] tracking-[0.06em] text-white/95 uppercase">
                Next · {nextSlide.locationLabel}
              </span>
            </button>
          )}
        </div>

        {/* Slim single-row category pills */}
        <div
          aria-label="Browse by category"
          className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 snap-x"
        >
          {categoryRows.map((row) => {
            const isSelected = filters.category === row.category;
            return (
              <button
                key={row.category}
                type="button"
                onClick={() => onSelectCategory(row.category)}
                className={`inline-flex shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md transition cursor-pointer ${
                  isSelected
                    ? 'border-white bg-white text-[var(--ink-primary)]'
                    : 'border-white/28 bg-white/14 text-white hover:bg-white/24'
                }`}
              >
                <span>{row.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isSelected ? 'text-[var(--accent-primary)]' : 'text-white/75'
                  }`}
                >
                  {row.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Streamlined bottom frosted-glass dock: Zone + Vibe + More filters + CTA */}
      <div className="relative z-20 border-t border-white/25 bg-white/15 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:items-center lg:gap-0">
          <FilterDropdown
            label="Zone"
            value={filters.zone}
            options={ZONE_OPTIONS}
            icon={<MapPin className="h-3.5 w-3.5" />}
            open={openDropdown === 'zone'}
            onToggle={() => toggleDropdown('zone')}
            onClose={() => setOpenDropdown(null)}
            onChange={(zone) => onFilterChange({ zone })}
            className="lg:border-r lg:border-white/20 lg:pr-5"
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
            className="lg:border-r lg:border-white/20 lg:px-5"
          />

          <button
            type="button"
            onClick={() => setShowMoreFilters((prev) => !prev)}
            aria-expanded={showMoreFilters}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/12 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/22 sm:col-span-1 lg:ml-4 whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            More filters
            {extraFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 font-mono text-[10px] font-semibold text-[var(--ink-primary)]">
                {extraFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              onApply();
            }}
            className="min-h-[44px] rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[var(--ink-primary)] shadow-sm transition hover:bg-[#eef3f1] lg:ml-3 whitespace-nowrap cursor-pointer"
          >
            Find my sidequest
          </button>
        </div>

        {showMoreFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-white/20 pt-3 sm:grid-cols-2">
            <FilterDropdown
              label="Best time"
              value={filters.bestTime}
              options={TIME_OPTIONS}
              icon={<Clock className="h-3.5 w-3.5" />}
              open={openDropdown === 'time'}
              onToggle={() => toggleDropdown('time')}
              onClose={() => setOpenDropdown(null)}
              onChange={(bestTime) => onFilterChange({ bestTime })}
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
            />
          </div>
        )}
      </div>
    </section>
  );
}
