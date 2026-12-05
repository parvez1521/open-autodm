'use client';

/**
 * PremiumSelect — the premium account picker for the Cross Posting
 * composer (owner, 2026-12-05: the native per-platform account
 * select looked cheap).
 *
 * One reusable custom dropdown: a button-like closed field, and an
 * AnimatePresence + motion.div option panel (motion.dev, SPRING_SNAPPY
 * from the shared presets). Full dark, existing theme tokens only —
 * no gradients, no purple, no emojis. The brand orange appears only
 * as the small check mark on the selected option.
 *
 * Behaviour: click toggles, outside click and Escape close, full
 * keyboard support (ArrowUp/ArrowDown move, Enter/Space select,
 * Escape closes), aria-expanded + aria-haspopup="listbox",
 * role="listbox"/"option", focus ring on the trigger. Static render
 * under prefers-reduced-motion (MotionConfig reducedMotion="user"
 * plus the local useReducedMotion check).
 *
 * Controlled value, uncontrolled open state (defaultOpen is a
 * legitimate initial-state API — the tests render the open panel
 * through it, since the suite has no DOM to click with).
 */

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { SPRING_SNAPPY } from '@/lib/motion/presets';

export type PremiumSelectOption = { id: string; label: string };

type PremiumSelectProps = {
  options: PremiumSelectOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  /** Accessible name for the trigger (e.g. "Facebook account"). */
  label: string;
  disabled?: boolean;
  /** Initial open state (default false). */
  defaultOpen?: boolean;
};

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function PremiumSelect({
  options,
  value,
  onChange,
  placeholder = 'Choose an account…',
  label,
  disabled = false,
  defaultOpen = false,
}: PremiumSelectProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const idx = options.findIndex((o) => o.id === value);
    return idx >= 0 ? idx : 0;
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((o) => o.id === value) ?? null;
  const isDisabled = disabled || options.length === 0;

  // Close on outside click — client effect only (never runs in SSR).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open ]);

  const selectOption = (id: string) => {
    onChange(id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveActive = (dir: 1 | -1) => {
    if (options.length === 0) return;
    setActiveIndex((prev) => (prev + dir + options.length) % options.length);
  };

  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setActiveIndex(selected ? options.findIndex((o) => o.id === selected.id) : 0);
        setOpen(true);
      } else {
        moveActive(1);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setActiveIndex(selected ? options.findIndex((o) => o.id === selected.id) : 0);
        setOpen(true);
      } else {
        moveActive(-1);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      // Enter/Space on the closed trigger is the native button click
      // (toggle). Once open, Enter/Space selects the active option.
      if (open) {
        e.preventDefault();
        const opt = options[activeIndex];
        if (opt) selectOption(opt.id);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        disabled={isDisabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 text-sm text-foreground',
          'transition-colors hover:border-foreground/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50'
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>
          {selected ? selected.label : placeholder}
        </span>
        <motion.span
          aria-hidden
          className="shrink-0 text-muted-foreground"
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
        >
          <Chevron />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && !isDisabled && (
          <motion.div
            role="listbox"
            aria-label={label}
            initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-xl"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.id === value;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectOption(opt.id)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground focus:outline-none',
                    isActive ? 'bg-muted' : 'bg-transparent',
                    isSelected && 'font-medium'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? (
                    <Check className="shrink-0 text-orange-500" />
                  ) : (
                    <span aria-hidden className="w-4 shrink-0" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
