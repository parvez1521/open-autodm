"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Books,
  FileMagnifyingGlass,
  FileText,
  PencilLine,
  Waveform,
} from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/lib/motion/presets";

const STUDIO_ITEMS = [
  {
    id: "script",
    title: "Viral Script Writer",
    tag: "Workers AI",
    href: "/studio/script",
    icon: PencilLine,
    description:
      "Three hook options, timestamped beats paced for speaking, and a CTA ending on your comment keyword.",
    preview: (
      <div className="rounded-xl border border-border bg-background/90 p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">Hook 01 · Pattern Interrupt</span>
          <span className="font-mono text-[10px] text-primary">0:00–0:03</span>
        </div>
        <p className="text-muted-foreground leading-relaxed">
          &ldquo;Stop replying to every comment by hand — comment LINK and I&apos;ll send the setup.&rdquo;
        </p>
      </div>
    ),
  },
  {
    id: "voice",
    title: "Text-to-Voice",
    tag: "English & Hindi",
    href: "/text-to-voice",
    icon: Waveform,
    description:
      "Generate natural English or Hindi voiceovers with Kokoro-82M and Fish Audio, or clone your own voice from 10s.",
    preview: (
      <div className="rounded-xl border border-border bg-background/90 p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">Voiceover Studio</span>
          <span className="font-mono text-[10px] text-secondary">MP3 / WAV</span>
        </div>
        <div className="flex items-center gap-1 h-7">
          {[35, 70, 50, 90, 65, 80, 45, 75, 60, 85, 40, 55].map((h, i) => (
            <span
              key={i}
              className="flex-1 rounded-full bg-[linear-gradient(180deg,#F97316,#EC4899)]"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "transcript",
    title: "Transcript Tools",
    tag: "In-browser Whisper",
    href: "/studio/transcript",
    icon: FileText,
    description:
      "Upload audio or video and extract clean transcripts and SRT captions right in your browser with zero server upload.",
    preview: (
      <div className="rounded-xl border border-border bg-background/90 p-3.5 space-y-1.5 text-xs">
        <span className="font-semibold text-foreground">00:00:02 → 00:00:06</span>
        <p className="font-mono text-[11px] text-muted-foreground">
          Comment &ldquo;PRICE&rdquo; below and check your Instagram DMs.
        </p>
      </div>
    ),
  },
  {
    id: "seo",
    title: "SEO Workspace",
    tag: "Discovery",
    href: "/studio/seo",
    icon: FileMagnifyingGlass,
    description:
      "Package titles, keyword-rich captions, and hashtag sets tuned for Instagram Reels and Shorts discovery.",
    preview: (
      <div className="rounded-xl border border-border bg-background/90 p-3.5 flex flex-wrap gap-1.5 text-[11px]">
        {["#instagramautomation", "#creatorworkflow", "#commenttodm", "#reelsgrowth"].map((tag) => (
          <span key={tag} className="rounded-md border border-border bg-card px-2 py-0.5 text-muted-foreground">
            {tag}
          </span>
        ))}
      </div>
    ),
  },
  {
    id: "prompts",
    title: "Prompt Library",
    tag: "23+ templates",
    href: "/studio/prompts",
    icon: Books,
    description:
      "Reusable creator prompts for hooks, DM replies, lead magnets, and Reel scripts — filterable by workflow stage.",
    preview: (
      <div className="rounded-xl border border-border bg-background/90 p-3.5 space-y-1 text-xs">
        <span className="font-semibold text-foreground">Lead Magnet Delivery Prompt</span>
        <p className="text-[11px] text-muted-foreground">Tone: Friendly · Variables: {"{username}"}, {"{keyword}"}</p>
      </div>
    ),
  },
] as const;

export function CreatorStudioGallery() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:h-[340px]">
      {STUDIO_ITEMS.map((item, idx) => {
        const isActive = idx === active;
        return (
          <motion.div
            key={item.id}
            layout={!reduced}
            transition={SPRING_SNAPPY}
            onMouseEnter={() => setActive(idx)}
            onClick={() => setActive(idx)}
            role="button"
            tabIndex={0}
            aria-expanded={isActive}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setActive(idx);
              }
            }}
            className={cn(
              "relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition-colors cursor-pointer",
              isActive
                ? "border-primary/50 bg-card shadow-md lg:flex-[3.2]"
                : "border-border bg-card/50 hover:bg-card lg:flex-[1]"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                    isActive
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border bg-muted/60 text-muted-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-heading text-sm font-semibold text-foreground truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-mono text-muted-foreground truncate">
                    {item.tag}
                  </p>
                </div>
              </div>
            </div>

            {isActive ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                  {item.description}
                </p>
                {item.preview}
                <a
                  href={item.href}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary transition-colors"
                >
                  Open {item.title} <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <p className="mt-4 hidden lg:block text-xs text-muted-foreground line-clamp-2">
                Hover or tap to preview
              </p>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
