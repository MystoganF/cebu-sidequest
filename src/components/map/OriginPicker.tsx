import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  CEBU_ORIGIN_PRESETS,
  type OriginSelection,
} from '@/lib/routing/originPresets';
import { searchCebuOrigins } from '@/lib/routing/photon';

interface OriginPickerProps {
  origin: OriginSelection | null;
  locating: boolean;
  locationError: string | null;
  onSelectOrigin: (selection: OriginSelection) => void;
  onClearOrigin: () => void;
  onUseGps: () => void;
}

export function OriginPicker({
  origin,
  locating,
  locationError,
  onSelectOrigin,
  onClearOrigin,
  onUseGps,
}: OriginPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<OriginSelection[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const hits = await searchCebuOrigins(trimmed, controller.signal);
        setResults(hits);
        setActiveIndex(hits.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setResults([]);
          setSearchError('Search temporarily unavailable — pick a Cebu hub below.');
        }
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const choose = (item: OriginSelection) => {
    onSelectOrigin(item);
    setQuery('');
    setResults([]);
    setDropdownOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setDropdownOpen(true);
              if (next.trim().length < 2) {
                setResults([]);
                setSearching(false);
                setSearchError(null);
              }
            }}
            onKeyDown={(e) => {
              if (!dropdownOpen || results.length === 0) {
                if (e.key === 'Escape') setDropdownOpen(false);
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % results.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  prev <= 0 ? results.length - 1 : prev - 1
                );
              } else if (e.key === 'Enter' && activeIndex >= 0) {
                e.preventDefault();
                const hit = results[activeIndex];
                if (hit) choose(hit);
              } else if (e.key === 'Escape') {
                setDropdownOpen(false);
              }
            }}
            placeholder={
              origin
                ? `Starting from: ${origin.label} (search to change...)`
                : 'Set starting point (e.g., Lahug, Mandaue, Talamban)...'
            }
            aria-label="Search starting point in Cebu"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-white py-2.5 pl-10 pr-9 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
          />
          {searching && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--accent-primary)]" />
          )}

          {dropdownOpen && (results.length > 0 || searchError || (query.trim().length >= 2 && !searching)) && (
            <div
              role="listbox"
              aria-label="Origin search results"
              className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-xl"
            >
              {searchError ? (
                <p className="flex items-center gap-1.5 px-3 py-2 text-xs text-[var(--accent-sun)]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {searchError}
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[var(--ink-muted)]">
                  No Cebu match found — try a nearby barangay or pick a hub below.
                </p>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={`${item.label}-${item.point.lat}-${item.point.lng}`}
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    onClick={() => choose(item)}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                      idx === activeIndex
                        ? 'bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-primary)] hover:bg-[var(--bg-frame)]'
                    }`}
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.label}</span>
                      {item.sublabel && (
                        <span className="block truncate text-[11px] text-[var(--ink-muted)]">
                          {item.sublabel}
                        </span>
                      )}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onUseGps}
          disabled={locating}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
        >
          <LocateFixed className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          {locating ? 'Locating...' : 'Use GPS'}
        </button>

        {origin && (
          <button
            type="button"
            onClick={onClearOrigin}
            aria-label="Clear starting point"
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Quick preset hubs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[10px] tracking-[0.06em] text-[var(--ink-muted)] uppercase">
          Quick hubs:
        </span>
        {CEBU_ORIGIN_PRESETS.map((preset) => {
          const active =
            origin?.kind === 'preset' && origin.label === preset.label;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => choose(preset)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10px] transition cursor-pointer ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {locationError && (
        <p className="text-xs text-[var(--accent-sun)]">{locationError}</p>
      )}
    </div>
  );
}