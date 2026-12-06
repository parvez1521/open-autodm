"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChatCircle,
  Check,
  CheckCircle,
  Clock,
  FilmStrip,
  Heart,
  Lightning,
  PaperPlaneTilt,
  PencilLine,
  Play,
  ShieldCheck,
  TrendUp,
  UserCheck,
  Waveform,
} from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/lib/motion/presets";

const HERO_SCENARIOS = [
  {
    id: "price",
    keyword: "PRICE",
    reelTitle: "3 tools I use to automate my studio",
    commentUser: "@arjun.creates",
    commentText: "Price please!",
    replyText: "Sent the pricing breakdown to your DMs!",
    dmTitle: "open-autoDM Pricing",
    dmBody: "Hey Arjun — here is the full plan breakdown, starting with Free (1,000 DMs/mo) and Starter.",
    dmCta: "View all plans",
    latency: "1.2s",
  },
  {
    id: "link",
    keyword: "LINK",
    reelTitle: "Free Notion creator workflow template",
    commentUser: "@meera.design",
    commentText: "Send the link!",
    replyText: "Just dropped the link in your inbox.",
    dmTitle: "Creator Workflow Kit",
    dmBody: "Hi Meera! Here is the direct template link from the Reel — duplicate it into your workspace.",
    dmCta: "Open template",
    latency: "1.1s",
  },
  {
    id: "demo",
    keyword: "DEMO",
    reelTitle: "How we reply to 180 comments/hr safely",
    commentUser: "@rohan.media",
    commentText: "Need a quick demo",
    replyText: "Booked — check your DMs for the walkthrough link.",
    dmTitle: "15-min Live Walkthrough",
    dmBody: "Hey Rohan! Pick a slot below and we will walk through your Instagram comment-to-DM setup.",
    dmCta: "Book a slot",
    latency: "1.3s",
  },
] as const;

export function HeroWorkflowPreview() {
  const [idx, setIdx] = useState(0);
  const pillId = useId();
  const reduced = useReducedMotion();
  const s = HERO_SCENARIOS[idx]!;

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % HERO_SCENARIOS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [reduced]);

  return (
    <div className="relative rounded-2xl border border-border bg-card/95 shadow-xl overflow-hidden">
      {/* Top workstation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-secondary" />
          <span className="text-[11px] font-semibold tracking-tight text-foreground">
            Comment-to-DM Engine
          </span>
          <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            Illustrative demo
          </span>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Hero workflow scenarios">
          {HERO_SCENARIOS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIdx(i)}
              className={cn(
                "relative rounded-md px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors",
                i === idx ? "text-background" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {i === idx && (
                <motion.span
                  layoutId={`hero-preview-pill-${pillId}`}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-md bg-foreground"
                  aria-hidden
                />
              )}
              <span className="relative z-10">{item.keyword}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main 3-stage interactive workflow */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          {/* Left: Instagram Reel & Comment */}
          <div className="rounded-xl border border-border bg-background p-3.5 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="h-6 w-6 shrink-0 rounded-full bg-[linear-gradient(120deg,#F97316,#EC4899)] flex items-center justify-center text-[10px] font-bold text-[#1A1A1A]">
                  O
                </span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-foreground leading-none truncate">@opendm.creator</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{s.reelTitle}</p>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Play className="h-2.5 w-2.5 text-primary" /> Reel
              </span>
            </div>

            {/* Simulated comment */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`comment-${s.id}`}
                initial={reduced ? undefined : { opacity: 0, y: 6 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="rounded-lg border border-primary/25 bg-primary/[0.04] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-foreground">{s.commentUser}</span>
                  <span className="font-mono text-[10px] text-primary">Matched: {s.keyword}</span>
                </div>
                <p className="text-xs text-foreground/90">{s.commentText}</p>
                <div className="flex items-center gap-2 pt-1 border-t border-border/60 text-[10.5px] text-muted-foreground">
                  <ChatCircle className="h-3 w-3 text-secondary" />
                  <span className="truncate">{s.replyText}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Automated Private DM */}
          <div className="rounded-xl border border-border bg-background p-3.5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                <PaperPlaneTilt className="h-3.5 w-3.5 text-primary" />
                Instagram DM
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-medium text-secondary">
                <CheckCircle className="h-2.5 w-2.5" /> Sent in {s.latency}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`dm-${s.id}`}
                initial={reduced ? undefined : { opacity: 0, scale: 0.97 }}
                animate={reduced ? undefined : { opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="rounded-xl border border-border bg-card p-3 space-y-2 shadow-xs"
              >
                <p className="text-[11.5px] leading-relaxed text-foreground/90">{s.dmBody}</p>
                <div className="rounded-lg border border-border/80 bg-muted/50 px-2.5 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-foreground truncate">{s.dmTitle}</p>
                    <p className="text-[10px] text-muted-foreground">opendm.in</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-[linear-gradient(120deg,#F97316,#EC4899)] px-2 py-1 text-[10px] font-semibold text-[#1A1A1A]">
                    {s.dmCta}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom animated pipeline telemetry strip */}
        <div className="rounded-xl border border-border/80 bg-muted/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-foreground/85">
            <ShieldCheck className="h-3.5 w-3.5 text-secondary shrink-0" />
            <span>HMAC verified · 180/hr cap OK · 24h window open</span>
          </div>
          <span className="font-mono text-[10.5px] text-muted-foreground">
            1 DM / person / day
          </span>
        </div>
      </div>
    </div>
  );
}

export function FlowBuilderPreview() {
  const [activeNode, setActiveNode] = useState<"trigger" | "gate" | "dm">("gate");
  return (
    <div className="rounded-xl border border-border bg-background/80 p-4 space-y-3">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-mono uppercase tracking-wider">Workflow Canvas</span>
        <span className="inline-flex items-center gap-1 text-secondary font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-secondary" /> Live graph
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 items-center">
        {[
          { id: "trigger" as const, title: "Comment", sub: "Any Reel", icon: ChatCircle, color: "text-primary" },
          { id: "gate" as const, title: "Keyword", sub: '"LINK"', icon: Lightning, color: "text-accent" },
          { id: "dm" as const, title: "Send DM", sub: "Private reply", icon: PaperPlaneTilt, color: "text-secondary" },
        ].map((node) => (
          <button
            key={node.id}
            type="button"
            onClick={() => setActiveNode(node.id)}
            className={cn(
              "rounded-lg border p-2.5 text-left transition-all",
              activeNode === node.id
                ? "border-primary bg-primary/[0.06] shadow-xs"
                : "border-border bg-card hover:border-foreground/25"
            )}
          >
            <node.icon className={cn("h-3.5 w-3.5 mb-1.5", node.color)} />
            <p className="text-[11.5px] font-semibold text-foreground leading-tight">{node.title}</p>
            <p className="text-[10px] font-mono text-muted-foreground mt-0.5">{node.sub}</p>
          </button>
        ))}
      </div>
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <div className="h-full w-2/3 rounded-full bg-[linear-gradient(120deg,#F97316,#EC4899)]" />
      </div>
    </div>
  );
}

export function TrafficGuardPreview() {
  const guards = [
    { label: "Hourly velocity cap", value: "180 / hr", pct: 32, tone: "bg-secondary" },
    { label: "Meta 24h window", value: "Checked", pct: 100, tone: "bg-[linear-gradient(120deg,#F97316,#EC4899)]" },
    { label: "Per-user dedupe", value: "1 / 24h", pct: 100, tone: "bg-accent" },
  ];
  return (
    <div className="rounded-xl border border-border bg-background/80 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <ShieldCheck className="h-4 w-4 text-secondary" /> Traffic Guard
        </span>
        <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-semibold text-secondary">
          Protected
        </span>
      </div>
      <div className="space-y-2.5">
        {guards.map((g) => (
          <div key={g.label} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">{g.label}</span>
              <span className="font-mono font-medium text-foreground">{g.value}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div className={cn("h-full rounded-full", g.tone)} style={{ width: `${g.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsMiniPreview() {
  const bars = [38, 54, 48, 72, 66, 88, 94];
  return (
    <div className="rounded-xl border border-border bg-background/80 p-4 space-y-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-foreground flex items-center gap-1.5">
          <TrendUp className="h-3.5 w-3.5 text-primary" /> Funnel velocity
        </span>
        <span className="font-mono text-muted-foreground">7d trend</span>
      </div>
      <div className="flex items-end gap-1.5 h-16 pt-2">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm bg-[linear-gradient(180deg,#F97316,#EC4899)] opacity-85 hover:opacity-100 transition-opacity"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground border-t border-border/60 pt-2">
        <span>Trigger → Reply → DM</span>
        <span className="font-mono text-foreground">Live event trail</span>
      </div>
    </div>
  );
}

export function CrossPostingPreview() {
  const channels = [
    { name: "Instagram Reels", status: "Ready" },
    { name: "Facebook", status: "Ready" },
    { name: "YouTube Shorts", status: "Ready" },
    { name: "TikTok", status: "Ready" },
  ];
  return (
    <div className="rounded-xl border border-border bg-background/80 p-4 space-y-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-foreground flex items-center gap-1.5">
          <FilmStrip className="h-3.5 w-3.5 text-accent" /> Multi-channel queue
        </span>
        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
          Coming Soon
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {channels.map((ch) => (
          <div
            key={ch.name}
            className="flex items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px]"
          >
            <span className="truncate font-medium text-foreground">{ch.name}</span>
            <Check className="h-3 w-3 shrink-0 text-secondary" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CreatorStudioPreview() {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <PencilLine className="h-3.5 w-3.5 text-primary" /> Creator Studio Suite
        </span>
        <span className="font-mono text-[10.5px] text-muted-foreground">In-browser + Workers AI</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <p className="text-[11px] font-semibold text-foreground">Viral Script Writer</p>
          <p className="text-[10.5px] text-muted-foreground">3 hooks + CTA keyword pacing</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <p className="text-[11px] font-semibold text-foreground flex items-center gap-1">
            <Waveform className="h-3 w-3 text-accent" /> Voiceover Studio
          </p>
          <p className="text-[10.5px] text-muted-foreground">Kokoro-82M & Hindi voices</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <p className="text-[11px] font-semibold text-foreground">SEO & Transcripts</p>
          <p className="text-[10.5px] text-muted-foreground">Whisper transcripts & tags</p>
        </div>
      </div>
    </div>
  );
}
