"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChatCircle, CheckCircle, Lightning, PaperPlaneTilt } from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/motion/presets";
import {
  AnalyticsMiniPreview,
  FlowBuilderPreview,
  HeroWorkflowPreview,
  TrafficGuardPreview,
} from "@/components/illustrations/ProductIllustrations";

const STORY_STEPS = [
  {
    step: "01",
    title: "Comment received",
    badge: "HMAC-SHA256 verified",
    description:
      "A visitor comments on your Reel or post. Meta sends a signed webhook payload directly to your OpenDM engine.",
    icon: ChatCircle,
    renderPreview: () => <HeroWorkflowPreview />,
  },
  {
    step: "02",
    title: "Keyword detected",
    badge: "180 DMs/hr cap",
    description:
      "Trigger rules, excluded words, and Traffic Guard velocity limits are evaluated before any reply is queued.",
    icon: Lightning,
    renderPreview: () => <TrafficGuardPreview />,
  },
  {
    step: "03",
    title: "Public reply generated",
    badge: "Optional reply",
    description:
      "An optional randomized public reply is posted beneath the comment so your Reel stays active and authentic.",
    icon: CheckCircle,
    renderPreview: () => <FlowBuilderPreview />,
  },
  {
    step: "04",
    title: "Private DM delivered",
    badge: "24h window checked",
    description:
      "Your link, pricing breakdown, or lead magnet lands in their inbox inside Instagram's 24-hour messaging window.",
    icon: PaperPlaneTilt,
    renderPreview: () => <AnalyticsMiniPreview />,
  },
] as const;

export function HorizontalWorkflowStory() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const current = STORY_STEPS[active]!;
  const progressPct = ((active + 1) / STORY_STEPS.length) * 100;

  return (
    <div className="space-y-8">
      {/* Horizontal Stepper Timeline */}
      <div className="relative">
        <div className="hidden md:block h-0.5 w-full bg-border rounded-full overflow-hidden mb-5">
          <motion.div
            className="h-full bg-[linear-gradient(120deg,#F97316,#EC4899)]"
            animate={{ width: `${progressPct}%` }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, ease: EASE_OUT }}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="tablist" aria-label="Comment-to-DM workflow steps">
          {STORY_STEPS.map((s, i) => {
            const isActive = i === active;
            return (
              <button
                key={s.step}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(i)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  isActive
                    ? "border-primary/60 bg-card shadow-sm"
                    : "border-border/70 bg-card/40 opacity-75 hover:opacity-100 hover:border-foreground/25"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("font-mono text-xs font-semibold", isActive ? "text-primary" : "text-muted-foreground")}>
                    {s.step}
                  </span>
                  <s.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                </div>
                <p className="mt-2.5 font-heading text-sm font-semibold text-foreground">
                  {s.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {s.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview Stage for the active step */}
      <div className="surface-elevated rounded-2xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-primary">{current.step}</span>
            <h3 className="font-heading text-base font-semibold text-foreground">{current.title}</h3>
          </div>
          <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {current.badge}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.step}
            initial={reduced ? undefined : { opacity: 0, y: 10 }}
            animate={reduced ? undefined : { opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center"
          >
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {current.description}
            </p>
            <div className="min-w-0">{current.renderPreview()}</div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
