import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { GLOSSARY_TERMS, type GlossaryEntry } from '@/data/bisayaPhrases';

const ENTRY_MAP = new Map<string, GlossaryEntry>(
  GLOSSARY_TERMS.map((entry) => [entry.term.toLowerCase(), entry])
);

const ESCAPED_TERMS = [...GLOSSARY_TERMS]
  .map((entry) => entry.term)
  .sort((a, b) => b.length - a.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

const GLOSSARY_PATTERN = new RegExp(`\\b(${ESCAPED_TERMS.join('|')})\\b`, 'gi');

interface TermTooltipProps {
  label: string;
  definition: string;
}

export function TermTooltip({ label, definition }: TermTooltipProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span ref={wrapperRef} className="relative inline-flex items-baseline">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        className="inline-flex items-center gap-0.5 border-b border-dashed border-[var(--accent-primary)] font-medium text-[var(--ink-primary)] hover:text-[var(--accent-primary)] focus:outline-none cursor-pointer"
      >
        <span>{label}</span>
        <Info className="h-3 w-3 shrink-0 text-[var(--accent-primary)]" />
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--ink-primary)] px-3 py-2 text-left text-[11px] font-normal leading-relaxed text-white shadow-lg"
        >
          <span className="block font-mono text-[10px] tracking-[0.06em] text-[var(--accent-soft)] uppercase">
            {label}
          </span>
          <span className="mt-0.5 block">{definition}</span>
        </span>
      )}
    </span>
  );
}

interface TextWithGlossaryProps {
  text: string;
}

export function TextWithGlossary({ text }: TextWithGlossaryProps) {
  const parts = useMemo(() => {
    const tokens: Array<{ key: string; text: string; entry?: GlossaryEntry }> = [];
    let cursor = 0;

    for (const match of text.matchAll(GLOSSARY_PATTERN)) {
      const start = match.index ?? 0;
      const value = match[0];

      if (start > cursor) {
        tokens.push({ key: `t-${cursor}`, text: text.slice(cursor, start) });
      }

      tokens.push({
        key: `g-${start}`,
        text: value,
        entry: ENTRY_MAP.get(value.toLowerCase()),
      });
      cursor = start + value.length;
    }

    if (cursor < text.length) {
      tokens.push({ key: `t-${cursor}`, text: text.slice(cursor) });
    }

    return tokens;
  }, [text]);

  return (
    <>
      {parts.map((part) =>
        part.entry ? (
          <TermTooltip
            key={part.key}
            label={part.text}
            definition={part.entry.meaning}
          />
        ) : (
          <Fragment key={part.key}>{part.text}</Fragment>
        )
      )}
    </>
  );
}