import { useMemo, useState } from 'react';
import {
  Compass,
  ExternalLink,
  MapPin,
  Mountain,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  enrichedSpots,
  getEnrichedHighlightSpots,
  getEnrichedSpotById,
  resolveSpotImage,
} from '@/data/enrichedSpots';
import { heroSlides } from './data/spots/heroSlides';
import {
  BUDGET_LABELS,
  DEFAULT_FILTERS,
  TRANSPO_LABELS,
  ZONE_LABELS,
  buildHeroCategoryRows,
  matchSpots,
  type MatcherFilters,
} from '@/lib/matcher';
import { HeroSection } from '@/components/hero/HeroSection';
import { HighlightsSection } from '@/components/highlights/HighlightsSection';
import type { EnrichedLaagSpot, SpotCategory } from '@/types/spot';

export default function App() {
  const [filters, setFilters] = useState<MatcherFilters>(DEFAULT_FILTERS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<EnrichedLaagSpot | null>(null);

  const highlightSpots = useMemo(() => getEnrichedHighlightSpots(), []);
  const categoryRows = useMemo(() => buildHeroCategoryRows(enrichedSpots), []);
  const matchedSpots = useMemo(
    () => matchSpots(enrichedSpots, filters),
    [filters]
  );

  const hasActiveFilters =
    filters.zone !== 'all' ||
    filters.bestTime !== 'all' ||
    filters.vibe !== 'all' ||
    filters.transpo !== 'all' ||
    filters.category !== 'all' ||
    filters.query.trim().length > 0;

  const scrollToDirectory = () => {
    document
      .getElementById('directory')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFilterChange = (patch: Partial<MatcherFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectCategory = (category: SpotCategory) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? 'all' : category,
    }));
    scrollToDirectory();
  };

  const handleOpenSpotById = (spotId: string) => {
    const found = getEnrichedSpotById(spotId);
    if (found) setSelectedSpot(found);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-frame)] p-3 sm:p-5 lg:p-6">
      <main className="mx-auto max-w-[1400px] space-y-5 sm:space-y-6">
        <HeroSection
          slides={heroSlides}
          categoryRows={categoryRows}
          filters={filters}
          onFilterChange={handleFilterChange}
          onApply={scrollToDirectory}
          onSelectCategory={handleSelectCategory}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSpot={handleOpenSpotById}
        />

        <HighlightsSection
          spots={highlightSpots}
          searchQuery={filters.query}
          onSearchQueryChange={(query) => handleFilterChange({ query })}
          onSearchSubmit={scrollToDirectory}
          onSelectSpot={setSelectedSpot}
        />

        {/* Lightweight directory preview — upgraded to full Photo/Field-Guide cards + Drawer next */}
        <section
          id="directory"
          aria-label="Cebu directory preview"
          className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div>
              <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                Directory · Option A Local Matcher
              </p>
              <h2 className="mt-1 font-serif text-3xl text-[var(--ink-primary)] sm:text-4xl">
                {matchedSpots.length} spot{matchedSpots.length === 1 ? '' : 's'}{' '}
                matched
              </h2>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          {matchedSpots.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
              No Cebu spots matched that filter combo yet. Try resetting a filter
              or searching a broader keyword like <em>beach</em>, <em>sunset</em>,
              or <em>Busay</em>.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matchedSpots.map((spot) => {
                const resolved = resolveSpotImage(spot);
                return (
                  <article
                    key={spot.id}
                    onClick={() => setSelectedSpot(spot)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white transition hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    {resolved ? (
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-frame)]">
                        <img
                          src={resolved.src}
                          alt={spot.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[16/10] w-full items-end justify-between bg-gradient-to-br from-[#e7efec] to-[#d6e4df] p-4">
                        <Compass className="h-6 w-6 text-[var(--accent-primary)]" />
                        <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                          {spot.coords.lat.toFixed(3)}°N ·{' '}
                          {spot.coords.lng.toFixed(3)}°E
                        </span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                          {ZONE_LABELS[spot.zone]} · {spot.municipality}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-[var(--ink-primary)]">
                          {spot.name}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                          {spot.highlights[0]}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)]/70 pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        <span>{BUDGET_LABELS[spot.budgetTier]}</span>
                        <span>·</span>
                        <span>{TRANSPO_LABELS[spot.transpoAccess[0]]}</span>
                        {spot.elevationM !== undefined && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Mountain className="h-3 w-3" />
                              {spot.elevationM} m
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-2 font-mono text-[11px] text-[var(--ink-muted)]">
          <span>Cebu Sidequest · Field Guide Preview</span>
          <span>
            Data: Wikimedia Commons · Open-Meteo (CC BY 4.0) · OpenStreetMap (ODbL)
          </span>
        </footer>
      </main>

      {/* Simple navigation drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-xs flex-col justify-between bg-[var(--bg-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.14em] text-[var(--ink-primary)] uppercase">
                  Cebu Sidequest
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              <nav className="mt-8 space-y-2 text-sm font-medium text-[var(--ink-primary)]">
                <a
                  href="#highlights"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  Featured Highlights
                </a>
                <a
                  href="#directory"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 hover:bg-[var(--bg-frame)]"
                >
                  All 50 Cebu Spots
                </a>
              </nav>
            </div>
            <p className="font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
              Next modules: live weather + suncalc drawer, MapLibre + route lines,
              Poster export, Passport stamps, and Option B AI proxy.
            </p>
          </div>
        </div>
      )}

      {/* Minimal quick preview modal — replaced by full SpotDetailDrawer next */}
      {selectedSpot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedSpot(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] text-[var(--accent-primary)] uppercase">
                  {ZONE_LABELS[selectedSpot.zone]} · {selectedSpot.municipality}
                </p>
                <h3 className="mt-1 font-serif text-3xl text-[var(--ink-primary)]">
                  {selectedSpot.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpot(null)}
                aria-label="Close spot details"
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <p className="mt-3 text-sm text-[var(--ink-muted)]">
              {selectedSpot.budgetNote}
            </p>
            {selectedSpot.roadNote && (
              <p className="mt-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-muted)]">
                <strong>Road note:</strong> {selectedSpot.roadNote}
              </p>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
                <MapPin className="h-3.5 w-3.5" />
                {selectedSpot.coords.lat.toFixed(4)},{' '}
                {selectedSpot.coords.lng.toFixed(4)}
              </span>
              <a
                href={selectedSpot.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)]"
              >
                Open Maps
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}