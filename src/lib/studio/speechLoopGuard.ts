/**
 * Creator Studio — Whisper loop guards (ported from Captionit's
 * transcribe/speech.ts, same logic, same comments where they carry
 * the reasoning).
 *
 * Whisper loops on music and noise: it repeats the same phrase
 * until its token limit. These two guards stop it — one ends a
 * window's decoding the moment the token stream starts repeating
 * (a transformers.js StoppingCriteria), the other drops repeated
 * runs from the finished words so a loop never reaches the
 * transcript.
 */

/** Ends a window's decoding the moment Whisper starts repeating itself. */
export function isLooping(ids: ArrayLike<number | bigint>, maxPhrase = 20): boolean {
  const n = ids.length;
  for (let k = 1; k <= maxPhrase; k++) {
    const reps = k === 1 ? 8 : k === 2 ? 4 : 3;
    if (k * reps > n) break;
    let same = true;
    for (let i = 1; i < reps && same; i++) {
      for (let j = 0; j < k; j++) {
        if (ids[n - 1 - j] != ids[n - 1 - j - i * k]) {
          same = false;
          break;
        }
      }
    }
    if (same) return true;
  }
  return false;
}

const MAX_LOOP_WORDS = 16;

function sameRun(norm: string[], a: number, b: number, n: number): boolean {
  for (let k = 0; k < n; k++) if (!norm[a + k] || norm[a + k] !== norm[b + k]) return false;
  return true;
}

/** Drop repeated runs from finished words so a Whisper loop never reaches the transcript. */
export function dropRepeatedRuns<T extends { text: string }>(words: T[]): T[] {
  // keep \p{M} (combining marks): Devanagari vowel signs are marks, and stripping them would make distinct Hindi
  // words ("काल" vs "कल") compare equal, so real repetition could be misread as a Whisper loop.
  const norm = words.map((w) => w.text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ""));
  const drop = new Set<number>();
  // long phrases first, so a loop is judged as a whole and not as repeats of a piece of it
  const sizes = [...Array.from({ length: MAX_LOOP_WORDS - 4 }, (_, k) => MAX_LOOP_WORDS - k), 1, 2, 3, 4];
  for (const n of sizes) {
    const need = n === 1 ? 4 : 3;
    const long = n >= 5;
    for (let i = 0; i + n * need <= words.length; ) {
      let reps = 1;
      while (i + (reps + 1) * n <= words.length && sameRun(norm, i, i + reps * n, n)) reps++;
      if (reps >= need) {
        const keep = long ? 1 : 2;
        for (let j = i + keep * n; j < i + reps * n; j++) drop.add(j);
        if (long) {
          // a last copy that was cut off mid-phrase is part of the same loop
          const tail = i + reps * n;
          let k = 0;
          while (k < n - 1 && tail + k < words.length && norm[tail + k] && norm[tail + k] === norm[i + k]) k++;
          if (k >= Math.ceil(n / 2)) for (let j = 0; j < k; j++) drop.add(tail + j);
          i = tail + k;
        } else i += reps * n;
      } else i++;
    }
  }
  return drop.size ? words.filter((_, i) => !drop.has(i)) : words;
}

/** A word never runs longer than its text can plausibly take, and never past the audio. */
export function capWordEnd(text: string, start: number, end: number, audioSec: number): number {
  const longest = 0.6 + 0.12 * text.trim().length;
  return Math.max(start + 0.05, Math.min(end, start + longest, audioSec));
}
