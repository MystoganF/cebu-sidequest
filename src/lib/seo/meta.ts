import { SITE_NAME, buildCanonicalUrl } from '@/config/site';

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export function formatDocumentTitle(title: string): string {
  if (title.includes(SITE_NAME)) return title;
  return `${title} | ${SITE_NAME}`;
}

export function applyDocumentMeta(meta: PageMetaInput): void {
  if (typeof document === 'undefined') return;

  const fullTitle = formatDocumentTitle(meta.title);
  const canonical = buildCanonicalUrl(meta.path);

  document.title = fullTitle;

  const setMetaByName = (name: string, content: string) => {
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  const setMetaByProperty = (property: string, content: string) => {
    let el = document.querySelector(`meta[property="${property}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', property);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMetaByName('description', meta.description);
  setMetaByName('robots', meta.noIndex ? 'noindex,nofollow' : 'index,follow');
  setMetaByProperty('og:title', fullTitle);
  setMetaByProperty('og:description', meta.description);
  setMetaByProperty('og:type', meta.ogType ?? 'website');
  setMetaByProperty('og:url', canonical);
  setMetaByProperty('og:site_name', SITE_NAME);

  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonical);
}
