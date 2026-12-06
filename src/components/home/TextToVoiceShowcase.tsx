/**
 * Homepage — Text-to-Voice showcase (owner directive, 2026-12-06).
 *
 * The section's visual is built in code like the real tool
 * (ScriptSampleShowcase precedent) — a narration line, a voice row,
 * and a live animated waveform — not a screenshot. The quote
 * rotates through 3 Hinglish sample lines, 5 seconds each (15s
 * cycle, CSS keyframes, staggered by negative animation-delay),
 * and the bars sweep left→right once per 5s in sync — like audio
 * being generated for the current line. CSS, not motion.dev: the
 * motion.dev version froze live (2026-12-06) because its loop
 * depended on motion-dom's reduced-motion detection, which reads
 * the valueless query "(prefers-reduced-motion)" instead of the
 * standard "(prefers-reduced-motion: reduce)". No client JS is
 * needed for the animation, so this is a plain server component.
 * The only link is the section CTA to /text-to-voice; the mock
 * panel itself has no fake button.
 *
 * Copy stays product-truthful: Fish Audio voices in English and
 * Hindi with true previews, MP3 in one click, WAV export runs in
 * the browser for English (Kokoro has no Hindi voice in this
 * build), voice cloning from a 10-second clip. The rotating lines
 * are sample demo narration for the mock, not product claims.
 */

import { Waveform } from "@/components/phosphor";

/** Deterministic bar heights so SSR and hydration agree. */
const BARS = [
  0.5, 0.9, 0.35, 0.7, 1, 0.6, 0.85, 0.45, 0.75, 0.95, 0.4, 0.65, 0.8,
  0.55, 1, 0.7, 0.4, 0.9, 0.6, 0.5, 0.85, 0.35, 0.75, 0.65,
] as const;

function WaveformBars() {
  return (
    <div className="flex h-16 items-center gap-1" aria-hidden="true">
      {BARS.map((height, i) => (
        <span
          key={i}
          className="ttv-waveform-bar w-1.5 rounded-full bg-[linear-gradient(180deg,#F97316,#EC4899)]"
          style={{
            height: `${Math.round(height * 100)}%`,
            // One left→right sweep per 5s cycle: bar i peaks when
            // the playhead reaches it, in sync with the quote
            // rotation (each line gets one full sweep).
            animationDelay: `${(i * (5 / BARS.length)).toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
}

/** 3 sample Hinglish narration lines, 5s each (15s cycle). */
const SHOWCASE_LINES = [
  "Namaste! Aaj hum baat karenge Instagram automation ke baare mein.",
  "Reel ke comments se automatic DM bhejna ab bilkul aasan hai.",
  "Apni script likho, Bunty ki awaaz chuno, aur MP3 taiyaar karo.",
] as const;

/**
 * Line i is visible during seconds [i*5, (i+1)*5) of the 15s
 * cycle: a negative delay shifts its local timeline so its
 * visible keyframe window lands on that slot.
 */
function quoteLineDelay(i: number): string {
  return `${-((15 - i * 5) % 15)}s`;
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
      <p className="mt-4 grid rounded-lg border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">
        {SHOWCASE_LINES.map((line, i) => (
          <span
            key={i}
            className="ttv-quote-line"
            style={{ animationDelay: quoteLineDelay(i) }}
          >
            “{line}”
          </span>
        ))}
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
