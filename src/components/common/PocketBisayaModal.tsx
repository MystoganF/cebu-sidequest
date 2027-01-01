import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  Languages,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  GLOSSARY_TERMS,
  SURVIVAL_PHRASES,
  type BisayaPhrase,
  type PhraseCategory,
} from '@/data/bisayaPhrases';

interface PocketBisayaModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: ReadonlyArray<PhraseCategory | 'All'> = [
  'All',
  'Transit',
  'Price & Food',
  'Polite',
  'Emergency',
];

export function PocketBisayaModal({ open, onClose }: PocketBisayaModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PhraseCategory | 'All'>('All');
  const [driverPhrase, setDriverPhrase] = useState<BisayaPhrase | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (driverPhrase) setDriverPhrase(null);
        else onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, driverPhrase, onClose]);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const filteredPhrases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SURVIVAL_PHRASES.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.bisaya.toLowerCase().includes(q) ||
        item.english.toLowerCase().includes(q) ||
        item.context.toLowerCase().includes(q) ||
        item.usageHint.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!open) return null;

  const handleCopy = async (phrase: BisayaPhrase) => {
    try {
      await navigator.clipboard.writeText(`${phrase.bisaya} — ${phrase.english}`);
      setCopiedKey(phrase.bisaya);
    } catch {
      // Ignore clipboard denials
    }
  };

  const handleSpeak = (text: string) => {
    if (!speechSupported) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors
    }
  };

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
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[var(--accent-primary)] uppercase">
              <Languages className="h-3.5 w-3.5" />
              Visitor Field Guide
            </p>
            <h2
              id="pocket-bisaya-title"
              className="mt-1 font-serif text-3xl text-[var(--ink-primary)]"
            >
              Pocket Bisaya &amp; Local Terms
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

        {/* Enlarged Show-Driver card */}
        {driverPhrase ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-white p-8 text-center">
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-[10px] font-semibold text-[var(--accent-primary)] uppercase">
              Show Driver / Local · {driverPhrase.category}
            </span>
            <p className="font-serif text-4xl leading-tight text-[var(--ink-primary)] sm:text-5xl">
              {driverPhrase.bisaya}
            </p>
            <p className="font-mono text-xs text-[var(--accent-primary)]">
              {driverPhrase.pronunciation}
            </p>
            <p className="text-base font-medium text-[var(--ink-primary)]">
              {driverPhrase.english}
            </p>
            <p className="max-w-md text-xs text-[var(--ink-muted)]">
              {driverPhrase.usageHint}
            </p>
            <div className="mt-2 flex items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => handleSpeak(driverPhrase.bisaya)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" />
                  Speak
                </button>
              )}
              <button
                type="button"
                onClick={() => setDriverPhrase(null)}
                className="inline-flex min-h-[42px] items-center rounded-full bg-[var(--ink-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                Back to all phrases
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Search & category filters */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search phrases (e.g. fare, water, pull over)..."
                  aria-label="Search Bisaya phrases"
                  className="min-h-[42px] w-full rounded-full border border-[var(--border-subtle)] bg-white pl-10 pr-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--accent-primary)] focus:outline-none sm:text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter phrases by category">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={category === cat}
                    className={`rounded-full px-3 py-1.5 font-mono text-[10px] transition cursor-pointer ${
                      category === cat
                        ? 'bg-[var(--ink-primary)] text-white'
                        : 'border border-[var(--border-subtle)] bg-white text-[var(--ink-muted)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <section>
              <h3 className="text-xs font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                Useful Phrases Around Cebu ({filteredPhrases.length})
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredPhrases.map((item) => (
                  <div
                    key={item.bisaya}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[var(--bg-frame)] px-2 py-0.5 font-mono text-[9px] font-medium text-[var(--ink-muted)] uppercase">
                          {item.category}
                        </span>
                        <div className="flex items-center gap-1">
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => handleSpeak(item.bisaya)}
                              aria-label={`Speak ${item.bisaya}`}
                              title="Speak phrase"
                              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--accent-primary)] cursor-pointer"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopy(item)}
                            aria-label={`Copy ${item.bisaya}`}
                            title="Copy phrase"
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-frame)] hover:text-[var(--accent-primary)] cursor-pointer"
                          >
                            {copiedKey === item.bisaya ? (
                              <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDriverPhrase(item)}
                            aria-label={`Show ${item.bisaya} full screen`}
                            title="Show driver card"
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 font-mono text-[9px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            Show
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 font-serif text-xl text-[var(--ink-primary)]">
                        {item.bisaya}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--accent-primary)]">
                        {item.pronunciation}
                      </p>
                      <p className="mt-2 text-sm font-medium text-[var(--ink-primary)]">
                        {item.english}
                      </p>
                    </div>
                    <p className="mt-1.5 border-t border-[var(--border-subtle)]/60 pt-2 text-[11px] leading-snug text-[var(--ink-muted)]">
                      {item.usageHint}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                Transport &amp; Travel Terms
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
        )}
      </div>
    </div>
  );
}
