import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Image as ImageIcon,
  Scale,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { resolveSpotImage } from '@/data/enrichedSpots';
import { SpotImage } from '@/components/common/SpotImage';
import { BUDGET_LABELS, ZONE_LABELS } from '@/lib/matcher';
import type { EnrichedLaagSpot } from '@/types/spot';

interface LaagListDrawerProps {
  open: boolean;
  spots: readonly EnrichedLaagSpot[];
  shareUrl: string;
  onClose: () => void;
  onOpenSpot: (spot: EnrichedLaagSpot) => void;
  onMoveSpot: (spotId: string, direction: 'up' | 'down') => void;
  onRemoveSpot: (spotId: string) => void;
  onClearAll: () => void;
  onCompareTopTwo: () => void;
  onOpenPoster: () => void;
}

export function LaagListDrawer({
  open,
  spots,
  shareUrl,
  onClose,
  onOpenSpot,
  onMoveSpot,
  onRemoveSpot,
  onClearAll,
  onCompareTopTwo,
  onOpenPoster,
}: LaagListDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!copied && !copyError) return;
    const timer = window.setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 2_200);
    return () => window.clearTimeout(timer);
  }, [copied, copyError]);

  if (!open) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-xs md:items-stretch"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="laag-list-title"
    >
      <aside
        className="flex h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] shadow-2xl md:h-full md:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Bookmark className="h-3.5 w-3.5" />
              Saved Trip List
            </p>
            <h2
              id="laag-list-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Laag List ({spots.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Laag List"
            className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {spots.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white px-6 py-12 text-center">
              <Bookmark className="mx-auto h-7 w-7 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-primary)]">
                Your Laag List is empty.
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Bookmark spots to build a day trip and copy a shareable link for the GC.
              </p>
            </div>
          ) : (
            <ol className="space-y-2.5">
              {spots.map((spot, idx) => (
                <li
                  key={spot.id}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
                    {idx + 1}
                  </span>

                  <SpotImage
                    src={resolveSpotImage(spot)?.src}
                    alt={spot.name}
                    spot={spot}
                    variant="compact"
                    className="h-11 w-14 shrink-0 rounded-xl border border-[var(--border-subtle)]/70"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSpot(spot);
                    }}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="truncate text-sm font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]">
                      {spot.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[var(--ink-muted)]">
                      {ZONE_LABELS[spot.zone]} · {BUDGET_LABELS[spot.budgetTier]} · {spot.durationRange}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onMoveSpot(spot.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Move ${spot.name} up`}
                      className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveSpot(spot.id, 'down')}
                      disabled={idx === spots.length - 1}
                      aria-label={`Move ${spot.name} down`}
                      className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSpot(spot.id)}
                      aria-label={`Remove ${spot.name} from Laag List`}
                      className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="space-y-2.5 border-t border-[var(--border-subtle)] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {spots.length > 0 && (
            <button
              type="button"
              onClick={onOpenPoster}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Export itinerary poster
            </button>
          )}

          {spots.length >= 2 && (
            <button
              type="button"
              onClick={onCompareTopTwo}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Compare first 2 stops
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Share link copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  {copyError ? 'Copy failed — copy URL bar' : 'Copy shareable link'}
                </>
              )}
            </button>

            {spots.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-3 text-xs font-medium text-[var(--ink-muted)] transition hover:border-red-300 hover:text-red-700 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
            <strong className="font-semibold">Saved locally only:</strong> Your list stays in this browser with no account sync. Clearing browser data erases it—copy the share link to back it up.
          </div>
        </div>
      </aside>
    </div>
  );
}