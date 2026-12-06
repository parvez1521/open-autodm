"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ChatsCircle,
  FilmStrip,
  Lightning,
  ShieldCheck,
  TrendUp,
} from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { EASE_OUT, SPRING_SNAPPY } from "@/lib/motion/presets";
import {
  AnalyticsMiniPreview,
  CreatorStudioPreview,
  FlowBuilderPreview,
  HeroWorkflowPreview,
  TrafficGuardPreview,
} from "@/components/illustrations/ProductIllustrations";

interface FeatureSlide {
  index: string;
  category: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  icon: React.ComponentType<{ className?: string }>;
  renderPreview: () => React.ReactNode;
}

const SLIDES: readonly FeatureSlide[] = [
  {
    index: "01",
    category: "Automate",
    title: "Comment-to-DM",
    description:
      "Turn Reel and post comments into instant Private Replies and personalized DMs — checked against Instagram's 7-day and 24-hour messaging windows before every send.",
    ctaLabel: "Start automating",
    ctaHref: "/get-started",
    icon: ChatsCircle,
    renderPreview: () => <HeroWorkflowPreview />,
  },
  {
    index: "02",
    category: "Build",
    title: "Visual Flow Builder",
    description:
      "Design keyword rules, excluded phrases, public comment replies, and multi-step DM cards in one live preview canvas.",
    ctaLabel: "Try the builder",
    ctaHref: "#builder",
    icon: Lightning,
    renderPreview: () => <FlowBuilderPreview />,
  },
  {
    index: "03",
    category: "Protect",
    title: "Traffic Guard",
    description:
      "Built-in safety rails enforce 180 DMs/hour, 1 DM per person per day, and HMAC-SHA256 webhook verification so viral posts never trigger blocks.",
    ctaLabel: "See safety caps",
    ctaHref: "#how",
    icon: ShieldCheck,
    renderPreview: () => <TrafficGuardPreview />,
  },
  {
    index: "04",
    category: "Create",
    title: "Creator Studio",
    description:
      "Plan, script, and voice your next Reel before the automation exists — 10 browser and Workers AI tools included on every plan.",
    ctaLabel: "Explore Studio",
    ctaHref: "#creator-studio",
    icon: FilmStrip,
    renderPreview: () => <CreatorStudioPreview />,
  },
  {
    index: "05",
    category: "Grow",
    title: "Analytics & Publishing",
    description:
      "Track trigger-to-DM conversion funnels, inspect the live webhook debug stream, and package content across channels.",
    ctaLabel: "View pricing",
    ctaHref: "/pricing",
    icon: TrendUp,
    renderPreview: () => <AnalyticsMiniPreview />,
  },
];

export function FeatureCarousel() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  const prev = useCallback(() => {
    setActive((i) => (i === 0 ? SLIDES.length - 1 : i - 1));
  }, []);

  const next = useCallback(() => {
    setActive((i) => (i === SLIDES.length - 1 ? 0 : i + 1));
  }, []);

  const current = SLIDES[active]!;
  const nextSlide = SLIDES[(active + 1) % SLIDES.length]!;

  return (
    <div
      className="space-y-8"
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Everything your creator workflow needs"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
    >
      {/* Header + Controls */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="micro-label">Workflow suite</p>
          <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            Everything your creator workflow needs.
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {current.index} / {String(SLIDES.length).padStart(2, "0")}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous feature slide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next feature slide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Category index pills */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Feature slides">
        {SLIDES.map((s, idx) => (
          <button
            key={s.index}
            type="button"
            role="tab"
            aria-selected={idx === active}
            onClick={() => setActive(idx)}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              idx === active
                ? "border-foreground text-background"
                : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
            )}
          >
            {idx === active && (
              <motion.span
                layoutId="feature-carousel-tab"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-full bg-foreground"
                aria-hidden
              />
            )}
            <span className="relative z-10 font-mono text-[11px] opacity-75">{s.index}</span>
            <span className="relative z-10">{s.category}</span>
          </button>
        ))}
      </div>

      {/* Carousel Stage with swipe + desktop adjacent slide peek */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-stretch">
        <motion.div
          drag={reduced ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={(_, info) => {
            if (info.offset.x < -50) next();
            else if (info.offset.x > 50) prev();
          }}
          className="surface-elevated overflow-hidden rounded-2xl p-6 sm:p-8 cursor-grab active:cursor-grabbing"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.index}
              initial={reduced ? undefined : { opacity: 0, x: 24 }}
              animate={reduced ? undefined : { opacity: 1, x: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground">
                  <current.icon className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {current.index} · {current.category}
                  </span>
                </div>
                <h3 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {current.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {current.description}
                </p>
                <div className="pt-2">
                  <a
                    href={current.ctaHref}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                  >
                    {current.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="min-w-0">{current.renderPreview()}</div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Adjacent next-slide peek on desktop */}
        <button
          type="button"
          onClick={next}
          aria-label={`Next: ${nextSlide.title}`}
          className="hidden lg:flex flex-col justify-between rounded-2xl border border-border/70 bg-card/45 p-6 text-left opacity-70 transition-all hover:opacity-100 hover:border-foreground/25"
        >
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Up next · {nextSlide.index}
            </span>
            <p className="font-heading text-lg font-semibold text-foreground">
              {nextSlide.title}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground line-clamp-3">
              {nextSlide.description}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            Explore {nextSlide.category} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      {/* Animated pagination dots */}
      <div className="flex items-center justify-center gap-2">
        {SLIDES.map((s, idx) => (
          <button
            key={s.index}
            type="button"
            onClick={() => setActive(idx)}
            aria-label={`Go to slide ${s.index}: ${s.title}`}
            className={cn(
              "h-1.5 rounded-full transition-all",
              idx === active
                ? "w-8 bg-[linear-gradient(120deg,#F97316,#EC4899)]"
                : "w-2 bg-border hover:bg-muted-foreground"
            )}
          />
        ))}
      </div>
    </div>
  );
}
