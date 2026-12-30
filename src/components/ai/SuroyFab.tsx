import { Sparkles } from 'lucide-react';
import { SUROY_NAME } from '@/lib/ai/aiChatStorage';

interface SuroyFabProps {
  onClick: () => void;
  hidden?: boolean;
}

export function SuroyFab({ onClick, hidden = false }: SuroyFabProps) {
  if (hidden) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Ask ${SUROY_NAME}, your Cebu AI trip assistant`}
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--accent-primary)]/25 bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_12px_32px_-8px_rgba(17,28,26,0.45)] transition hover:scale-[1.03] hover:bg-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 cursor-pointer"
    >
      <Sparkles className="h-4 w-4 text-[var(--accent-soft)]" />
      <span>Ask {SUROY_NAME}</span>
    </button>
  );
}
