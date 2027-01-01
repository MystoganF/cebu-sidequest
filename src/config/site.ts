import { allSpots } from '@/data/spots';

export const SITE_NAME = 'Cebu Sidequest';

const RAW_SITE_URL =
  import.meta.env.VITE_SITE_URL?.trim() || 'https://cebusidequest.keanmaverickaaligue.workers.dev';

export const SITE_URL = RAW_SITE_URL.replace(/\/+$/, '');

// Ready to update to your custom-domain email once attached (e.g. hello@yourdomain.com)
export const CONTACT_EMAIL = 'keansaligue@gmail.com';

export const GITHUB_REPO_URL = 'https://github.com/MystoganF/cebu-sidequest';
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

export const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;
export const ADSENSE_SLOT_PATTERN = /^\d{6,20}$/;

function parseAdsenseClientId(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return ADSENSE_CLIENT_PATTERN.test(trimmed) ? trimmed : null;
}

function parseAdsenseSlotId(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return ADSENSE_SLOT_PATTERN.test(trimmed) ? trimmed : null;
}

export const ADSENSE_CLIENT_ID: string | null = parseAdsenseClientId(
  import.meta.env.VITE_ADSENSE_CLIENT_ID
);

export const ADSENSE_SLOTS = {
  homeMid: parseAdsenseSlotId(import.meta.env.VITE_ADSENSE_SLOT_HOME_MID),
  directory: parseAdsenseSlotId(import.meta.env.VITE_ADSENSE_SLOT_DIRECTORY),
  guide: parseAdsenseSlotId(import.meta.env.VITE_ADSENSE_SLOT_GUIDE),
  detail: parseAdsenseSlotId(import.meta.env.VITE_ADSENSE_SLOT_DETAIL),
} as const;

export const SITE_DESCRIPTION =
  `A curated, weather-aware field guide to ${allSpots.length} Cebu spots, 7 zones, and practical travel guides—beaches, mountain ridges, cafes, waterfalls, and heritage stops.`;

export function buildCanonicalUrl(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (clean === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${clean.replace(/\/+$/, '')}/`;
}
