import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';
import type { EnrichedLaagSpot } from '../src/types/spot';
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
  includeInSitemap: boolean;
  priority: string;
  changefreq: string;
  lastmod?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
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

function buildRoutes(ssr: SsrModule): RouteSpec[] {
  const {
    enrichedSpots,
    allGuides,
    ALL_ZONE_SLUGS,
    ZONE_PAGE_META,
    BUDGET_LABELS,
    TRANSPO_LABELS,
    ZONE_LABELS,
  } = ssr;
  const today = new Date().toISOString().slice(0, 10);

  const routes: RouteSpec[] = [
    {
      path: '/',
      outFile: path.join(DIST_DIR, 'index.html'),
      title: `${SITE_NAME} — Curated Cebu Guide & Trip Matcher`,
      description:
        `A curated, weather-aware field guide to ${enrichedSpots.length} Cebu spots, 7 zones, and practical travel guides—beaches, mountain ridges, cafes, waterfalls, and heritage stops.`,
      ogType: 'website',
      includeInSitemap: true,
      priority: '1.0',
      changefreq: 'weekly',
      lastmod: today,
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
      includeInSitemap: true,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: today,
    },
    {
      path: '/about',
      outFile: path.join(DIST_DIR, 'about', 'index.html'),
      title: `About ${SITE_NAME}`,
      description:
        `Who runs Cebu Sidequest, how we curate our ${enrichedSpots.length} Cebu spots across 7 zones, and how VERIFIED YYYY-MM notes are checked.`,
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.5',
      changefreq: 'monthly',
      lastmod: today,
    },
    {
      path: '/contact',
      outFile: path.join(DIST_DIR, 'contact', 'index.html'),
      title: `Contact ${SITE_NAME}`,
      description:
        'Get in touch for spot corrections, new Cebu recommendations, partnership inquiries, or technical feedback.',
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.5',
      changefreq: 'monthly',
      lastmod: today,
    },
    {
      path: '/privacy-policy',
      outFile: path.join(DIST_DIR, 'privacy-policy', 'index.html'),
      title: `Privacy Policy | ${SITE_NAME}`,
      description:
        'How Cebu Sidequest handles localStorage, weather and mapping APIs, AI trip planning requests, and third-party advertising cookies.',
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.3',
      changefreq: 'yearly',
      lastmod: today,
    },
    {
      path: '/terms',
      outFile: path.join(DIST_DIR, 'terms', 'index.html'),
      title: `Terms of Use | ${SITE_NAME}`,
      description:
        'Terms of use and travel disclaimer for Cebu Sidequest—road conditions, ferry schedules, weather, and entrance fees can change.',
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.3',
      changefreq: 'yearly',
      lastmod: today,
    },
  ];

  for (const slug of ALL_ZONE_SLUGS) {
    const meta = ZONE_PAGE_META[slug];
    if (!meta) continue;
    const count = enrichedSpots.filter((s) => s.zone === slug).length;
    routes.push({
      path: `/zone/${slug}`,
      outFile: path.join(DIST_DIR, 'zone', slug, 'index.html'),
      title: `${meta.title} Travel Guide & Spots | ${SITE_NAME}`,
      description: `${meta.tagline} Explore ${count} curated spots, transit tips, and budget notes in ${meta.title}.`,
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: today,
    });
  }

  for (const spot of enrichedSpots) {
    const canonical = buildCanonical(`/spot/${spot.id}`);
    routes.push({
      path: `/spot/${spot.id}`,
      outFile: path.join(DIST_DIR, 'spot', spot.id, 'index.html'),
      title: `${spot.name} — ${ZONE_LABELS[spot.zone]} | ${SITE_NAME}`,
      description: `${spot.highlights[0]} Budget: ${BUDGET_LABELS[spot.budgetTier]}. Access: ${TRANSPO_LABELS[spot.transpoAccess[0]]}. Verified ${spot.lastVerified}.`,
      ogType: 'website',
      includeInSitemap: true,
      priority: '0.7',
      changefreq: 'monthly',
      lastmod: `${spot.lastVerified}-01`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'TouristAttraction',
        name: spot.name,
        description: spot.highlights[0],
        url: canonical,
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
      },
    });
  }

  for (const guide of allGuides) {
    const canonical = buildCanonical(`/guides/${guide.slug}`);
    routes.push({
      path: `/guides/${guide.slug}`,
      outFile: path.join(DIST_DIR, 'guides', guide.slug, 'index.html'),
      title: `${guide.shortTitle} | ${SITE_NAME}`,
      description: guide.excerpt,
      ogType: 'article',
      includeInSitemap: true,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: guide.updatedDate,
      jsonLd: {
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
    });
  }

  routes.push({
    path: '/404',
    outFile: path.join(DIST_DIR, '404.html'),
    title: `Page Not Found | ${SITE_NAME}`,
    description: 'The requested page could not be found on Cebu Sidequest.',
    ogType: 'website',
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

  const headTags = [
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `<meta property="og:type" content="${route.ogType}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
  ];

  if (route.jsonLd) {
    const safeJson = JSON.stringify(route.jsonLd).replaceAll('<', '\\u003c');
    headTags.push(`<script type="application/ld+json">${safeJson}</script>`);
  }

  let html = template;
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(route.title)}</title>`
  );
  html = html.replace(/\s*<meta\s+name="description"[^>]*>/i, '');
  html = html.replace('</head>', `    ${headTags.join('\n    ')}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${appHtml}</div>`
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
    '',
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    'User-agent: Google-Display-Ads-Bot',
    'Allow: /',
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
