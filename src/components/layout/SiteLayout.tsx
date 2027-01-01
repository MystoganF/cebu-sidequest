import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Award,
  BookOpen,
  Bookmark,
  ChevronDown,
  Compass,
  FileText,
  Info,
  Languages,
  Mail,
  Map,
  MapPin,
  Menu,
  Plus,
  Scale,
  Sparkles,
  X,
} from 'lucide-react';
import { SITE_NAME } from '@/config/site';
import { ALL_ZONE_SLUGS, ZONE_PAGE_META } from '@/data/zones/zoneMeta';
import { allSpots } from '@/data/spots';
import { buildSuggestSpotUrl } from '@/lib/sidequest/reportLinks';
import { useOptionalSidequestTools } from '@/context/sidequestToolsHook';

const DEFAULT_COPYRIGHT_YEAR = 2026;

export interface SiteHeaderActions {
  savedCount: number;
  compareCount: number;
  visitedCount: number;
  totalSpots: number;
  onOpenLaagList: () => void;
  onOpenCompare: () => void;
  onOpenPassport: () => void;
  onOpenBisaya: () => void;
  onOpenCredits?: () => void;
  onOpenAi?: () => void;
  onJumpToMap?: () => void;
}

interface SiteHeaderProps {
  actions?: SiteHeaderActions;
}

interface SiteLayoutProps {
  children: ReactNode;
  maxWidthClass?: string;
}

export function SiteHeader({ actions: explicitActions }: SiteHeaderProps) {
  const { pathname } = useLocation();
  const tools = useOptionalSidequestTools();
  const actions = explicitActions ?? tools?.headerActions;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const suggestUrl = buildSuggestSpotUrl();

  useEffect(() => {
    if (!mobileMenuOpen && !moreOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMoreOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen, moreOpen]);

  const navItemClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
      active
        ? 'bg-[var(--ink-primary)] text-white'
        : 'text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--ink-primary)]'
    }`;

  const toolButtonClass =
    'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-transparent px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition hover:border-[var(--border-subtle)] hover:bg-white cursor-pointer';

  const mobileNavClass = (active: boolean) =>
    `flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
      active
        ? 'bg-[var(--ink-primary)] text-white'
        : 'text-[var(--ink-primary)] hover:bg-[var(--bg-frame)]'
    }`;

  const mobileToolClass =
    'flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-frame)] cursor-pointer';

  const dropdownItemClass =
    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-frame)] cursor-pointer';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-6">
          {/* Left brand wordmark */}
          <Link
            to="/"
            onClick={() => {
              setMobileMenuOpen(false);
              setMoreOpen(false);
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--ink-primary)] uppercase whitespace-nowrap hover:text-[var(--accent-primary)]"
          >
            <Compass className="h-4.5 w-4.5 shrink-0 text-[var(--accent-primary)]" />
            <span>{SITE_NAME}</span>
          </Link>

          {/* Desktop single-line navigation + feature tools */}
          <div className="hidden min-w-0 items-center gap-1 lg:flex">
            <nav aria-label="Primary navigation" className="flex items-center gap-1">
              <Link to="/" className={navItemClass(pathname === '/')}>
                <Map className="h-3.5 w-3.5" />
                Explorer
              </Link>
              <Link
                to="/zone/metro-cebu"
                className={navItemClass(pathname.startsWith('/zone/'))}
              >
                Areas
              </Link>
              <Link
                to="/guides"
                className={navItemClass(pathname.startsWith('/guides'))}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Guides
              </Link>
            </nav>

            {actions && (
              <>
                <span className="mx-1.5 h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={actions.onOpenLaagList}
                    className={toolButtonClass}
                    title="Open Saved Trip List (LaagList)"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>LaagList</span>
                    {actions.savedCount > 0 && (
                      <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 font-mono text-[10px] font-semibold text-white">
                        {actions.savedCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={actions.onOpenCompare}
                    className={toolButtonClass}
                    title="Compare up to 2 spots side by side"
                  >
                    <Scale className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Compare</span>
                    {actions.compareCount > 0 && (
                      <span className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                        {actions.compareCount}/2
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={actions.onOpenPassport}
                    className={toolButtonClass}
                    title={`Sidequest Passport — Visit stamps tracker (${actions.visitedCount}/${actions.totalSpots})`}
                  >
                    <Award className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Passport</span>
                    <span className="inline-flex items-center rounded-full bg-[var(--bg-frame)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                      {actions.visitedCount}/{actions.totalSpots}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={actions.onOpenBisaya}
                    className={toolButtonClass}
                    title="Pocket Bisaya & Travel Terms"
                  >
                    <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Bisaya</span>
                  </button>
                </div>
              </>
            )}

            {/* Compact More dropdown */}
            <div ref={moreRef} className="relative ml-1">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                More
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  aria-label="More options"
                  className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-xl"
                >
                  {actions?.onJumpToMap && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        actions.onJumpToMap?.();
                      }}
                      className={dropdownItemClass}
                    >
                      <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Interactive Map
                    </button>
                  )}
                  {actions?.onOpenAi && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        actions.onOpenAi?.();
                      }}
                      className={dropdownItemClass}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Ask Migo (AI)
                    </button>
                  )}
                  {(actions?.onJumpToMap || actions?.onOpenAi) && (
                    <div className="my-1 border-t border-[var(--border-subtle)]/70" />
                  )}
                  <Link
                    to="/about"
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className={dropdownItemClass}
                  >
                    <Info className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    About
                  </Link>
                  <Link
                    to="/contact"
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className={dropdownItemClass}
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    Contact
                  </Link>
                  {actions?.onOpenCredits && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        actions.onOpenCredits?.();
                      }}
                      className={dropdownItemClass}
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      Credits &amp; Data Sources
                    </button>
                  )}
                  <a
                    href={suggestUrl}
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className={dropdownItemClass}
                  >
                    <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Suggest a spot
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Mobile / tablet compact triggers (< lg) */}
          <div className="flex items-center gap-1.5 lg:hidden">
            {actions && (
              <button
                type="button"
                onClick={actions.onOpenLaagList}
                aria-label={`Open LaagList (${actions.savedCount} saved)`}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Bookmark className="h-4.5 w-4.5 text-[var(--accent-primary)]" />
                {actions.savedCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--ink-primary)] px-1 font-mono text-[10px] font-semibold text-white">
                    {actions.savedCount}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / tablet slide-over drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs sm:items-stretch sm:justify-end lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <div
            className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:h-full sm:max-h-none sm:max-w-xs sm:rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] sm:hidden"
              aria-hidden="true"
            />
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

            <nav
              aria-label="Mobile navigation"
              className="flex-1 space-y-5 overflow-y-auto px-4 py-4 overscroll-contain"
            >
              <div>
                <p className="mb-1.5 px-4 font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                  Explore
                </p>
                <div className="space-y-1">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavClass(pathname === '/')}
                  >
                    <Map className="h-4 w-4" />
                    Explorer
                  </Link>
                  <Link
                    to="/zone/metro-cebu"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavClass(pathname.startsWith('/zone/'))}
                  >
                    <Compass className="h-4 w-4" />
                    Cebu Areas (7)
                  </Link>
                  <Link
                    to="/guides"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavClass(pathname.startsWith('/guides'))}
                  >
                    <BookOpen className="h-4 w-4" />
                    Travel Guides
                  </Link>
                </div>
              </div>

              {actions && (
                <div>
                  <p className="mb-1.5 px-4 font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                    Trip Tools
                  </p>
                  <div className="space-y-1">
                    {actions.onJumpToMap && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          actions.onJumpToMap?.();
                        }}
                        className={mobileToolClass}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 text-[var(--accent-primary)]" />
                          Interactive Map
                        </span>
                      </button>
                    )}
                    {actions.onOpenAi && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          actions.onOpenAi?.();
                        }}
                        className={mobileToolClass}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
                          Ask Migo (AI)
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        actions.onOpenLaagList();
                      }}
                      className={mobileToolClass}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Bookmark className="h-4 w-4 text-[var(--accent-primary)]" />
                        LaagList
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {actions.savedCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        actions.onOpenCompare();
                      }}
                      className={mobileToolClass}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Scale className="h-4 w-4 text-[var(--accent-primary)]" />
                        Compare
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {actions.compareCount}/2
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        actions.onOpenPassport();
                      }}
                      className={mobileToolClass}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                        Passport
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {actions.visitedCount}/{actions.totalSpots}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        actions.onOpenBisaya();
                      }}
                      className={mobileToolClass}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Languages className="h-4 w-4 text-[var(--accent-primary)]" />
                        Pocket Bisaya &amp; Terms
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 px-4 font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                  Site
                </p>
                <div className="space-y-1">
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavClass(pathname === '/about')}
                  >
                    <Info className="h-4 w-4 text-[var(--ink-muted)]" />
                    About
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavClass(pathname === '/contact')}
                  >
                    <Mail className="h-4 w-4 text-[var(--ink-muted)]" />
                    Contact
                  </Link>
                  {actions?.onOpenCredits && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        actions.onOpenCredits?.();
                      }}
                      className={mobileToolClass}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-[var(--ink-muted)]" />
                        Credits &amp; Data Sources
                      </span>
                    </button>
                  )}
                  <a
                    href={suggestUrl}
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileToolClass}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
                      Suggest a spot
                    </span>
                  </a>
                </div>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

export function SiteFooter({ onOpenCredits }: { onOpenCredits?: () => void }) {
  const { pathname } = useLocation();
  const tools = useOptionalSidequestTools();
  const handleCredits = onOpenCredits ?? tools?.openCredits;
  const suggestUrl = buildSuggestSpotUrl(pathname);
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
            An independent, curated field guide covering {allSpots.length} spots across 7 Cebu zones with
            practical commute notes, budget tiers, live weather signals, and original travel guides.
          </p>
          <a
            href={suggestUrl}
            className="mt-3 inline-flex min-h-[36px] items-center gap-1 font-mono text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Report outdated info or suggest a spot
          </a>
        </div>

        <div>
          <h2 className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-primary)] uppercase">
            Cebu Areas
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
            {handleCredits && (
              <li>
                <button
                  type="button"
                  onClick={handleCredits}
                  className="py-0.5 underline transition hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  Credits &amp; Data Sources
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
        <strong className="font-semibold">Local-only storage notice:</strong> No account or cloud sync is used. Your saved LaagList, Passport stamps, and Migo chat history are stored only in this browser and will be lost if you clear site data or switch devices.
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px]">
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
