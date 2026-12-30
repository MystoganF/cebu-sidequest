import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT_ID } from '@/config/site';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSlotProps {
  slotId: string | null;
  format?: 'auto' | 'horizontal' | 'rectangle';
  minHeightClass?: string;
  className?: string;
  label?: string;
}

/**
 * StrictMode- and SPA-safe AdSense slot.
 * Renders null completely when VITE_ADSENSE_CLIENT_ID or slotId is unset.
 */
export function AdSlot({
  slotId,
  format = 'auto',
  minHeightClass = 'min-h-[120px]',
  className = '',
  label = 'Advertisement',
}: AdSlotProps) {
  const insRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  const isEnabled = Boolean(ADSENSE_CLIENT_ID && slotId);

  useEffect(() => {
    if (!isEnabled || typeof window === 'undefined') return;
    const ins = insRef.current;
    if (!ins || pushedRef.current) return;
    if (ins.getAttribute('data-adsbygoogle-status')) return;

    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Fail silently when ad-blockers or offline modes block AdSense
    }
  }, [isEnabled]);

  if (!isEnabled || !ADSENSE_CLIENT_ID || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label={label}
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 ${className}`}
    >
      <p className="mb-2 text-center font-mono text-[9px] tracking-[0.14em] text-[var(--ink-muted)] uppercase">
        {label}
      </p>
      <div className={`flex w-full items-center justify-center overflow-hidden ${minHeightClass}`}>
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
