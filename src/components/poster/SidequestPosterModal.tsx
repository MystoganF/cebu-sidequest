import { useEffect, useMemo, useRef, useState } from 'react';
import { domToBlob } from 'modern-screenshot';
import {
  AlertTriangle,
  Calendar,
  Compass,
  Download,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Share2,
  Wallet,
  X,
} from 'lucide-react';
import { resolveSpotImage } from '@/data/enrichedSpots';
import {
  BEST_TIME_LABELS,
  BUDGET_LABELS,
  TRANSPO_LABELS,
  ZONE_LABELS,
} from '@/lib/matcher';
import { CATEGORY_ICONS } from '@/components/cards/spotCardMeta';
import type { CebuZone, EnrichedLaagSpot } from '@/types/spot';

type PosterFormat = 'story' | 'feed';
type PosterMode = 'spot' | 'itinerary';

interface SidequestPosterModalProps {
  open: boolean;
  spot: EnrichedLaagSpot | null;
  savedSpots: readonly EnrichedLaagSpot[];
  initialMode?: PosterMode;
  onClose: () => void;
}

const ZONE_GRADIENTS: Record<CebuZone, string> = {
  'metro-cebu': 'linear-gradient(145deg, #0d3b37 0%, #0f766e 100%)',
  'busay-tch': 'linear-gradient(145deg, #1b3f2c 0%, #2f6f4e 100%)',
  mactan: 'linear-gradient(145deg, #0c3d4c 0%, #0e7490 100%)',
  south: 'linear-gradient(145deg, #0b3a36 0%, #115e59 100%)',
  north: 'linear-gradient(145deg, #1f3347 0%, #3b5b7a 100%)',
  west: 'linear-gradient(145deg, #4b2509 0%, #b45309 100%)',
  islands: 'linear-gradient(145deg, #0a423e 0%, #0d9488 100%)',
};

const FORMAT_DIMENSIONS: Record<
  PosterFormat,
  { width: number; height: number; label: string; ratioText: string }
> = {
  story: { width: 360, height: 640, label: '9:16 Story', ratioText: '720×1280 PNG' },
  feed: { width: 400, height: 500, label: '4:5 Feed', ratioText: '800×1000 PNG' },
};

function sanitizeFilename(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'sidequest'
  );
}

export function SidequestPosterModal({
  open,
  spot,
  savedSpots,
  initialMode = 'spot',
  onClose,
}: SidequestPosterModalProps) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<PosterFormat>('story');
  const [mode, setMode] = useState<PosterMode>(initialMode);
  const [exporting, setExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<{
    kind: 'info' | 'error';
    text: string;
  } | null>(null);
  const [corsProbe, setCorsProbe] = useState<{
    src: string;
    canEmbed: boolean;
  }>({ src: '', canEmbed: false });

  const resolvedMode: PosterMode =
    mode === 'itinerary' && savedSpots.length > 0
      ? 'itinerary'
      : spot
        ? 'spot'
        : 'itinerary';

  const heroSpot = resolvedMode === 'spot' ? spot : savedSpots[0] ?? null;
  const resolvedImg = useMemo(
    () => (heroSpot ? resolveSpotImage(heroSpot) : null),
    [heroSpot]
  );

  // Probe external Wikimedia URLs with CORS so export never fails on tainted images
  useEffect(() => {
    if (!open || !resolvedImg || resolvedImg.isLocal) return;

    let active = true;
    const probe = new Image();
    probe.crossOrigin = 'anonymous';
    probe.onload = () => {
      if (active) setCorsProbe({ src: resolvedImg.src, canEmbed: true });
    };
    probe.onerror = () => {
      if (active) setCorsProbe({ src: resolvedImg.src, canEmbed: false });
    };
    probe.src = resolvedImg.src;

    return () => {
      active = false;
    };
  }, [open, resolvedImg]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const canUsePhoto = Boolean(
    resolvedImg &&
      (resolvedImg.isLocal ||
        (corsProbe.src === resolvedImg.src && corsProbe.canEmbed))
  );
  const isExternalFallback = Boolean(
    resolvedImg && !resolvedImg.isLocal && !canUsePhoto
  );

  const dims = FORMAT_DIMENSIONS[format];
  const fileBase =
    resolvedMode === 'spot' && spot
      ? `cebu-sidequest-${sanitizeFilename(spot.name)}-${format}`
      : `cebu-sidequest-itinerary-${format}`;
  const fileName = `${fileBase}.png`;

  const generateBlob = async (): Promise<Blob | null> => {
    const node = posterRef.current;
    if (!node) return null;

    setExporting(true);
    setStatusNote(null);

    try {
      const blob = await domToBlob(node, {
        scale: 2,
        backgroundColor: '#f8faf9',
        width: dims.width,
        height: dims.height,
        fetch: {
          requestInit: { mode: 'cors' },
        },
        timeout: 12000,
      });

      if (!blob) {
        setStatusNote({
          kind: 'error',
          text: 'Poster export returned an empty image. Try switching to another format.',
        });
        return null;
      }

      return blob;
    } catch {
      setStatusNote({
        kind: 'error',
        text: 'Could not render the poster image in this browser.',
      });
      return null;
    } finally {
      setExporting(false);
    }
  };

  const handleDownload = async () => {
    const blob = await generateBlob();
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusNote({ kind: 'info', text: `Downloaded ${fileName}.` });
  };

  const handleShare = async () => {
    const blob = await generateBlob();
    if (!blob) return;

    const file = new File([blob], fileName, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
      share?: (data?: ShareData) => Promise<void>;
    };

    if (nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({
          files: [file],
          title:
            resolvedMode === 'spot' && spot
              ? `${spot.name} — Cebu Sidequest`
              : 'My Cebu Sidequest Itinerary',
        });
        setStatusNote({ kind: 'info', text: 'Shared poster card.' });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    // Fallback: download directly if Web Share with files isn't supported
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusNote({
      kind: 'info',
      text: 'Direct image sharing is unavailable here — downloaded PNG instead.',
    });
  };

  const HeroIcon = heroSpot ? CATEGORY_ICONS[heroSpot.categories[0]] : Compass;
  const displayStops = savedSpots.slice(0, format === 'story' ? 6 : 4);
  const extraStops = Math.max(0, savedSpots.length - displayStops.length);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="poster-modal-title"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <ImageIcon className="h-3.5 w-3.5" />
              Shareable Export Card
            </p>
            <h2
              id="poster-modal-title"
              className="mt-0.5 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Sidequest Poster
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sidequest Poster"
            className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-white/80 px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(FORMAT_DIMENSIONS) as PosterFormat[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFormat(key)}
                aria-pressed={format === key}
                className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] transition cursor-pointer ${
                  format === key
                    ? 'bg-[var(--ink-primary)] text-white'
                    : 'border border-[var(--border-subtle)] bg-white text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {FORMAT_DIMENSIONS[key].label}
              </button>
            ))}
          </div>

          {spot && (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setMode('spot')}
                  aria-pressed={resolvedMode === 'spot'}
                  className={`rounded-full px-3 py-1 font-mono text-[10px] transition cursor-pointer ${
                    resolvedMode === 'spot'
                      ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent-primary)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  This spot
                </button>
                <button
                  type="button"
                  disabled={savedSpots.length === 0}
                  onClick={() => setMode('itinerary')}
                  aria-pressed={resolvedMode === 'itinerary'}
                  title={savedSpots.length === 0 ? 'Save spots to LaagList first' : 'Switch to Saved List poster'}
                  className={`rounded-full px-3 py-1 font-mono text-[10px] transition ${
                    savedSpots.length === 0
                      ? 'cursor-not-allowed text-[var(--ink-muted)]/45'
                      : resolvedMode === 'itinerary'
                        ? 'cursor-pointer bg-[var(--accent-soft)] font-medium text-[var(--accent-primary)]'
                        : 'cursor-pointer text-[var(--ink-muted)]'
                  }`}
                >
                  Saved List ({savedSpots.length})
                </button>
              </div>
              {savedSpots.length === 0 && (
                <span className="hidden font-mono text-[10px] text-[var(--ink-muted)] sm:inline">
                  Save spots to unlock itinerary poster
                </span>
              )}
            </div>
          )}
        </div>

        {/* Preview area */}
        <div className="flex-1 overflow-y-auto bg-[var(--bg-frame)] p-4 sm:p-5">
          <div className="mx-auto flex flex-col items-center gap-3 pb-2">
            {/* Capture Target */}
            <div
              ref={posterRef}
              style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                backgroundColor: '#f8faf9',
              }}
              className="flex shrink-0 flex-col overflow-hidden rounded-[24px] border border-[#d4dfda] shadow-lg"
            >
              {/* Visual Header Band */}
              <div
                style={{
                  height: resolvedMode === 'spot'
                    ? format === 'story' ? '280px' : '220px'
                    : format === 'story' ? '180px' : '135px',
                  background: heroSpot
                    ? ZONE_GRADIENTS[heroSpot.zone]
                    : ZONE_GRADIENTS['metro-cebu'],
                }}
                className="relative w-full shrink-0 overflow-hidden"
              >
                {canUsePhoto && resolvedImg ? (
                  <img
                    src={resolvedImg.src}
                    alt={heroSpot?.name ?? 'Cebu Sidequest'}
                    crossOrigin={resolvedImg.isLocal ? undefined : 'anonymous'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between p-5 text-white/90">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.16em] text-[#ccfbf1] uppercase">
                        Cebu Sidequest
                      </span>
                      <HeroIcon className="h-6 w-6 text-[#ccfbf1]" />
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.08em] text-white/75 uppercase">
                      {heroSpot
                        ? `${heroSpot.coords.lat.toFixed(3)}°N · ${heroSpot.coords.lng.toFixed(3)}°E`
                        : 'Cebu Island Field Guide'}
                    </p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1917]/80 via-[#0b1917]/15 to-transparent"
                />

                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2 text-white">
                  <span className="rounded-full bg-white/18 px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] uppercase backdrop-blur-xs">
                    {resolvedMode === 'spot' && spot
                      ? ZONE_LABELS[spot.zone]
                      : `${savedSpots.length} Stop Itinerary`}
                  </span>
                  {resolvedMode === 'spot' && spot && (
                    <span className="rounded-full bg-[#0f766e] px-2.5 py-1 font-mono text-[9px] font-medium uppercase">
                      {BUDGET_LABELS[spot.budgetTier]}
                    </span>
                  )}
                </div>
              </div>

              {/* Editorial Content */}
              <div className="flex flex-1 flex-col justify-between p-5 text-[#111c1a]">
                {resolvedMode === 'spot' && spot ? (
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.1em] text-[#0f766e] uppercase">
                      {spot.municipality}
                    </p>
                    <h3 className="mt-1 font-serif text-3xl leading-[1.06] text-[#111c1a]">
                      {spot.name}
                    </h3>
                    <p className="mt-3 text-xs leading-relaxed text-[#52635f]">
                      {spot.highlights[0]}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-[#d4dfda] bg-white px-3 py-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[9px] text-[#52635f] uppercase">
                          <Wallet className="h-3 w-3 text-[#0f766e]" />
                          Budget
                        </span>
                        <p className="mt-0.5 text-[11px] font-semibold">
                          {BUDGET_LABELS[spot.budgetTier]} · {spot.durationRange}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#d4dfda] bg-white px-3 py-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[9px] text-[#52635f] uppercase">
                          <MapPin className="h-3 w-3 text-[#0f766e]" />
                          Access
                        </span>
                        <p className="mt-0.5 truncate text-[11px] font-semibold">
                          {TRANSPO_LABELS[spot.transpoAccess[0]]}
                        </p>
                      </div>
                    </div>

                    {format === 'story' && (
                      <div className="mt-3 rounded-xl border border-[#d4dfda] bg-white px-3 py-2.5">
                        <p className="font-mono text-[9px] tracking-[0.08em] text-[#0f766e] uppercase">
                          Best window &amp; note
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#52635f]">
                          Go during{' '}
                          {spot.bestTime.map((t) => BEST_TIME_LABELS[t]).join(', ').toLowerCase()}.{' '}
                          {spot.practicalTips[0]}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.1em] text-[#0f766e] uppercase">
                      Cebu Field Guide · Sidequest Plan
                    </p>
                    <h3 className="mt-1 font-serif text-3xl leading-[1.06] text-[#111c1a]">
                      My Laag List
                    </h3>

                    <ol className="mt-3 space-y-2">
                      {displayStops.map((stop, idx) => (
                        <li
                          key={stop.id}
                          className="flex items-center gap-2.5 rounded-xl border border-[#d4dfda] bg-white px-3 py-2"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ccfbf1] font-mono text-[10px] font-semibold text-[#0f766e]">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#111c1a]">
                              {stop.name}
                            </p>
                            <p className="truncate font-mono text-[9px] text-[#52635f]">
                              {ZONE_LABELS[stop.zone]} · {BUDGET_LABELS[stop.budgetTier]}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    {extraStops > 0 && (
                      <p className="mt-2 text-center font-mono text-[10px] text-[#52635f]">
                        +{extraStops} more stop{extraStops === 1 ? '' : 's'} in your list
                      </p>
                    )}
                  </div>
                )}

                {/* Subtle branding watermark footer */}
                <div className="mt-4 flex items-center justify-between border-t border-[#d4dfda] pt-3 font-mono text-[9px] text-[#52635f]">
                  <span className="font-semibold tracking-[0.12em] text-[#111c1a] uppercase">
                    cebu-sidequest
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-[#0f766e]" />
                    {heroSpot ? `Verified ${heroSpot.lastVerified}` : 'Field Guide'}
                  </span>
                </div>
              </div>
            </div>

            {isExternalFallback && (
              <p className="inline-flex items-center gap-1.5 text-center font-mono text-[10px] text-[var(--ink-muted)]">
                <AlertTriangle className="h-3 w-3 shrink-0 text-[var(--accent-sun)]" />
                External photo could not be embedded cross-origin — using editorial gradient backdrop for reliable PNG export.
              </p>
            )}

            {statusNote && (
              <p
                role="status"
                className={`font-mono text-[11px] ${
                  statusNote.kind === 'error'
                    ? 'text-red-700'
                    : 'text-[var(--accent-primary)]'
                }`}
              >
                {statusNote.text}
              </p>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-white px-6 py-4">
          <span className="font-mono text-[10px] text-[var(--ink-muted)]">
            Exports crisp 2× {dims.ratioText}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Share
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
