"use client";

/**
 * Adapted from 21st.dev component: @felipemenezes098/scroll-01 (id: 18041)
 * Sticky scroll-driven storytelling: as the visitor scrolls through the
 * 4 OpenDM workflow steps on desktop, the sticky right-hand product stage
 * updates live with animated transitions; on mobile it stacks cleanly.
 */

import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/motion/presets";

export interface ScrollStoryStep {
  step: string;
  title: string;
  description: string;
  badge: string;
  renderVisual: () => ReactNode;
}

function StepRow({
  item,
  index,
  active,
  onSelect,
  onEnterView,
}: {
  item: ScrollStoryStep;
  index: number;
  active: boolean;
  onSelect: (index: number) => void;
  onEnterView: (index: number) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 25%"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (v > 0.2 && v < 0.85) {
      onEnterView(index);
    }
  });

  return (
    <div
      ref={ref}
      onClick={() => onSelect(index)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(index);
        }
      }}
      className={cn(
        "cursor-pointer rounded-2xl border p-6 transition-all duration-300",
        active
          ? "border-primary/50 bg-card shadow-md opacity-100"
          : "border-border/60 bg-card/40 opacity-60 hover:opacity-90"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs font-semibold text-primary">
          {item.step}
        </span>
        <span
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
            active
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border bg-muted/50 text-muted-foreground"
          )}
        >
          {item.badge}
        </span>
      </div>
      <h3 className="mt-3 font-heading text-lg font-semibold text-foreground">
        {item.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {item.description}
      </p>
    </div>
  );
}

export function ScrollStory({ steps }: { steps: readonly ScrollStoryStep[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const reduced = useReducedMotion();

  return (
    <>
      {/* Mobile: vertical sequence with inline visual */}
      <div className="space-y-6 lg:hidden">
        {steps.map((item) => (
          <div
            key={item.step}
            className="surface-elevated rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-primary">
                {item.step}
              </span>
              <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                {item.badge}
              </span>
            </div>
            <div>
              <h3 className="font-heading text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
            <div className="pt-1">{item.renderVisual()}</div>
          </div>
        ))}
      </div>

      {/* Desktop: sticky right stage + scroll-linked left steps */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:items-start">
        <div className="space-y-6 py-4">
          {steps.map((item, idx) => (
            <StepRow
              key={item.step}
              item={item}
              index={idx}
              active={activeIndex === idx}
              onSelect={setActiveIndex}
              onEnterView={(i) => setActiveIndex((prev) => (prev === i ? prev : i))}
            />
          ))}
        </div>

        <div className="sticky top-24">
          <div className="surface-elevated relative overflow-hidden rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-border pb-3.5 mb-5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-primary">
                  {steps[activeIndex]?.step}
                </span>
                <span className="text-xs font-semibold text-foreground">
                  {steps[activeIndex]?.title}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {steps.map((s, idx) => (
                  <button
                    key={s.step}
                    type="button"
                    aria-label={`Jump to step ${s.step}`}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      idx === activeIndex
                        ? "w-6 bg-[linear-gradient(120deg,#F97316,#EC4899)]"
                        : "w-1.5 bg-border hover:bg-muted-foreground"
                    )}
                  />
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={reduced ? undefined : { opacity: 0, y: 10 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                {steps[activeIndex]?.renderVisual()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </>
  );
}
