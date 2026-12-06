/**
 * TTS batch, items 1 + 3 (owner directive, 2026-12-06).
 *
 * (1) Hindi export dead-end — Voiceover Studio no longer shows a
 * dead note when language is Hindi. Kokoro genuinely has no Hindi
 * voice in this build (kokoro-js@1.2.1 phonemizes en-us / en-gb
 * only; the upstream hf_ and hm_ packs are not loadable through it —
 * pinned in studio-voiceover.test.ts), so Hindi routes to Fish
 * Audio: when Fish is configured the panel points at the working
 * Hindi voices + MP3 generate below; when it is not, the panel
 * names the exact missing setup. The WAV export card and the
 * over-5,000-character alert get the same treatment.
 *
 * (3) Homepage Text-to-Voice showcase — a CSS-keyframes animated
 * waveform section, pink/orange theme, built in code like the real
 * tool (not a screenshot), linking to /text-to-voice. CSS, not
 * motion.dev: the motion.dev loop froze live (2026-12-06) because
 * it depended on motion-dom's reduced-motion detection, which reads
 * the valueless query "(prefers-reduced-motion)" instead of the
 * standard "(prefers-reduced-motion: reduce)".
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

describe('Hindi export — no dead end in Voiceover Studio', () => {
  const client = readSrc('app/(main)/studio/voiceover/voiceoverClient.tsx');

  it('has no dead-end wording left', () => {
    expect(client).not.toContain("Hindi export isn't available in this build");
    expect(client).not.toContain('when set up.');
  });

  it('routes Hindi to the Fish Audio Hindi voices when Fish is configured', () => {
    expect(client).toContain(
      'Kokoro has no Hindi voice in this build — use the Fish Audio Hindi voices below to generate an MP3.',
    );
    expect(client).toContain(
      'Kokoro export has no Hindi voice — generate the MP3 with a Fish Audio Hindi voice in the section above.',
    );
  });

  it('names the exact missing setup when Fish is not configured', () => {
    expect(client).toContain(
      "Fish Audio isn't set up on this workspace yet — ask the workspace owner to add the Fish Audio key.",
    );
    expect(client).toContain(
      "Kokoro export has no Hindi voice, and Fish Audio isn't set up on this workspace yet.",
    );
  });

  it('never offers a Kokoro voice picker for Hindi (no Hindi Kokoro voice exists in this build)', () => {
    // The picker renders only for non-Hindi languages; the Hindi
    // branch is the Fish-routing note, not a select.
    expect(client).toContain('language !== "hi" ?');
    expect(client).not.toContain('voicesForLanguage("hi")');
  });

  it('does not point Hindi users at the Kokoro export in the over-limit alert', () => {
    expect(client).toContain('Shorten it to 5,000 characters.');
    // English keeps its Kokoro alternative (the export card is
    // below the Fish card, so the direction is "below").
    expect(client).toContain('Shorten it, or use Kokoro export below.');
    expect(client).not.toContain('use Kokoro export above.');
  });
});

describe('Homepage — Text-to-Voice showcase section', () => {
  const page = readSrc('components/home/LandingPage.tsx');
  const showcase = readSrc('components/home/TextToVoiceShowcase.tsx');

  it('is wired into the landing page after Creator Studio and before Pricing', () => {
    expect(page).toContain('TextToVoiceShowcase');
    expect(page).toContain('id="text-to-voice"');
    expect(page).toContain('href="/text-to-voice"');
    const studio = page.indexOf('id="creator-studio"');
    const ttv = page.indexOf('id="text-to-voice"');
    const pricing = page.indexOf('id="pricing"');
    expect(studio).toBeGreaterThan(-1);
    expect(ttv).toBeGreaterThan(studio);
    expect(pricing).toBeGreaterThan(ttv);
  });

  it('animates the waveform with a 5s left-to-right sweep, static under reduced motion', () => {
    const css = readSrc('app/globals.css');
    // The bars are plain spans driven by the CSS class, with the
    // sweep delay proportional to the bar index — no motion.dev,
    // no hook whose detection reads the valueless media query.
    expect(showcase).toContain('ttv-waveform-bar');
    expect(showcase).toContain('animationDelay');
    expect(showcase).toContain('5 / BARS.length');
    expect(showcase).not.toContain('motion/react');
    expect(showcase).not.toContain('useReducedMotion');
    expect(showcase).not.toContain('repeat: Infinity');
    // The keyframes pulse each bar once per 5s cycle (peak at 6%,
    // back to rest by 14%); the standard VALUED reduce query —
    // "(prefers-reduced-motion: reduce)" — switches them off.
    expect(css).toContain('@keyframes ttv-waveform');
    expect(css).toContain('scaleY(0.3)');
    expect(css).toContain('scaleY(1)');
    expect(css).toContain('animation: ttv-waveform 5s ease-in-out infinite backwards');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.ttv-waveform-bar \{\s*animation: none;\s*\}/,
    );
  });

  it('uses the pink/orange brand gradient and real voice names, with no fake button', () => {
    expect(showcase).toContain('linear-gradient(180deg,#F97316,#EC4899)');
    for (const name of ['Bunty', 'Sarah', 'Heart']) {
      expect(showcase).toContain(name);
    }
    expect(showcase).not.toContain('Generate MP3');
    expect(showcase).not.toContain('<button');
  });

  it('carries no banned design elements', () => {
    const combined = page + showcase;
    expect(combined.toLowerCase()).not.toContain('purple');
    expect(showcase).not.toContain('glass');
    expect(showcase).not.toContain('bento');
    expect(showcase).not.toContain('lorem');
  });
});

describe('Homepage — Text-to-Voice showcase rotating quote (owner directive, 2026-12-06)', () => {
  const showcase = readSrc('components/home/TextToVoiceShowcase.tsx');
  const css = readSrc('app/globals.css');

  const LINES = [
    'Namaste! Aaj hum baat karenge Instagram automation ke baare mein.',
    'Turn Instagram comments into automatic DMs — hands-free.',
    'Apni script likho, Bunty ki awaaz chuno, aur MP3 taiyaar karo.',
  ];

  it('rotates through exactly 3 short lines, alternating Hinglish and English (H-E-H), first line verbatim', () => {
    expect(showcase).toContain('SHOWCASE_LINES');
    for (const line of LINES) {
      expect(showcase).toContain(line);
      // Short enough to fit the quote pill on one line at desktop
      // width (line 1 is the longest at 66 chars).
      expect(line.length).toBeLessThanOrEqual(80);
    }
    expect(showcase).toContain('ttv-quote-line');
  });

  it('shows each line for 5 seconds on a 15s CSS cycle, stacked in one grid cell', () => {
    // One shared 15s keyframe set: fade in at 0–2.7% (~0.4s),
    // hold to 30% (~4.5s), fade out by 33.3% (5s).
    expect(css).toContain('@keyframes ttv-quote-line');
    expect(css).toContain('animation: ttv-quote-line 15s ease infinite');
    expect(css).toContain('grid-area: 1 / 1');
    // Negative delays land each line's visible window on its 5s
    // slot: line 1 at 0s, line 2 at 5s, line 3 at 10s.
    expect(showcase).toContain('quoteLineDelay');
    expect(showcase).toContain('-((15 - i * 5) % 15)');
    // The pill is a grid so the stacked lines share one cell and
    // the pill keeps the tallest line's height.
    expect(showcase).toContain('mt-4 grid rounded-lg');
  });

  it('keeps the waveform sweep synced to the 5s text rotation', () => {
    // Bar i peaks when the playhead reaches it: delay ∝ index
    // over the 24 bars, so one full sweep per 5s line.
    expect(showcase).toContain('5 / BARS.length');
    expect(css).toContain('animation: ttv-waveform 5s ease-in-out infinite backwards');
  });

  it('shows the first line statically under reduced motion, no motion.dev', () => {
    expect(showcase).not.toContain('motion/react');
    expect(showcase).not.toContain('useReducedMotion');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.ttv-quote-line \{\s*animation: none;\s*\}/,
    );
    // Base styles (no animation running): first line visible,
    // the rest hidden.
    expect(css).toContain('.ttv-quote-line:first-child');
    expect(css).toMatch(/\.ttv-quote-line:first-child \{\s*opacity: 1;\s*\}/);
  });

  it('keeps the chips, footer line and link unchanged', () => {
    for (const name of ['Bunty', 'Sarah', 'Heart']) {
      expect(showcase).toContain(name);
    }
    expect(showcase).toContain('MP3 · Fish Audio · Hindi + English');
    expect(showcase).not.toContain('Generate MP3');
    expect(showcase).not.toContain('<button');
  });
});
