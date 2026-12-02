/**
 * Creator Studio — in-browser speech-to-text models (2026-12-02).
 *
 * The SAME models Captionit runs for English + Hinglish transcripts,
 * read from Captionit's own transcribe runtime
 * (open-caption-pr/apps/frontend/src/features/transcribe/runtime.ts)
 * and verified live against Hugging Face before this file was written:
 *
 *   English          onnx-community/whisper-base_timestamped
 *                    @ 608c49e61301901684bc36cac8f74b95ff6b5a8e, token "en"
 *   Hindi / Hinglish ishaan-g/whisper-hinglish-swift_timestamped
 *                    @ eb0fe25c3aba1799633033ad4a58ef0cad877606, token "en"
 *                    (ONNX export of Oriserve/Whisper-Hindi2Hinglish-Swift,
 *                    a Whisper-base fine-tune; Apache-2.0)
 *   Hindi (देवनागरी)  the SAME base_timestamped repo + revision as
 *                    English, token "hi" — no second download.
 *
 * 2026-12-03 — 20 more languages, same base model: Bengali, Tamil,
 * Telugu, Marathi, Gujarati, Punjabi, Urdu, Malayalam, Kannada,
 * Spanish, French, German, Portuguese, Italian, Dutch, Russian,
 * Arabic, Japanese, Korean, Chinese (Mandarin). Every one runs on
 * the stock whisper-base_timestamped export with its own Whisper
 * language token — no new model download, no second download at
 * all for a browser that has transcribed before. Tokens verified
 * against OpenAI Whisper's own language list
 * (openai/whisper whisper/tokenizer.py LANGUAGES, 100 entries):
 * bn, ta, te, mr, gu, pa, ur, ml, kn, es, fr, de, pt, it, nl,
 * ru, ar, ja, ko, zh are all valid whisper-base language codes.
 * The first three choices stay first: English, Hindi / Hinglish,
 * Hindi (देवनागरी).
 *
 * The `_timestamped` exports matter: they expose the decoder
 * cross-attention transformers.js needs for `return_timestamps:
 * "word"`. A stock export fails with "Model outputs must contain
 * cross attentions". Each model is ~90 MB, downloaded once and
 * cached by the browser afterwards.
 *
 * The Hinglish "en" token is CORRECT here and is NOT the old
 * Captionit bug: Oriserve trained the fine-tune with "en", so the
 * fine-tune writes Roman Hinglish under the English token. The bug
 * (fixed 2026-11-12) was forcing "en" on the STOCK base model for
 * Hinglish — which is why the tests below pin Hinglish to the
 * fine-tune repo and never to the stock repo.
 */

import type { TranscriptSegment } from "./types";

export type SpeechLanguage =
  | "en"
  | "hinglish"
  | "hindi"
  | "bengali"
  | "tamil"
  | "telugu"
  | "marathi"
  | "gujarati"
  | "punjabi"
  | "urdu"
  | "malayalam"
  | "kannada"
  | "spanish"
  | "french"
  | "german"
  | "portuguese"
  | "italian"
  | "dutch"
  | "russian"
  | "arabic"
  | "japanese"
  | "korean"
  | "chinese";

export interface SpeechModel {
  key: SpeechLanguage;
  /** Hugging Face repo id. */
  id: string;
  /** Pinned commit: a later upload to `main` can never change what users download. */
  revision: string;
  host: string;
  /** Whisper language token forced while decoding. */
  language: string;
  label: string;
  /**
   * Token budget per second of speech, to stop Whisper's loops on
   * music/noise without cutting real speech. Hinglish in Roman
   * letters needs ~2 tokens a word (English ~1.1), so its budget
   * is higher — same numbers Captionit uses.
   */
  tokensPerSecond: number;
  /** Approximate one-time download in MB, shown next to the language choice. */
  approxDownloadMb: number;
  /** Label for the language choice. */
  choiceLabel: string;
}

const HF = "https://huggingface.co/";

/** The stock export every language except Hinglish runs on. */
const BASE_ID = "onnx-community/whisper-base_timestamped";
const BASE_REVISION = "608c49e61301901684bc36cac8f74b95ff6b5a8e";

/** One entry per added language (2026-12-03): same base model + revision, its own Whisper token, no new download. */
const baseLanguage = (
  key: SpeechLanguage,
  language: string,
  label: string,
  choiceLabel: string
): SpeechModel => ({
  key,
  id: BASE_ID,
  revision: BASE_REVISION,
  host: HF,
  language,
  label,
  tokensPerSecond: 12,
  approxDownloadMb: 90,
  choiceLabel,
});

export const SPEECH_MODELS: Record<SpeechLanguage, SpeechModel> = {
  en: {
    key: "en",
    id: "onnx-community/whisper-base_timestamped",
    revision: "608c49e61301901684bc36cac8f74b95ff6b5a8e",
    host: HF,
    language: "en",
    label: "whisper-base (browser)",
    tokensPerSecond: 7,
    approxDownloadMb: 90,
    choiceLabel: "English",
  },
  hinglish: {
    key: "hinglish",
    id: "ishaan-g/whisper-hinglish-swift_timestamped",
    revision: "eb0fe25c3aba1799633033ad4a58ef0cad877606",
    host: HF,
    // Oriserve trained this fine-tune with "en": the token belongs
    // to the fine-tune, not to the stock model (see the header).
    language: "en",
    label: "hinglish-swift (browser)",
    tokensPerSecond: 12,
    approxDownloadMb: 90,
    choiceLabel: "Hindi / Hinglish (Roman letters)",
  },
  hindi: {
    key: "hindi",
    // The exact repo + revision English already downloads: the
    // files are identical, so this language costs no extra
    // download on a browser that has transcribed English before.
    id: "onnx-community/whisper-base_timestamped",
    revision: "608c49e61301901684bc36cac8f74b95ff6b5a8e",
    host: HF,
    language: "hi",
    label: "whisper-base · Hindi (browser)",
    tokensPerSecond: 12,
    approxDownloadMb: 90,
    choiceLabel: "Hindi (देवनागरी)",
  },
  bengali: baseLanguage("bengali", "bn", "whisper-base · Bengali (browser)", "Bengali (বাংলা)"),
  tamil: baseLanguage("tamil", "ta", "whisper-base · Tamil (browser)", "Tamil (தமிழ்)"),
  telugu: baseLanguage("telugu", "te", "whisper-base · Telugu (browser)", "Telugu (తెలుగు)"),
  marathi: baseLanguage("marathi", "mr", "whisper-base · Marathi (browser)", "Marathi (मराठी)"),
  gujarati: baseLanguage("gujarati", "gu", "whisper-base · Gujarati (browser)", "Gujarati (ગુજરાતી)"),
  punjabi: baseLanguage("punjabi", "pa", "whisper-base · Punjabi (browser)", "Punjabi (ਪੰਜਾਬੀ)"),
  urdu: baseLanguage("urdu", "ur", "whisper-base · Urdu (browser)", "Urdu (اردو)"),
  malayalam: baseLanguage("malayalam", "ml", "whisper-base · Malayalam (browser)", "Malayalam (മലയാളം)"),
  kannada: baseLanguage("kannada", "kn", "whisper-base · Kannada (browser)", "Kannada (ಕನ್ನಡ)"),
  spanish: baseLanguage("spanish", "es", "whisper-base · Spanish (browser)", "Spanish (Español)"),
  french: baseLanguage("french", "fr", "whisper-base · French (browser)", "French (Français)"),
  german: baseLanguage("german", "de", "whisper-base · German (browser)", "German (Deutsch)"),
  portuguese: baseLanguage("portuguese", "pt", "whisper-base · Portuguese (browser)", "Portuguese (Português)"),
  italian: baseLanguage("italian", "it", "whisper-base · Italian (browser)", "Italian (Italiano)"),
  dutch: baseLanguage("dutch", "nl", "whisper-base · Dutch (browser)", "Dutch (Nederlands)"),
  russian: baseLanguage("russian", "ru", "whisper-base · Russian (browser)", "Russian (Русский)"),
  arabic: baseLanguage("arabic", "ar", "whisper-base · Arabic (browser)", "Arabic (العربية)"),
  japanese: baseLanguage("japanese", "ja", "whisper-base · Japanese (browser)", "Japanese (日本語)"),
  korean: baseLanguage("korean", "ko", "whisper-base · Korean (browser)", "Korean (한국어)"),
  chinese: baseLanguage("chinese", "zh", "whisper-base · Chinese (browser)", "Chinese (Mandarin) (中文)"),
};

/** The languages the transcribe screen offers, in display order. */
export const SPEECH_LANGUAGE_CHOICES: SpeechModel[] = [
  SPEECH_MODELS.en,
  SPEECH_MODELS.hinglish,
  SPEECH_MODELS.hindi,
  SPEECH_MODELS.bengali,
  SPEECH_MODELS.tamil,
  SPEECH_MODELS.telugu,
  SPEECH_MODELS.marathi,
  SPEECH_MODELS.gujarati,
  SPEECH_MODELS.punjabi,
  SPEECH_MODELS.urdu,
  SPEECH_MODELS.malayalam,
  SPEECH_MODELS.kannada,
  SPEECH_MODELS.spanish,
  SPEECH_MODELS.french,
  SPEECH_MODELS.german,
  SPEECH_MODELS.portuguese,
  SPEECH_MODELS.italian,
  SPEECH_MODELS.dutch,
  SPEECH_MODELS.russian,
  SPEECH_MODELS.arabic,
  SPEECH_MODELS.japanese,
  SPEECH_MODELS.korean,
  SPEECH_MODELS.chinese,
];

export type SpeechDevice = "webgpu" | "wasm";
type SpeechDtype = "fp16" | "q4f16" | "q8";
export interface SpeechRuntime {
  device: SpeechDevice;
  dtype: { encoder_model: SpeechDtype; decoder_model_merged: SpeechDtype };
}

export const speechRuntimeFor = (device: SpeechDevice): SpeechRuntime => ({
  device,
  dtype:
    device === "webgpu"
      ? { encoder_model: "fp16", decoder_model_merged: "q4f16" }
      : { encoder_model: "q8", decoder_model_merged: "q8" },
});

/** Phones and low-memory devices always get the quantized WASM runtime: a mobile GPU driver crash kills the whole tab. */
export function isConstrainedDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  if (/Android|webOS|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent ?? "")) return true;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return mem !== undefined && mem <= 4;
}

export async function hasWebgpuF16(): Promise<boolean> {
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu;
    const adapter = gpu ? await gpu.requestAdapter() : null;
    return !!adapter?.features.has("shader-f16");
  } catch {
    return false;
  }
}

/** One timed word from the model, in seconds on the clip's clock. */
export interface SpeechWord {
  text: string;
  startSec: number;
  endSec: number;
}

const MAX_SEGMENT_SEC = 8;
const MAX_SEGMENT_WORDS = 16;
/** A silence at least this long starts a new segment. */
const SEGMENT_GAP_SEC = 0.9;

/**
 * Group word timings into readable segments for the TranscriptDoc —
 * Captionit's standalone rule: a new segment after a ≥900 ms gap,
 * after 8 s, or after 16 words. Deterministic and unit-tested.
 */
export function wordsToSegments(words: SpeechWord[]): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  let current: SpeechWord[] = [];
  const flush = () => {
    if (current.length === 0) return;
    const first = current[0]!;
    const last = current[current.length - 1]!;
    segments.push({
      startSec: first.startSec,
      endSec: last.endSec,
      text: current.map((w) => w.text).join(" ").replace(/\s+/g, " ").trim(),
    });
    current = [];
  };
  for (const word of words) {
    if (!word.text.trim()) continue;
    if (current.length > 0) {
      const first = current[0]!;
      const prev = current[current.length - 1]!;
      const gap = word.startSec - prev.endSec;
      const span = word.endSec - first.startSec;
      if (gap >= SEGMENT_GAP_SEC || span > MAX_SEGMENT_SEC || current.length >= MAX_SEGMENT_WORDS) {
        flush();
      }
    }
    current.push(word);
  }
  flush();
  return segments.filter((s) => s.text.length > 0);
}

export type SpeechErrorCode = "NO_AUDIO" | "AUDIO_UNSUPPORTED" | "LOAD_FAILED" | "TRANSCRIBE_FAILED";

/** One-line, honest error text for a failed transcription run. */
export function speechErrorMessage(code: SpeechErrorCode | string): string {
  switch (code) {
    case "NO_AUDIO":
      return "This file has no audio track to transcribe.";
    case "AUDIO_UNSUPPORTED":
      return "This browser can't decode this file's audio. Try an MP4, MP3 or WAV file.";
    case "LOAD_FAILED":
      return "The speech model couldn't download. Check your connection and try again.";
    default:
      return "Transcription failed. Try again, or try a shorter clip.";
  }
}
