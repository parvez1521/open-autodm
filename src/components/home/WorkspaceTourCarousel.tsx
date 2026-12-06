"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { EASE_OUT, SPRING_SNAPPY } from "@/lib/motion/presets";
import {
  AnalyticsMiniPreview,
  CreatorStudioPreview,
  FlowBuilderPreview,
  HeroWorkflowPreview,
  TrafficGuardPreview,
} from "@/components/illustrations/ProductIllustrations";

const TOUR_SLIDES = [
  {
    id: "comment-automation",
    label: "Comment Automation",
    eyebrow: "Slide 01 · Real-time triggers",
    title: "Every Reel comment answered in seconds",
    summary:
      "Connect your Instagram account in one OAuth step, pick a post or Reel, and match keywords or any comment automatically.",
    highlights: ["Signed Meta webhooks", "Public comment reply + Private DM", "7-day Private Reply check"],
    renderStage: () => <HeroWorkflowPreview />,
  },
  {
    id: "workflow-builder",
    label: "Workflow Builder",
    eyebrow: "Slide 02 · Visual configuration",
    title: "Configure triggers, replies, and DM cards side by side",
    summary:
      "Build single-click or multi-step flows with live mobile preview, excluded keywords, and optional follow-gate prompts.",
    highlights: ["Keyword & wildcard matching", "Reply style variations", "Live DM card preview"],
    renderStage: () => <FlowBuilderPreview />,
  },
  {
    id: "traffic-guard",
    label: "Traffic Guard",
    eyebrow: "Slide 03 · Account protection",
    title: "Built-in rate limits that protect viral posts",
    summary:
      "When a Reel spikes, Traffic Guard enforces 180 DMs/hour, deduplicates repeat commenters, and lets you pause or resume safely.",
    highlights: ["180 DMs/hour hard cap", "1 DM / person / 24h", "24h messaging window guard"],
    renderStage: () => <TrafficGuardPreview />,
  },
  {
    id: "creator-studio",
    label: "Creator Studio",
    eyebrow: "Slide 04 · Pre-publish production",
    title: "Script, voice, and optimize before you hit record",
    summary:
      "Ten integrated tools help you research niches, write hook-first scripts, generate English/Hindi voiceovers, and package SEO.",
    highlights: ["Workers AI Script Writer", "Kokoro & Fish Audio TTS", "Whisper in-browser transcripts"],
    renderStage: () => <CreatorStudioPreview />,
  },
  {
    id: "analytics",
    label: "Analytics",
    eyebrow: "Slide 05 · Conversion visibility",
    title: "See every trigger, delivery, and funnel step clearly",
    summary:
      "Inspect 7d/30d/90d trigger velocity, conversion funnels, and per-automation delivery health without leaving your workspace.",
    highlights: ["Comment-to-DM funnel", "Per-automation breakdown", "Live webhook event trail"],
    renderStage: () => <AnalyticsMiniPreview />,
  },
] as const;

export function WorkspaceTourCarousel() {
  const [idx, setIdx] = useState(0);
  const reduced = useReducedMotion();
  const slide = TOUR_SLIDES[idx]!;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="micro-label">Product tour</p>
          <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            Meet your new automation workspace.
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIdx((i) => (i === 0 ? TOUR_SLIDES.length - 1 : i - 1))}
            aria-label="Previous workspace slide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => (i === TOUR_SLIDES.length - 1 ? 0 : i + 1))}
            aria-label="Next workspace slide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Segmented tour selector */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-4" role="tablist" aria-label="Workspace tour slides">
        {TOUR_SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === idx}
            onClick={() => setIdx(i)}
            className={cn(
              "relative rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
              i === idx ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {i === idx && (
              <motion.span
                layoutId="workspace-tour-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg border border-border bg-card shadow-xs"
                aria-hidden
              />
            )}
            <span className="relative z-10">{s.label}</span>
          </button>
        ))}
      </div>

      {/* Full-width showcase stage */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <img
          src="/images/flow-canvas-backdrop.jpg"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 dark:opacity-35"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/95 via-background/85 to-background/60"
        />

        <div className="relative z-10 p-6 sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={reduced ? undefined : { opacity: 0, y: 12 }}
              animate={reduced ? undefined : { opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:items-center"
            >
              <div className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                  {slide.eyebrow}
                </p>
                <h3 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                  {slide.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {slide.summary}
                </p>
                <ul className="space-y-2 pt-2 text-xs text-foreground/85">
                  {slide.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="min-w-0">{slide.renderStage()}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
