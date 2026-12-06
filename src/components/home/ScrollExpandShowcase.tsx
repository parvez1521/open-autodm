"use client";

/**
 * Scene 2: Scroll-linked product expansion showcase.
 * Expands smoothly from 93% -> 100% scale as the visitor scrolls from the hero
 * into the full-width Flow Builder & automation canvas showcase.
 */

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

export function ScrollExpandShowcase({
  children,
  backdropSrc = "/images/flow-canvas-backdrop.jpg",
  backdropAlt = "OpenDM dark architectural workflow backdrop",
}: {
  children: ReactNode;
  backdropSrc?: string;
  backdropAlt?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.75, 1]);

  return (
    <div ref={ref} className="relative">
      <motion.div
        style={reduced ? undefined : { scale, opacity }}
        className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
      >
        <img
          src={backdropSrc}
          alt={backdropAlt}
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 dark:opacity-55"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/70 via-background/50 to-background/85"
        />
        <div className="relative z-10">{children}</div>
      </motion.div>
    </div>
  );
}
