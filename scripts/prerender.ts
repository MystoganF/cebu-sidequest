import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';
import type { EnrichedLaagSpot } from '../src/types/spot';
import type { ResolvedSpotImage } from '../src/data/enrichedSpots';
import type { TravelGuide } from '../src/data/guides/types';
import type { ZonePageMeta } from '../src/data/zones/zoneMeta';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSR_DIR = path.join(ROOT_DIR, '.ssr-temp');

const SITE_NAME = 'Cebu Sidequest';
const SITE_URL = (
  process.env.VITE_SITE_URL?.trim() || 'https://cebusidequest.keanmaverickaaligue.workers.dev'
).replace(/\/+$/, '');
const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;
const ADSENSE_CLIENT_ID = (() => {
  const raw = process.env.VITE_ADSENSE_CLIENT_ID?.trim() ?? '';
  return ADSENSE_CLIENT_PATTERN.test(raw) ? raw : null;
})();

interface SsrModule {
  renderRoute: (url: string) => string;
  enrichedSpots: readonly EnrichedLaagSpot[];
  resolveSpotImage: (spot: EnrichedLaagSpot) => ResolvedSpotImage | null;
  allGuides: readonly TravelGuide[];
  ALL_ZONE_SLUGS: readonly string[];
  ZONE_PAGE_META: Record<string, ZonePageMeta>;
  BUDGET_LABELS: Record<string, string>;
  TRANSPO_LABELS: Record<string, string>;
  ZONE_LABELS: Record<string, string>;
}

interface RouteSpec {
  path: string;
  outFile: string;
  title: string;
  description: string;
  ogType: 'website' | 'article';
  ogImage?: string;
  includeInSitemap: boolean;
  priority: string;
  changefreq: string;
  lastmod?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildCanonical(routePath: string): string {
  if (routePath === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${routePath.replace(/\/+$/, '')}/`;
}

function toAbsoluteUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  return `${SITE_URL}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

function ensureSentence(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function clampMetaDescription(raw: string, maxLen = 158): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:!?-]+$/, '')}…`;
}

function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; url: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function latestIsoDate(dates: readonly string[], fallback: string): string {
  const valid = dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return valid[valid.length - 1] ?? fallback;
}

function buildRoutes(ssr: SsrModule): RouteSpec[] {
  const {
    enrichedSpots,
    resolveSpotImage,
    allGuides,
    ALL_ZONE_SLUGS,
    ZONE_PAGE_META,
    BUDGET_LABELS,
    TRANSPO_LABELS,
    ZONE_LABELS,
  } = ssr;

  const defaultOgImage = `${SITE_URL}/og-default.jpg`;
  const latestGuideDate = latestIsoDate(
    allGuides.map((g) => g.updatedDate),
    '2026-12-30'
  );
  const latestSpotDate = latestIsoDate(
    enrichedSpots.map((s) => `${s.lastVerified}-01`),
    '2026-12-01'
  );
  const latestSiteDate = latestIsoDate([latestGuideDate, latestSpotDate], '2026-12-30');

  const routes: RouteSpec[] = [
    {
      path: '/',
      outFile: path.join(DIST_DIR, 'index.html'),
      title: `${SITE_NAME} — Curated Cebu Guide & Trip Matcher`,
      description:
        `A curated, weather-aware field guide to ${enrichedSpots.length} Cebu spots, 7 zones, and practical travel guides—beaches, mountain ridges, cafes, waterfalls, and heritage stops.`,
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '1.0',
      changefreq: 'weekly',
      lastmod: latestSiteDate,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description:
          'Curated, weather-aware Cebu travel directory, interactive map, and practical guides.',
      },
    },
    {
      path: '/guides',
      outFile: path.join(DIST_DIR, 'guides', 'index.html'),
      title: `Cebu Travel Guides — Transit, Ferries, Budgets & Safety | ${SITE_NAME}`,
      description:
        'Original, field-tested Cebu travel guides covering IT Park to Busay commutes, South Cebu buses, Bantayan vs. Malapascua ferries, budgets, and safety.',
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: latestGuideDate,
    },
    {
      path: '/about',
      outFile: path.join(DIST_DIR, 'about', 'index.html'),
      title: `About ${SITE_NAME}`,
      description:
        `Who runs Cebu Sidequest, how we curate our ${enrichedSpots.length} Cebu spots across 7 zones, and how VERIFIED YYYY-MM notes are checked.`,
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.5',
      changefreq: 'monthly',
      lastmod: '2026-12-30',
    },
    {
      path: '/contact',
      outFile: path.join(DIST_DIR, 'contact', 'index.html'),
      title: `Contact ${SITE_NAME}`,
      description:
        'Get in touch for spot corrections, new Cebu recommendations, partnership inquiries, or technical feedback.',
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.5',
      changefreq: 'monthly',
      lastmod: '2026-12-30',
    },
    {
      path: '/privacy-policy',
      outFile: path.join(DIST_DIR, 'privacy-policy', 'index.html'),
      title: `Privacy Policy | ${SITE_NAME}`,
      description:
        'How Cebu Sidequest handles localStorage, weather and mapping APIs, AI trip planning requests, and third-party advertising cookies.',
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.3',
      changefreq: 'yearly',
      lastmod: '2027-01-01',
    },
    {
      path: '/terms',
      outFile: path.join(DIST_DIR, 'terms', 'index.html'),
      title: `Terms of Use | ${SITE_NAME}`,
      description:
        'Terms of use and travel disclaimer for Cebu Sidequest—road conditions, ferry schedules, weather, and entrance fees can change.',
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.3',
      changefreq: 'yearly',
      lastmod: '2026-12-30',
    },
  ];

  for (const slug of ALL_ZONE_SLUGS) {
    const meta = ZONE_PAGE_META[slug];
    if (!meta) continue;
    const zoneSpots = enrichedSpots.filter((s) => s.zone === slug);
    const zoneLastMod = latestIsoDate(
      zoneSpots.map((s) => `${s.lastVerified}-01`),
      '2026-12-01'
    );
    const zoneCanonical = buildCanonical(`/zone/${slug}`);
    routes.push({
      path: `/zone/${slug}`,
      outFile: path.join(DIST_DIR, 'zone', slug, 'index.html'),
      title: `${meta.title} Travel Guide & Spots | ${SITE_NAME}`,
      description: clampMetaDescription(
        `${meta.tagline} Explore ${zoneSpots.length} curated spots, transit tips, and budget notes in ${meta.title}.`
      ),
      ogType: 'website',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: zoneLastMod,
      jsonLd: buildBreadcrumbJsonLd([
        { name: 'Explorer', url: `${SITE_URL}/` },
        { name: meta.title, url: zoneCanonical },
      ]),
    });
  }

  for (const spot of enrichedSpots) {
    const canonical = buildCanonical(`/spot/${spot.id}`);
    const zoneCanonical = buildCanonical(`/zone/${spot.zone}`);
    const resolved = resolveSpotImage(spot);
    const realSpotImg = resolved?.src ? toAbsoluteUrl(resolved.src) : undefined;
    const primaryAccess = spot.transpoAccess[0]
      ? TRANSPO_LABELS[spot.transpoAccess[0]]
      : null;
    const budgetLabel = BUDGET_LABELS[spot.budgetTier] ?? spot.budgetTier;
    const highlightSentence = ensureSentence(spot.highlights[0] ?? spot.name);
    const metaTail = primaryAccess
      ? `${budgetLabel} · Access: ${primaryAccess}. Verified ${spot.lastVerified}.`
      : `${budgetLabel}. Verified ${spot.lastVerified}.`;
    const rawDesc = `${highlightSentence} ${metaTail}`;

    const attractionLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'TouristAttraction',
      name: spot.name,
      description: spot.highlights[0],
      url: canonical,
      ...(realSpotImg ? { image: realSpotImg } : {}),
      address: {
        '@type': 'PostalAddress',
        addressLocality: spot.municipality,
        addressRegion: 'Cebu',
        addressCountry: 'PH',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: spot.coords.lat,
        longitude: spot.coords.lng,
      },
    };

    routes.push({
      path: `/spot/${spot.id}`,
      outFile: path.join(DIST_DIR, 'spot', spot.id, 'index.html'),
      title: `${spot.name} — ${ZONE_LABELS[spot.zone]} | ${SITE_NAME}`,
      description: clampMetaDescription(rawDesc),
      ogType: 'website',
      ogImage: realSpotImg ?? defaultOgImage,
      includeInSitemap: true,
      priority: '0.7',
      changefreq: 'monthly',
      lastmod: `${spot.lastVerified}-01`,
      jsonLd: [
        attractionLd,
        buildBreadcrumbJsonLd([
          { name: 'Explorer', url: `${SITE_URL}/` },
          { name: ZONE_LABELS[spot.zone], url: zoneCanonical },
          { name: spot.name, url: canonical },
        ]),
      ],
    });
  }

  for (const guide of allGuides) {
    const canonical = buildCanonical(`/guides/${guide.slug}`);
    routes.push({
      path: `/guides/${guide.slug}`,
      outFile: path.join(DIST_DIR, 'guides', guide.slug, 'index.html'),
      title: `${guide.shortTitle} | ${SITE_NAME}`,
      description: clampMetaDescription(guide.excerpt),
      ogType: 'article',
      ogImage: defaultOgImage,
      includeInSitemap: true,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: guide.updatedDate,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: guide.title,
          description: guide.excerpt,
          datePublished: guide.publishedDate,
          dateModified: guide.updatedDate,
          mainEntityOfPage: canonical,
          publisher: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: `${SITE_URL}/`,
          },
        },
        buildBreadcrumbJsonLd([
          { name: 'Explorer', url: `${SITE_URL}/` },
          { name: 'Travel Guides', url: buildCanonical('/guides') },
          { name: guide.shortTitle, url: canonical },
        ]),
      ],
    });
  }

  routes.push({
    path: '/404',
    outFile: path.join(DIST_DIR, '404.html'),
    title: `Page Not Found | ${SITE_NAME}`,
    description: 'The requested page could not be found on Cebu Sidequest.',
    ogType: 'website',
    ogImage: defaultOgImage,
    includeInSitemap: false,
    priority: '0.0',
    changefreq: 'yearly',
    noIndex: true,
  });

  return routes;
}

function injectHeadAndBody(
  template: string,
  route: RouteSpec,
  appHtml: string
): string {
  const canonical = buildCanonical(route.path);
  const robots = route.noIndex ? 'noindex,nofollow' : 'index,follow';
  const ogImage = route.ogImage ?? `${SITE_URL}/og-default.jpg`;

  const headTags = [
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    ...(route.noIndex
      ? []
      : [
          `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
          `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
        ]),
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `<meta property="og:type" content="${route.ogType}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];

  if (route.jsonLd) {
    const blocks = Array.isArray(route.jsonLd) ? route.jsonLd : [route.jsonLd];
    for (const block of blocks) {
      const safeJson = JSON.stringify(block).replaceAll('<', '\\u003c');
      headTags.push(`<script type="application/ld+json">${safeJson}</script>`);
    }
  }

  let html = template;
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtml(route.title)}</title>`
  );
  html = html.replace(/\s*<meta\s+name="description"[^>]*>/i, '');
  html = html.replace('</head>', () => `    ${headTags.join('\n    ')}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    () => `<div id="root">${appHtml}</div>`
  );

  return html;
}

function buildSitemapXml(routes: readonly RouteSpec[]): string {
  const entries = routes
    .filter((r) => r.includeInSitemap)
    .map((r) => {
      const loc = escapeXml(buildCanonical(r.path));
      const lines = [
        '  <url>',
        `    <loc>${loc}</loc>`,
        r.lastmod ? `    <lastmod>${escapeXml(r.lastmod)}</lastmod>` : null,
        `    <changefreq>${r.changefreq}</changefreq>`,
        `    <priority>${r.priority}</priority>`,
        '  </url>',
      ].filter(Boolean);
      return lines.join('\n');
    });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

function buildRobotsTxt(): string {
  return [
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /api/',
    '',
    'User-agent: Mediapartners-Google',
    'Allow: /',
    'Disallow: /api/',
    '',
    'User-agent: Google-Display-Ads-Bot',
    'Allow: /',
    'Disallow: /api/',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

async function main(): Promise<void> {
  const templatePath = path.join(DIST_DIR, 'index.html');
  const template = await fs.readFile(templatePath, 'utf8');

  console.log('[prerender] Building SSR bundle...');
  await viteBuild({
    root: ROOT_DIR,
    logLevel: 'warn',
    build: {
      ssr: path.join(ROOT_DIR, 'src', 'entry-server.tsx'),
      outDir: SSR_DIR,
      emptyOutDir: true,
    },
  });

  const ssrEntryUrl = pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href;
  const ssrModule = (await import(ssrEntryUrl)) as SsrModule;

  const routes = buildRoutes(ssrModule);
  for (const route of routes) {
    const appHtml = ssrModule.renderRoute(route.path);
    const fullHtml = injectHeadAndBody(template, route, appHtml);
    await fs.mkdir(path.dirname(route.outFile), { recursive: true });
    await fs.writeFile(route.outFile, fullHtml, 'utf8');
  }

  await fs.writeFile(
    path.join(DIST_DIR, 'sitemap.xml'),
    buildSitemapXml(routes),
    'utf8'
  );
  await fs.writeFile(
    path.join(DIST_DIR, 'robots.txt'),
    buildRobotsTxt(),
    'utf8'
  );

  // Conditionally emit ads.txt only when a valid VITE_ADSENSE_CLIENT_ID is set
  const adsTxtPath = path.join(DIST_DIR, 'ads.txt');
  if (ADSENSE_CLIENT_ID) {
    const pubId = ADSENSE_CLIENT_ID.replace(/^ca-/, '');
    const adsTxt = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
    await fs.writeFile(adsTxtPath, adsTxt, 'utf8');
  } else {
    await fs.rm(adsTxtPath, { force: true });
  }

  await fs.rm(SSR_DIR, { recursive: true, force: true });

  const indexableCount = routes.filter((r) => r.includeInSitemap).length;
  console.log(
    `[prerender] Emitted ${routes.length} HTML files (${indexableCount} indexable in sitemap.xml) + robots.txt${ADSENSE_CLIENT_ID ? ' + ads.txt' : ''} for ${SITE_URL}`
  );
}

main().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
