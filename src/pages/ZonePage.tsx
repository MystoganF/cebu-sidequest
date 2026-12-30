import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Mountain,
  Route,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AdSlot } from '@/components/common/AdSlot';
import { ADSENSE_SLOTS } from '@/config/site';
import { enrichedSpots, resolveSpotImage } from '@/data/enrichedSpots';
import { getGuideBySlug } from '@/data/guides';
import {
  ALL_ZONE_SLUGS,
  ZONE_PAGE_META,
} from '@/data/zones/zoneMeta';
import {
  BUDGET_LABELS,
  TRANSPO_LABELS,
} from '@/lib/matcher';
import { applyDocumentMeta } from '@/lib/seo/meta';
import { NotFoundPage } from './StaticPages';
import type { CebuZone } from '@/types/spot';

function isCebuZone(raw: string | undefined): raw is CebuZone {
  return Boolean(raw && ALL_ZONE_SLUGS.includes(raw as CebuZone));
}

export function ZonePage() {
  const { slug } = useParams();
  const validZone = isCebuZone(slug) ? slug : null;
  const meta = validZone ? ZONE_PAGE_META[validZone] : null;

  const zoneSpots = useMemo(
    () => (validZone ? enrichedSpots.filter((s) => s.zone === validZone) : []),
    [validZone]
  );

  const relatedGuides = useMemo(
    () =>
      meta
        ? meta.relatedGuideSlugs
            .map((gSlug) => getGuideBySlug(gSlug))
            .filter((g): g is NonNullable<typeof g> => Boolean(g))
        : [],
    [meta]
  );

  useEffect(() => {
    if (!meta) return;
    applyDocumentMeta({
      title: `${meta.title} Travel Guide & Spots`,
      description: `${meta.tagline} Explore ${zoneSpots.length} curated spots, transit tips, and budget notes in ${meta.title}.`,
      path: `/zone/${meta.slug}`,
    });
  }, [meta, zoneSpots.length]);

  if (!meta) {
    return <NotFoundPage />;
  }

  const budgetBreakdown = {
    free: zoneSpots.filter((s) => s.budgetTier === 'free').length,
    budget: zoneSpots.filter((s) => s.budgetTier === 'budget').length,
    mid: zoneSpots.filter((s) => s.budgetTier === 'mid').length,
    splurge: zoneSpots.filter((s) => s.budgetTier === 'splurge').length,
  };

  return (
    <SiteLayout>
      {/* Zone Switcher Pills */}
      <nav aria-label="Cebu zones" className="no-scrollbar mb-5 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 snap-x md:flex-wrap md:overflow-visible">
        {ALL_ZONE_SLUGS.map((zSlug) => (
          <Link
            key={zSlug}
            to={`/zone/${zSlug}`}
            className={`shrink-0 snap-start rounded-full px-3.5 py-2 font-mono text-[11px] transition ${
              zSlug === meta.slug
                ? 'bg-[var(--ink-primary)] text-white'
                : 'border border-[var(--border-subtle)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {ZONE_PAGE_META[zSlug].title}
          </Link>
        ))}
      </nav>

      {/* Hero Header */}
      <article className="space-y-6">
        <header className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
            <Compass className="h-3.5 w-3.5" />
            Cebu Zone Guide · {zoneSpots.length} Curated Spot
            {zoneSpots.length === 1 ? '' : 's'}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
            {meta.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
            {meta.tagline}
          </p>

          <div className="mt-5 space-y-3 text-sm leading-relaxed text-[var(--ink-primary)]/90">
            {meta.intro.map((para) => (
              <p key={para} className="max-w-3xl">
                {para}
              </p>
            ))}
          </div>

          {/* Practical Summary Grid */}
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                <Route className="h-3.5 w-3.5" />
                Transit
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                {meta.transitOverview}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                <Wallet className="h-3.5 w-3.5" />
                Budget Mix
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                {meta.budgetSummary}
              </p>
              <p className="mt-2 font-mono text-[10px] text-[var(--ink-primary)]">
                {budgetBreakdown.free} free · {budgetBreakdown.budget} budget · {budgetBreakdown.mid} mid · {budgetBreakdown.splurge} splurge
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                <Clock className="h-3.5 w-3.5" />
                Best Window
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                {meta.bestWindow}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-[var(--accent-sun)] uppercase">
                <ShieldAlert className="h-3.5 w-3.5" />
                Safety Note
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                {meta.roadSafetyTip}
              </p>
            </div>
          </div>
        </header>

        {/* Spot Cards Grid */}
        <section className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <h2 className="font-serif text-3xl text-[var(--ink-primary)]">
              Spots in {meta.title}
            </h2>
            <Link
              to={`/?zone=${meta.slug}`}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open on interactive map
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {zoneSpots.map((spot) => {
              const resolved = resolveSpotImage(spot);
              return (
                <Link
                  key={spot.id}
                  to={`/spot/${spot.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white transition hover:border-[var(--accent-primary)]"
                >
                  {resolved ? (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-frame)]">
                      <img
                        src={resolved.src}
                        alt={spot.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] w-full flex-col justify-between bg-gradient-to-br from-[#e7efec] to-[#d4e3de] p-4">
                      <Compass className="h-6 w-6 text-[var(--accent-primary)]" />
                      <span className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                        {spot.coords.lat.toFixed(2)}°N · {spot.coords.lng.toFixed(2)}°E
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                        {spot.municipality}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                        {spot.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {spot.highlights[0]}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-3 font-mono text-[10px] text-[var(--ink-muted)]">
                      <span>
                        {BUDGET_LABELS[spot.budgetTier]} · {TRANSPO_LABELS[spot.transpoAccess[0]]}
                      </span>
                      {spot.elevationM !== undefined && (
                        <span className="inline-flex items-center gap-0.5">
                          <Mountain className="h-3 w-3" />
                          {spot.elevationM} m
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <AdSlot
          slotId={ADSENSE_SLOTS.detail}
          format="horizontal"
          minHeightClass="min-h-[100px]"
        />

        {/* Related Guides */}
        {relatedGuides.length > 0 && (
          <section className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <h2 className="inline-flex items-center gap-2 font-serif text-3xl text-[var(--ink-primary)]">
              <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" />
              Related Travel Guides
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {relatedGuides.map((guide) => (
                <Link
                  key={guide.slug}
                  to={`/guides/${guide.slug}`}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 transition hover:border-[var(--accent-primary)]"
                >
                  <p className="font-mono text-[10px] text-[var(--accent-primary)] uppercase">
                    {guide.category} · {guide.readTimeMin} min read
                  </p>
                  <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                    {guide.shortTitle}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {guide.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </SiteLayout>
  );
}
