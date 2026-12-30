import { useEffect } from 'react';
import { BookOpen, Languages, X } from 'lucide-react';
import { GLOSSARY_TERMS, SURVIVAL_PHRASES } from '@/data/bisayaPhrases';

interface PocketBisayaModalProps {
  open: boolean;
  onClose: () => void;
}

export function PocketBisayaModal({ open, onClose }: PocketBisayaModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pocket-bisaya-title"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Languages className="h-3.5 w-3.5" />
              Visitor Field Guide
            </p>
            <h2
              id="pocket-bisaya-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Pocket Bisaya & Local Terms
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pocket Bisaya guide"
            className="rounded-xl p-2 text-[var(--ink-muted)] transition hover:bg-[var(--bg-frame)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-7 overflow-y-auto px-6 py-6">
          <section>
            <h3 className="text-xs font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
              Useful Phrases Around Cebu
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SURVIVAL_PHRASES.map((item) => (
                <div
                  key={item.bisaya}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
                >
                  <p className="font-serif text-xl text-[var(--ink-primary)]">
                    {item.bisaya}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--accent-primary)]">
                    {item.pronunciation}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[var(--ink-primary)]">
                    {item.english}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {item.context}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Transport & Travel Terms
            </h3>
            <dl className="mt-3 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-white px-4">
              {GLOSSARY_TERMS.map((entry) => (
                <div key={entry.term} className="py-3.5">
                  <dt className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                    {entry.term}
                  </dt>
                  <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {entry.meaning}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}