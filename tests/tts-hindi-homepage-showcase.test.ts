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

  it('animates the waveform with looping CSS keyframes, static under reduced motion', () => {
    const css = readSrc('app/globals.css');
    // The bars are plain spans driven by the CSS class, staggered
    // by inline animation-delay — no motion.dev, no hook whose
    // detection reads the valueless media query.
    expect(showcase).toContain('ttv-waveform-bar');
    expect(showcase).toContain('animationDelay');
    expect(showcase).not.toContain('motion/react');
    expect(showcase).not.toContain('useReducedMotion');
    expect(showcase).not.toContain('repeat: Infinity');
    // The keyframes loop the bars (same 1.4s + scaleY shape the
    // motion version had); the standard VALUED reduce query —
    // "(prefers-reduced-motion: reduce)" — switches them off.
    expect(css).toContain('@keyframes ttv-waveform');
    expect(css).toContain('scaleY(0.35)');
    expect(css).toContain('scaleY(1)');
    expect(css).toContain('animation: ttv-waveform 1.4s ease-in-out infinite');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.ttv-waveform-bar \{\s*animation: none;\s*\}\s*\}/,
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
