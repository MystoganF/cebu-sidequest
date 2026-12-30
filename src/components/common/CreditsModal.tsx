import { useEffect, useMemo } from 'react';
import { ExternalLink, Scale, X } from 'lucide-react';
import { enrichedSpots } from '@/data/enrichedSpots';
import { heroSlides } from '@/data/spots/heroSlides';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

const DATA_SOURCES = [
  {
    name: 'Open-Meteo Weather, Marine & Elevation APIs',
    license: 'CC BY 4.0',
    href: 'https://open-meteo.com/',
    note: 'Live rain/wave data (30-min grid cache) and build-time 90m elevation.',
  },
  {
    name: 'OpenStreetMap & Overpass API',
    license: 'ODbL 1.0',
    href: 'https://www.openstreetmap.org/copyright',
    note: 'Nearby fuel, ATM, pharmacy, clinic, and convenience store pins.',
  },
  {
    name: 'OpenFreeMap & MapLibre GL',
    license: 'OpenFreeMap / BSD',
    href: 'https://openfreemap.org/',
    note: 'Interactive vector basemap tiles (Phase 2 map view).',
  },
  {
    name: 'OpenRouteService',
    license: 'ORS API Terms',
    href: 'https://openrouteservice.org/',
    note: 'Planned driving time/distance proxy with Haversine fallback.',
  },
  {
    name: 'Nager.Date Public Holidays API',
    license: 'MIT / Open Data',
    href: 'https://nagerholidays.com/',
    note: '2027 Philippine & Cebu holiday calendar cache.',
  },
] as const;

export function CreditsModal({ open, onClose }: CreditsModalProps) {
  const localCredits = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{ path: string; label: string; credit: string }> = [];

    for (const slide of heroSlides) {
      if (seen.has(slide.image)) continue;
      seen.add(slide.image);
      items.push({ path: slide.image, label: slide.locationLabel, credit: slide.credit });
    }

    for (const spot of enrichedSpots) {
      if (!spot.localImage || seen.has(spot.localImage)) continue;
      seen.add(spot.localImage);
      items.push({
        path: spot.localImage,
        label: spot.name,
        credit: spot.photoCredit ?? 'Curated asset',
      });
    }

    return items;
  }, []);

  const wikiCredits = useMemo(
    () => enrichedSpots.filter((spot) => !spot.localImage && Boolean(spot.wikiImage)),
    []
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-modal-title"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Scale className="h-3.5 w-3.5" />
              Attribution
            </p>
            <h2
              id="credits-modal-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Credits & Data Sources
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-6 text-xs">
          <section>
            <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
              Data & Mapping Services
            </h3>
            <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-white px-4">
              {DATA_SOURCES.map((source) => (
                <li key={source.name} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
                    >
                      {source.name}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="font-mono text-[10px] text-[var(--accent-primary)]">
                      {source.license}
                    </span>
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[var(--ink-muted)]">{source.note}</p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
              Homepage Curated Photos (Resized & Converted to WebP)
            </h3>
            <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-white px-4">
              {localCredits.map((item) => (
                <li key={item.path} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="font-medium text-[var(--ink-primary)]">{item.label}</span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">{item.credit}</span>
                </li>
              ))}
            </ul>
          </section>

          {wikiCredits.length > 0 && (
            <section>
              <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Directory Wikimedia Commons / Wikipedia Photos
              </h3>
              <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-white px-4">
                {wikiCredits.map((spot) => {
                  const img = spot.wikiImage;
                  if (!img) return null;
                  return (
                    <li key={spot.id} className="py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[var(--ink-primary)]">{spot.name}</span>
                        <a
                          href={img.sourcePage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-primary)] hover:underline"
                        >
                          Source
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                        {img.artist} · {img.license}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}