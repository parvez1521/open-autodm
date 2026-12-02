/**
 * Creator Studio — "All voices" page helpers (2026-12-02).
 *
 * Pure, unit-tested pieces behind /studio/voices: the two free
 * voice catalogues grouped for display, and the `?voice=<id>`
 * deep link the page uses to open a voice in Voiceover Studio.
 *
 * SINGLE SOURCE OF TRUTH: the voice lists live where they always
 * have — Fish in src/lib/studio/fishAudio.ts (FISH_VOICES, 21
 * curated voices) and Kokoro in src/lib/studio/voiceover.ts
 * (KOKORO_VOICES, the library's real 28). Nothing here copies an
 * id, a name or a count — every helper reads those lists, so a
 * catalogue change shows up on the page with no second edit.
 *
 * The user's own cloned voices are deliberately NOT here — they
 * stay in "My cloned voices" inside Voiceover Studio.
 */

import {
  FISH_VOICES,
  fishVoicesForSampleLanguage,
  getFishVoice,
  type FishVoice,
} from "./fishAudio";
import {
  KOKORO_VOICES,
  getVoice,
  voicesForLanguage,
} from "./voiceover";
import type { VoiceLanguage, VoiceOption } from "./types";

/** Fish Audio voices, grouped by their preview language. Bunty is
 * first in the Hindi group because FISH_VOICES lists it first. */
export function fishVoicesByGroup(): { en: FishVoice[]; hi: FishVoice[] } {
  return {
    en: fishVoicesForSampleLanguage("en"),
    hi: fishVoicesForSampleLanguage("hi"),
  };
}

/** Kokoro-82M voices, grouped by accent. */
export function kokoroVoicesByGroup(): {
  "en-US": VoiceOption[];
  "en-GB": VoiceOption[];
} {
  return {
    "en-US": voicesForLanguage("en-US"),
    "en-GB": voicesForLanguage("en-GB"),
  };
}

/** Total free sample voices on the page (Fish + Kokoro). */
export function allVoicesCount(): number {
  return FISH_VOICES.length + KOKORO_VOICES.length;
}

export type VoiceoverVoiceSelection =
  | { engine: "fish"; voiceId: string; language: VoiceLanguage }
  | { engine: "kokoro"; voiceId: string; language: VoiceLanguage };

/**
 * Resolve a `?voice=<id>` deep link to the voice it names, plus the
 * language tab Voiceover Studio must switch to. Fish ids are
 * 32-hex model ids, Kokoro ids are af_/am_/bf_/bm_ names — the two
 * catalogues cannot collide, so Fish is checked first. Unknown,
 * empty or missing ids resolve to null (the tool keeps its default
 * voice instead of breaking).
 */
export function resolveVoiceoverVoice(
  voiceId: string | undefined | null
): VoiceoverVoiceSelection | null {
  const id = voiceId?.trim();
  if (!id) return null;
  const fish = getFishVoice(id);
  if (fish) {
    return {
      engine: "fish",
      voiceId: fish.id,
      language: fish.sampleLanguage === "hi" ? "hi" : "en-US",
    };
  }
  const kokoro = getVoice(id);
  if (kokoro) {
    return { engine: "kokoro", voiceId: kokoro.id, language: kokoro.language };
  }
  return null;
}

/** Deep link from a voice card to Voiceover Studio, pre-selecting it. */
export function voiceoverHrefForVoice(voiceId: string): string {
  return `/studio/voiceover?voice=${encodeURIComponent(voiceId)}`;
}

/**
 * Fixed sample text for Kokoro (browser-speech) previews on the
 * All voices page. It plays through the browser's built-in speech,
 * not the Kokoro voice itself — the page says so next to the
 * preview, and the Kokoro voice applies when a WAV is exported.
 */
export const KOKORO_PREVIEW_TEXT =
  "Hello! This is a quick preview of this voice. It sounds natural and clear.";
