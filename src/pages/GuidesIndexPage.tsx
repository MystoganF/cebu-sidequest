import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { allGuides, type TravelGuide } from '@/data/guides';
import { allSpots } from '@/data/spots';
import { applyDocumentMeta } from '@/lib/seo/meta';

const CATEGORIES: ReadonlyArray<TravelGuide['category'] | 'All'> = [
  'All',
  'Routes & Transit',
  'Islands & Ferries',
  'Budgets & Planning',
  'Seasonal & Safety',
];

export function GuidesIndexPage() {
  const [selectedCategory, setSelectedCategory] = useState<
    TravelGuide['category'] | 'All'
  >('All');

  useEffect(() => {
    applyDocumentMeta({
      title: 'Cebu Travel Guides — Transit, Ferries, Budgets & Safety',
      description:
        'Original, field-tested Cebu travel guides covering IT Park to Busay commutes, South Cebu buses, Bantayan vs. Malapascua ferries, budgets, and safety.',
      path: '/guides',
    });
  }, []);

  const visibleGuides =
    selectedCategory === 'All'
      ? allGuides
      : allGuides.filter((g) => g.category === selectedCategory);

  return (
    <SiteLayout>
      <header className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <BookOpen className="h-3.5 w-3.5" />
          Editorial Field Guides · {allGuides.length} Articles
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
          Practical Cebu Travel Guides
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
          Concrete route planning, bus vs. motorcycle notes, ferry port comparisons, and weather-aware pacing grounded in our {allSpots.length} curated Cebu stops.
        </p>

        <div className="no-scrollbar mt-5 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 snap-x md:flex-wrap md:overflow-visible" role="group" aria-label="Filter guides">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={`shrink-0 snap-start rounded-full px-3.5 py-2 font-mono text-[11px] transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'border border-[var(--border-subtle)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleGuides.map((guide) => (
          <Link
            key={guide.slug}
            to={`/guides/${guide.slug}`}
            className="group flex flex-col justify-between rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition hover:border-[var(--accent-primary)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--accent-primary)] uppercase">
                <span>{guide.category}</span>
                <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                  <Clock className="h-3 w-3" />
                  {guide.readTimeMin} min
                </span>
              </div>
              <h2 className="mt-2 font-serif text-2xl leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                {guide.shortTitle}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                {guide.excerpt}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-[10px] text-[var(--ink-muted)]">
              <span>Verified {guide.lastVerified}</span>
              <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)]">
                Read guide
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ))}
      </section>
    </SiteLayout>
  );
}
