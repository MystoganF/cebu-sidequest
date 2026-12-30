import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
} from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AdSlot } from '@/components/common/AdSlot';
import { ADSENSE_SLOTS } from '@/config/site';
import { getEnrichedSpotById } from '@/data/enrichedSpots';
import { allGuides, getGuideBySlug } from '@/data/guides';
import { BUDGET_LABELS, ZONE_LABELS } from '@/lib/matcher';
import { applyDocumentMeta } from '@/lib/seo/meta';
import { NotFoundPage } from './StaticPages';

export function GuideArticlePage() {
  const { slug } = useParams();
  const guide = slug ? getGuideBySlug(slug) : undefined;

  useEffect(() => {
    if (!guide) return;
    applyDocumentMeta({
      title: guide.shortTitle,
      description: guide.excerpt,
      path: `/guides/${guide.slug}`,
      ogType: 'article',
    });
  }, [guide]);

  if (!guide) {
    return <NotFoundPage />;
  }

  const relatedGuides = allGuides
    .filter((g) => g.slug !== guide.slug)
    .filter((g) => g.zones.some((z) => guide.zones.includes(z)))
    .slice(0, 3);

  return (
    <SiteLayout maxWidthClass="max-w-[920px]">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
        <Link to="/guides" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)]">
          <ArrowLeft className="h-3 w-3" />
          All Guides
        </Link>
        <span>/</span>
        <span className="text-[var(--ink-primary)]">{guide.shortTitle}</span>
      </nav>

      <article className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <header className="border-b border-[var(--border-subtle)] pb-6">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            {guide.category}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.08] text-[var(--ink-primary)] sm:text-5xl">
            {guide.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
            {guide.excerpt}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[10px] text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              {guide.readTimeMin} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Updated {guide.updatedDate} · Verified {guide.lastVerified}
            </span>
          </div>

          {/* Quick Facts */}
          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {guide.quickFacts.map((fact) => (
              <div
                key={fact.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-white p-3"
              >
                <p className="font-mono text-[9px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  {fact.label}
                </p>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {fact.value}
                </p>
              </div>
            ))}
          </div>
        </header>

        {/* Article Sections */}
        <div className="mt-8 space-y-8">
          {guide.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-serif text-3xl leading-tight text-[var(--ink-primary)]">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--ink-primary)]/90">
                {section.paragraphs.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 text-sm leading-relaxed text-[var(--ink-primary)]/90">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.spotLinks && section.spotLinks.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {section.spotLinks.map((item) => {
                    const spot = getEnrichedSpotById(item.spotId);
                    if (!spot) return null;
                    return (
                      <Link
                        key={item.spotId}
                        to={`/spot/${spot.id}`}
                        className="rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 transition hover:border-[var(--accent-primary)]"
                      >
                        <p className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-primary)] uppercase">
                          <MapPin className="h-3 w-3" />
                          {ZONE_LABELS[spot.zone]} · {BUDGET_LABELS[spot.budgetTier]}
                        </p>
                        <h3 className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                          {spot.name}
                        </h3>
                        <p className="mt-1 text-xs leading-snug text-[var(--ink-muted)]">
                          {item.note}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Zone links */}
        <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
          <p className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
            Zones covered in this guide
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {guide.zones.map((z) => (
              <Link
                key={z}
                to={`/zone/${z}`}
                className="rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 font-mono text-[11px] text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {ZONE_LABELS[z]}
              </Link>
            ))}
          </div>
        </div>

        <p className="mt-6 rounded-xl bg-[var(--bg-frame)] px-4 py-3 font-mono text-[10px] leading-relaxed text-[var(--ink-muted)]">
          Field-guide note: Exact fares, ferry schedules, and entrance fees change frequently across Cebu. Treat budget ranges here as planning guidance and verify locally before departure.
        </p>
      </article>

      <AdSlot
        slotId={ADSENSE_SLOTS.guide}
        format="auto"
        minHeightClass="min-h-[120px]"
        className="mt-6"
      />

      {relatedGuides.length > 0 && (
        <section className="mt-6 rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <h2 className="font-serif text-3xl text-[var(--ink-primary)]">
            Continue Reading
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                to={`/guides/${rel.slug}`}
                className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 transition hover:border-[var(--accent-primary)]"
              >
                <p className="font-mono text-[10px] text-[var(--accent-primary)] uppercase">
                  {rel.category} · {rel.readTimeMin} min
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {rel.shortTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {rel.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </SiteLayout>
  );
}
