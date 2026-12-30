import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
}

interface FilterDropdownProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<DropdownOption<T>>;
  icon: ReactNode;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterDropdown<T extends string>({
  label,
  value,
  options,
  icon,
  open,
  onToggle,
  onClose,
  onChange,
  className = '',
}: FilterDropdownProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const labelId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-0.5 ${className}`}>
      <span id={labelId} className="text-[11px] font-medium text-white/75">
        {label}
      </span>

      <button
        type="button"
        onClick={onToggle}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        className="group flex w-full items-center justify-between gap-2 rounded-lg py-0.5 text-left text-sm font-semibold text-white transition hover:text-[#ccfbf1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ccfbf1]/50 cursor-pointer"
      >
        <span className="truncate">{selected?.label}</span>
        <span className="flex shrink-0 items-center gap-1 text-white/80 transition group-hover:text-[#ccfbf1]">
          {icon}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute bottom-full left-0 z-30 mb-3 max-h-64 w-full min-w-[200px] overflow-y-auto rounded-2xl border border-white/18 bg-[#0e1f1c]/94 p-1.5 shadow-[0_18px_48px_-12px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#0f766e]/40 text-[#ccfbf1]'
                      : 'text-white/90 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#ccfbf1]" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
