"use client";

/**
 * Pointer-tracked shimmer CTA button (21st.dev CSS-variable sheen pattern).
 * Writes pointer position to CSS vars without React state re-renders.
 */

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { PRESS_HOVER, PRESS_TAP, SPRING_PRESS } from "@/lib/motion/presets";

export function ShimmerButton({
  href,
  onClick,
  children,
  className,
}: {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--shimmer-x", `${e.clientX - rect.left}px`);
    ref.current.style.setProperty("--shimmer-y", `${e.clientY - rect.top}px`);
  };

  const baseClass = cn(
    "group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,#F97316,#EC4899)] px-6 text-sm font-bold text-[#1A1A1A] shadow-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    className
  );

  const sheen = !reduced ? (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      style={{
        background:
          "radial-gradient(120px circle at var(--shimmer-x, 50%) var(--shimmer-y, 50%), rgba(255,255,255,0.35), transparent 70%)",
      }}
    />
  ) : null;

  if (href) {
    return (
      <motion.a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        onPointerMove={onPointerMove}
        whileHover={reduced ? undefined : PRESS_HOVER}
        whileTap={reduced ? undefined : PRESS_TAP}
        transition={SPRING_PRESS}
        className={baseClass}
      >
        {sheen}
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      </motion.a>
    );
  }

  return (
    <motion.button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      onClick={onClick}
      onPointerMove={onPointerMove}
      whileHover={reduced ? undefined : PRESS_HOVER}
      whileTap={reduced ? undefined : PRESS_TAP}
      transition={SPRING_PRESS}
      className={baseClass}
    >
      {sheen}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
