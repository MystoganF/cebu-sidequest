import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Compass, Map, BookOpen, Menu, Plus, X } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const navItemClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
      active
        ? 'bg-[var(--ink-primary)] text-white'
        : 'text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--ink-primary)]'
    }`;

  const mobileNavClass = (active: boolean) =>
    `flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition ${
      active
        ? 'bg-[var(--ink-primary)] text-white'
        : 'text-[var(--ink-primary)] hover:bg-[var(--bg-frame)]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--ink-primary)] uppercase hover:text-[var(--accent-primary)]"
          >
            <Compass className="h-4.5 w-4.5 text-[var(--accent-primary)]" />
            <span className="truncate">{SITE_NAME}</span>
          </Link>

          {/* Desktop inline navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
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

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] md:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile slide-down / sheet menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <div
            className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--border-subtle)]" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--ink-primary)] uppercase">
                <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
                {SITE_NAME}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="overflow-y-auto px-4 py-3 overscroll-contain">
              <div className="space-y-1">
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className={mobileNavClass(pathname === '/')}>
                  <Map className="h-4 w-4" />
                  Explorer &amp; Map
                </Link>
                <Link
                  to="/zone/metro-cebu"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass(pathname.startsWith('/zone/'))}
                >
                  <Compass className="h-4 w-4" />
                  Cebu Zones (7)
                </Link>
                <Link
                  to="/guides"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass(pathname.startsWith('/guides'))}
                >
                  <BookOpen className="h-4 w-4" />
                  Travel Guides
                </Link>
                <Link to="/about" onClick={() => setMobileMenuOpen(false)} className={mobileNavClass(pathname === '/about')}>
                  About
                </Link>
                <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className={mobileNavClass(pathname === '/contact')}>
                  Contact &amp; Updates
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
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
    <footer className="mt-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] text-xs text-[var(--ink-muted)] sm:px-8">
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
            className="mt-3 inline-flex min-h-[36px] items-center gap-1 font-mono text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Suggest a spot or update
          </a>
        </div>

        <div>
          <h2 className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-primary)] uppercase">
            Cebu Zones
          </h2>
          <ul className="mt-2.5 space-y-2">
            {ALL_ZONE_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  to={`/zone/${slug}`}
                  className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]"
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
          <ul className="mt-2.5 space-y-2">
            <li>
              <Link to="/guides" className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]">
                Travel Guides
              </Link>
            </li>
            <li>
              <Link to="/about" className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="inline-block py-0.5 transition hover:text-[var(--accent-primary)]">
                Terms of Use
              </Link>
            </li>
            {onOpenCredits && (
              <li>
                <button
                  type="button"
                  onClick={onOpenCredits}
                  className="py-0.5 underline transition hover:text-[var(--accent-primary)] cursor-pointer"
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
      <main className={`mx-auto w-full flex-1 px-4 py-5 sm:px-6 lg:py-8 ${maxWidthClass}`}>
        {children}
        <SiteFooter />
      </main>
    </div>
  );
}
