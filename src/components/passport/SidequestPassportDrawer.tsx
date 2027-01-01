import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Download,
  MapPin,
  Mountain,
  RotateCcw,
  Stamp,
  Upload,
  Waves,
  X,
} from 'lucide-react';
import { getEnrichedSpotById } from '@/data/enrichedSpots';
import { ZONE_LABELS } from '@/lib/matcher';
import {
  buildPassportExportJson,
  computePassportBadges,
  computeZoneProgress,
  parsePassportImport,
  updateStampNote,
  type PassportState,
} from '@/lib/sidequest/passportStorage';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import type { CebuZone, EnrichedLaagSpot } from '@/types/spot';

interface SidequestPassportDrawerProps {
  open: boolean;
  spots: readonly EnrichedLaagSpot[];
  validSpotIds: ReadonlySet<string>;
  passport: PassportState;
  visitedSet: ReadonlySet<string>;
  onClose: () => void;
  onOpenSpot: (spot: EnrichedLaagSpot) => void;
  onSelectZone?: (zone: CebuZone) => void;
  onReplacePassport: (next: PassportState) => void;
  onResetPassport: () => void;
}

const BADGE_ICONS: Record<string, typeof Award> = {
  'first-stamp': Stamp,
  'weekend-drifter': Compass,
  'cross-zone': MapPin,
  'ridge-runner': Mountain,
  'island-hopper': Waves,
  'zone-complete': Award,
};

function formatStampDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function SidequestPassportDrawer({
  open,
  spots,
  validSpotIds,
  passport,
  visitedSet,
  onClose,
  onOpenSpot,
  onSelectZone,
  onReplacePassport,
  onResetPassport,
}: SidequestPassportDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const zoneProgress = useMemo(
    () => computeZoneProgress(spots, visitedSet),
    [spots, visitedSet]
  );

  const badges = useMemo(
    () => computePassportBadges(spots, visitedSet, zoneProgress),
    [spots, visitedSet, zoneProgress]
  );

  const totalPct =
    spots.length === 0 ? 0 : Math.round((visitedSet.size / spots.length) * 100);
  const zonesCompleted = zoneProgress.filter((z) => z.completed).length;
  const badgesEarned = badges.filter((b) => b.earned).length;

  useEffect(() => {
    if (!open || confirmResetOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, confirmResetOpen, onClose]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (!open) return null;

  const handleExport = () => {
    try {
      const json = buildPassportExportJson(passport);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cebu-sidequest-passport-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'success', text: 'Passport backup downloaded.' });
    } catch {
      setFeedback({ kind: 'error', text: 'Could not export passport backup.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parsePassportImport(text, validSpotIds);
      if (!parsed.ok) {
        setFeedback({ kind: 'error', text: parsed.error });
        return;
      }

      onReplacePassport({
        version: 1,
        visited: parsed.stamps,
      });

      const extra =
        parsed.ignoredCount > 0
          ? ` (${parsed.ignoredCount} unrecognized ID${parsed.ignoredCount === 1 ? '' : 's'} skipped)`
          : '';
      setFeedback({
        kind: 'success',
        text: `Imported ${parsed.stamps.length} stamp${parsed.stamps.length === 1 ? '' : 's'}${extra}.`,
      });
    } catch {
      setFeedback({ kind: 'error', text: 'Could not read that JSON file.' });
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-xs md:items-stretch"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="passport-title"
      >
        <aside
          className="flex h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[var(--bg-surface)] shadow-2xl md:h-full md:rounded-none"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[var(--border-subtle)] md:hidden" aria-hidden="true" />
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
                <Stamp className="h-3.5 w-3.5" />
                Visited Stamps
              </p>
              <h2
                id="passport-title"
                className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
              >
                Sidequest Passport
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sidequest Passport"
              className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            {/* Summary card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                    Cebu Coverage
                  </p>
                  <p className="mt-0.5 font-serif text-4xl text-[var(--ink-primary)]">
                    {visitedSet.size}
                    <span className="ml-1 font-sans text-sm font-medium text-[var(--ink-muted)]">
                      / {spots.length} spots
                    </span>
                  </p>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                  {totalPct}%
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-frame)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                  style={{ width: `${totalPct}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
                <span>{zonesCompleted}/7 zones completed</span>
                <span className="text-right">
                  {badgesEarned}/{badges.length} badges earned
                </span>
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  feedback.kind === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Zone completion stamps */}
            <section>
              <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Zone Stamps
              </h3>
              <ul className="mt-2.5 space-y-2">
                {zoneProgress.map((item) => (
                  <li key={item.zone}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!onSelectZone) return;
                        onClose();
                        onSelectZone(item.zone);
                      }}
                      className={`w-full rounded-xl border bg-white p-3 text-left transition hover:border-[var(--accent-primary)] ${
                        onSelectZone ? 'cursor-pointer' : ''
                      } ${
                        item.completed
                          ? 'border-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                          {item.completed && (
                            <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          )}
                          {ZONE_LABELS[item.zone]}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                          {item.visitedCount}/{item.totalCount}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-frame)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Milestone badges */}
            <section>
              <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Milestone Badges
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {badges.map((badge) => {
                  const Icon = BADGE_ICONS[badge.id] ?? Award;
                  return (
                    <div
                      key={badge.id}
                      className={`rounded-xl border p-3 ${
                        badge.earned
                          ? 'border-[var(--accent-primary)] bg-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-65'
                      }`}
                    >
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                          badge.earned
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'bg-[var(--bg-frame)] text-[var(--ink-muted)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
                        {badge.title}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[var(--ink-muted)]">
                        {badge.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Stamped log */}
            <section>
              <h3 className="font-mono text-[10px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Stamped Spots ({passport.visited.length})
              </h3>
              {passport.visited.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-white px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
                  Open any spot card and click &ldquo;Mark visited&rdquo; to collect your first stamp.
                </p>
              ) : (
                <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-white px-3.5">
                  {passport.visited.map((entry) => {
                    const spot = getEnrichedSpotById(entry.spotId);
                    if (!spot) return null;
                    return (
                      <li key={entry.spotId} className="space-y-1.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenSpot(spot);
                          }}
                          className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]">
                              {spot.name}
                            </span>
                            <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                              {ZONE_LABELS[spot.zone]}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                            {formatStampDate(entry.visitedAt)}
                          </span>
                        </button>
                        <input
                          type="text"
                          maxLength={120}
                          value={entry.note ?? ''}
                          onChange={(e) =>
                            onReplacePassport(
                              updateStampNote(passport, entry.spotId, e.target.value)
                            )
                          }
                          placeholder="Optional visit note (e.g. sunset, clear water)..."
                          aria-label={`Visit note for ${spot.name}`}
                          className="w-full rounded-lg border border-[var(--border-subtle)]/70 bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Footer backup & reset */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Import JSON
              </button>
            </div>

            {passport.visited.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-muted)] transition hover:border-red-300 hover:text-red-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset passport stamps
              </button>
            )}

            {passport.visited.length >= 3 && (
              <p className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)]/50 px-3 py-2 text-[11px] text-[var(--ink-primary)]">
                Nice streak ({passport.visited.length} stamps)! Export a quick JSON backup below so you don&apos;t lose your progress.
              </p>
            )}

            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
              <strong className="font-semibold">Saved locally only:</strong> Stamps are stored only in this browser. Clearing site data will erase them—export JSON regularly to keep a backup.
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset Sidequest Passport?"
        description={`This permanently removes all ${passport.visited.length} visited spot stamp${passport.visited.length === 1 ? '' : 's'} from this browser. Export a JSON backup first if you want to keep a copy.`}
        confirmLabel="Reset stamps"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetPassport();
          setFeedback({ kind: 'success', text: 'Passport stamps cleared.' });
        }}
      />
    </>
  );
}
