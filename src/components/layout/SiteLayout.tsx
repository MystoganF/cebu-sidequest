import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Compass, Map, BookOpen, Plus } from 'lucide-react';
import { SITE_NAME } from '@/config/site';
import { ALL_ZONE_SLUGS, ZONE_PAGE_META } from '@/data/zones/zoneMeta';
import { buildSuggestSpotUrl } from '@/lib/sidequest/reportLinks';

const DEFAULT_COPYRIGHT_YEAR = 2026;

interface SiteLayoutProps {
  children: ReactNode;
  maxWidthClass?: string;
}

export function SiteHeader() {
  const { pathname } = useLocation();

  const navItemClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
      active
        ? 'bg-[var(--ink-primary)] text-white'
        : 'text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--ink-primary)]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--ink-primary)] uppercase hover:text-[var(--accent-primary)]"
        >
          <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
          {SITE_NAME}
        </Link>

        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-1">
          <Link to="/" className={navItemClass(pathname === '/')}>
            <Map className="h-3.5 w-3.5" />
            Explorer
          </Link>
          <Link
            to="/zone/metro-cebu"
            className={navItemClass(pathname.startsWith('/zone/'))}
          >
            Zones
          </Link>
          <Link
            to="/guides"
            className={navItemClass(pathname.startsWith('/guides'))}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Guides
          </Link>
          <Link to="/about" className={navItemClass(pathname === '/about')}>
            About
          </Link>
          <Link to="/contact" className={navItemClass(pathname === '/contact')}>
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ onOpenCredits }: { onOpenCredits?: () => void }) {
  const suggestUrl = buildSuggestSpotUrl();
  const [year, setYear] = useState(DEFAULT_COPYRIGHT_YEAR);

  useEffect(() => {
    const current = new Date().getFullYear();
    if (current !== DEFAULT_COPYRIGHT_YEAR) {
      queueMicrotask(() => setYear(current));
    }
  }, []);

  return (
    <footer className="mt-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-8 text-xs text-[var(--ink-muted)] sm:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--ink-primary)] uppercase"
          >
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
            {SITE_NAME}
          </Link>
          <p className="mt-2.5 max-w-md leading-relaxed">
            An independent, curated field guide covering 50 spots across 7 Cebu zones with
            practical commute notes, budget tiers, live weather signals, and original travel guides.
          </p>
          <a
            href={suggestUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            <Plus className="h-3 w-3" />
            Suggest a spot or update
          </a>
        </div>

        <div>
          <h2 className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-primary)] uppercase">
            Cebu Zones
          </h2>
          <ul className="mt-2.5 space-y-1.5">
            {ALL_ZONE_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  to={`/zone/${slug}`}
                  className="transition hover:text-[var(--accent-primary)]"
                >
                  {ZONE_PAGE_META[slug].title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-primary)] uppercase">
            Site &amp; Legal
          </h2>
          <ul className="mt-2.5 space-y-1.5">
            <li>
              <Link to="/guides" className="transition hover:text-[var(--accent-primary)]">
                Travel Guides
              </Link>
            </li>
            <li>
              <Link to="/about" className="transition hover:text-[var(--accent-primary)]">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="transition hover:text-[var(--accent-primary)]">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="transition hover:text-[var(--accent-primary)]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="transition hover:text-[var(--accent-primary)]">
                Terms of Use
              </Link>
            </li>
            {onOpenCredits && (
              <li>
                <button
                  type="button"
                  onClick={onOpenCredits}
                  className="underline transition hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  Credits &amp; Data Sources
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px]">
        <span>© {year} {SITE_NAME} · Curated Cebu Field Guide</span>
        <span>Fares, ferry schedules, and road conditions can change — always verify locally.</span>
      </div>
    </footer>
  );
}

export function SiteLayout({ children, maxWidthClass = 'max-w-[1160px]' }: SiteLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-frame)]">
      <SiteHeader />
      <main className={`mx-auto w-full flex-1 px-4 py-6 sm:px-6 lg:py-8 ${maxWidthClass}`}>
        {children}
        <SiteFooter />
      </main>
    </div>
  );
}
