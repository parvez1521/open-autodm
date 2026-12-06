"use client";

/**
 * Homepage — Text-to-Voice showcase (owner directive, 2026-12-06).
 *
 * The section's visual is built in code like the real tool
 * (ScriptSampleShowcase precedent) — a narration line, a voice row,
 * and a live animated waveform — not a screenshot. The bars loop
 * with motion.dev springs and go static under
 * prefers-reduced-motion (the root MotionConfig reducedMotion="user"
 * is the second layer). The only link is the section CTA to
 * /text-to-voice; the mock panel itself has no fake button.
 *
 * Copy stays product-truthful: Fish Audio voices in English and
 * Hindi with true previews, MP3 in one click, WAV export runs in
 * the browser for English (Kokoro has no Hindi voice in this
 * build), voice cloning from a 10-second clip.
 */

import { motion, useReducedMotion } from "motion/react";
import { Waveform } from "@/components/phosphor";

/** Deterministic bar heights so SSR and hydration agree. */
const BARS = [
  0.5, 0.9, 0.35, 0.7, 1, 0.6, 0.85, 0.45, 0.75, 0.95, 0.4, 0.65, 0.8,
  0.55, 1, 0.7, 0.4, 0.9, 0.6, 0.5, 0.85, 0.35, 0.75, 0.65,
] as const;

function WaveformBars() {
  const reduced = useReducedMotion();
  return (
    <div className="flex h-16 items-center gap-1" aria-hidden="true">
      {BARS.map((height, i) => (
        <motion.span
          key={i}
          className="w-1.5 rounded-full bg-[linear-gradient(180deg,#F97316,#EC4899)]"
          style={{ height: `${Math.round(height * 100)}%` }}
          initial={false}
          animate={
            reduced
              ? undefined
              : { scaleY: [0.35, 1, 0.35] }
          }
          transition={
            reduced
              ? undefined
              : {
                  duration: 1.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: (i % 8) * 0.09,
                }
          }
        />
      ))}
    </div>
  );
}

const SHOWCASE_VOICES = [
  { name: "Bunty", meta: "Hindi", selected: true },
  { name: "Sarah", meta: "English", selected: false },
  { name: "Heart", meta: "English", selected: false },
] as const;

export function TextToVoiceShowcase() {
  return (
    <div className="rounded-xl border border-border bg-muted/20 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Waveform className="h-4 w-4 text-primary" />
        Text-to-Voice
      </p>
      <p className="mt-4 rounded-lg border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">
        “Namaste! Aaj hum baat karenge Instagram automation ke baare
        mein.”
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {SHOWCASE_VOICES.map((v) => (
          <span
            key={v.name}
            className={
              v.selected
                ? "rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-medium text-foreground"
                : "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
            }
          >
            {v.name} · {v.meta}
          </span>
        ))}
      </div>
      <div className="mt-4">
        <WaveformBars />
      </div>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        MP3 · Fish Audio · Hindi + English
      </p>
    </div>
  );
}
