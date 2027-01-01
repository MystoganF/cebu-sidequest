import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Route,
} from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AdSlot } from '@/components/common/AdSlot';
import { ADSENSE_SLOTS } from '@/config/site';
import { getEnrichedSpotById } from '@/data/enrichedSpots';
import { allGuides, getGuideBySlug } from '@/data/guides';
import { BUDGET_LABELS, ZONE_LABELS } from '@/lib/matcher';
import {
  buildGuideExportPlan,
  buildGuideWaypoints,
} from '@/lib/routing/guideRoute';
import {
  buildEstimatePlanRoute,
  buildOsmDirectionsUrl,
  computePlanRoute,
  formatPlanDuration,
  type PlanRouteResult,
} from '@/lib/routing/planRoute';
import {
  buildGeoJsonFromPlan,
  buildGpxFromPlan,
  sanitizeExportFilename,
  triggerPrintPlanPdf,
  triggerTextDownload,
} from '@/lib/export/planExport';
import { applyDocumentMeta } from '@/lib/seo/meta';
import { NotFoundPage } from './StaticPages';

const LazyRoutePreviewMap = lazy(() =>
  import('@/components/map/RoutePreviewMap').then((m) => ({
    default: m.RoutePreviewMap,
  }))
);

export function GuideArticlePage() {
  const { slug } = useParams();
  const guide = slug ? getGuideBySlug(slug) : undefined;
  const [hydrated, setHydrated] = useState(false);
  const [routeState, setRouteState] = useState<{
    slug: string;
    route: PlanRouteResult | null;
  }>({ slug: '', route: null });
  const [routeLoading, setRouteLoading] = useState(false);

  const waypoints = useMemo(
    () => (guide ? buildGuideWaypoints(guide) : []),
    [guide]
  );

  useEffect(() => {
    queueMicrotask(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!guide) return;
    applyDocumentMeta({
      title: guide.shortTitle,
      description: guide.excerpt,
      path: `/guides/${guide.slug}`,
      ogType: 'article',
    });
  }, [guide]);

  useEffect(() => {
    if (!guide || waypoints.length < 2) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setRouteLoading(true);
    });
    computePlanRoute(waypoints)
      .then((computed) => {
        if (active) setRouteState({ slug: guide.slug, route: computed });
      })
      .catch(() => {
        if (active) {
          setRouteState({
            slug: guide.slug,
            route: buildEstimatePlanRoute(waypoints),
          });
        }
      })
      .finally(() => {
        if (active) setRouteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [guide, waypoints]);

  const estimatePreview = useMemo(
    () => (waypoints.length >= 2 ? buildEstimatePlanRoute(waypoints) : null),
    [waypoints]
  );

  if (!guide) {
    return <NotFoundPage />;
  }

  const activeRoute =
    routeState.slug === guide.slug && routeState.route
      ? routeState.route
      : estimatePreview;

  const originWp = waypoints[0];
  const lastWp = waypoints[waypoints.length - 1];
  const osmDirectUrl =
    originWp && lastWp && waypoints.length >= 2
      ? buildOsmDirectionsUrl(originWp.point, lastWp.point)
      : null;

  const resolveRoadRoute = async (): Promise<PlanRouteResult | null> => {
    if (waypoints.length < 2) return null;
    if (routeState.slug === guide.slug && routeState.route) {
      return routeState.route;
    }
    setRouteLoading(true);
    try {
      const computed = await computePlanRoute(waypoints);
      setRouteState({ slug: guide.slug, route: computed });
      return computed;
    } catch {
      const fallback = buildEstimatePlanRoute(waypoints);
      setRouteState({ slug: guide.slug, route: fallback });
      return fallback;
    } finally {
      setRouteLoading(false);
    }
  };

  const handleDownloadExport = async (kind: 'gpx' | 'geojson' | 'pdf') => {
    const resolved = await resolveRoadRoute();
    if (!resolved) return;
    const exportPlan = buildGuideExportPlan(guide, waypoints);
    if (kind === 'pdf') {
      triggerPrintPlanPdf(exportPlan, resolved);
      return;
    }
    const filenameBase = sanitizeExportFilename(guide.shortTitle);
    if (kind === 'gpx') {
      triggerTextDownload(
        buildGpxFromPlan(exportPlan, resolved),
        `${filenameBase}.gpx`,
        'application/gpx+xml;charset=utf-8'
      );
      return;
    }
    triggerTextDownload(
      buildGeoJsonFromPlan(exportPlan, resolved),
      `${filenameBase}.geojson`,
      'application/geo+json;charset=utf-8'
    );
  };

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

          {/* OpenStreetMap Route based on displayed guide hub & stops */}
          {waypoints.length >= 2 && activeRoute && (
            <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--accent-primary)] uppercase">
                    <Route className="h-3.5 w-3.5" />
                    OpenStreetMap Route
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    ~{activeRoute.totalDistanceKm.toFixed(1)} km · ~{formatPlanDuration(activeRoute.totalDurationMin)} ·{' '}
                    {activeRoute.provider === 'ors'
                      ? 'OSM road route'
                      : 'Straight-line stop order · Use Open in OSM or GPX for actual road turns'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void resolveRoadRoute()}
                    disabled={routeLoading}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                  >
                    {routeLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                    ) : (
                      <Route className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    )}
                    {routeState.slug === guide.slug && routeState.route?.provider === 'ors'
                      ? 'Road ETA ready'
                      : 'Calculate road ETA'}
                  </button>

                  {osmDirectUrl && (
                    <a
                      href={osmDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[var(--accent-primary)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in OSM
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDownloadExport('pdf')}
                    disabled={routeLoading}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-3 w-3 text-[var(--accent-primary)]" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadExport('gpx')}
                    disabled={routeLoading}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-3 w-3 text-[var(--accent-primary)]" />
                    GPX
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadExport('geojson')}
                    disabled={routeLoading}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-mono text-[10px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-3 w-3 text-[var(--accent-primary)]" />
                    GeoJSON
                  </button>
                </div>
              </div>

              <ol className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)]/70 pt-3 text-[11px]">
                {waypoints.map((wp, idx) => (
                  <li key={`${wp.label}-${wp.order}`} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <span className="text-[var(--ink-muted)]">→</span>}
                    {wp.spotId ? (
                      <Link
                        to={`/spot/${wp.spotId}`}
                        className="rounded-full bg-[var(--bg-frame)] px-2.5 py-0.5 font-medium text-[var(--ink-primary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
                      >
                        {wp.order}. {wp.label}
                      </Link>
                    ) : (
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-primary)]">
                        Start: {wp.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>

              {/* Interactive Route Map */}
              <div className="mt-3.5">
                {hydrated ? (
                  <Suspense
                    fallback={
                      <div className="flex h-[260px] w-full animate-pulse items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#dde6e3] font-mono text-xs text-[var(--ink-muted)] sm:h-[320px]">
                        Loading route map...
                      </div>
                    }
                  >
                    <LazyRoutePreviewMap route={activeRoute} />
                  </Suspense>
                ) : (
                  <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#dde6e3] font-mono text-xs text-[var(--ink-muted)] sm:h-[320px]">
                    Loading route map...
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Jump-link TOC pills for longer guides */}
          {guide.sections.length >= 3 && (
            <nav aria-label="Article sections" className="mt-5 flex flex-wrap gap-1.5">
              {guide.sections.map((section, idx) => (
                <a
                  key={section.heading}
                  href={`#guide-sec-${idx}`}
                  className="rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1 font-mono text-[10px] text-[var(--ink-muted)] transition hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]"
                >
                  {idx + 1}. {section.heading.split(':')[0]}
                </a>
              ))}
            </nav>
          )}
        </header>

        {/* Article Sections */}
        <div className="mt-8 space-y-8">
          {guide.sections.map((section, idx) => {
            const isComparison =
              /vs\.|comparison|compare/i.test(section.heading) &&
              section.paragraphs.length >= 2;
            return (
              <section key={section.heading} id={`guide-sec-${idx}`} className="scroll-mt-20">
                <h2 className="font-serif text-3xl leading-tight text-[var(--ink-primary)]">
                  {section.heading}
                </h2>
                {isComparison ? (
                  <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-white">
                    <table className="w-full min-w-[420px] border-collapse text-left text-xs leading-relaxed">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                          <th className="px-4 py-2.5">Option</th>
                          <th className="px-4 py-2.5">Practical Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]/70">
                        {section.paragraphs.map((para) => {
                          const firstSentence = para.split(/\.\s+/)[0] ?? para;
                          const label =
                            firstSentence.length <= 48
                              ? firstSentence
                              : `${firstSentence.slice(0, 44)}...`;
                          return (
                            <tr key={para}>
                              <td className="w-40 px-4 py-3 align-top font-semibold text-[var(--ink-primary)]">
                                {label}
                              </td>
                              <td className="px-4 py-3 text-[var(--ink-primary)]/90">
                                {para}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--ink-primary)]/90">
                    {section.paragraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                )}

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
            );
          })}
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
