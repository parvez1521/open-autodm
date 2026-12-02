/**
 * Creator Studio — in-browser speech-to-text client (2026-12-02).
 *
 * Owns the speech worker (speechWorker.ts) for one transcription
 * run: the model downloads once into the browser cache, progress
 * comes from the worker's real status events — never invented. No
 * project, no server job, no upload.
 *
 * Decode fallback, mirrored from Captionit's standalone transcribe:
 * when the worker's decoder can't read the audio (AUDIO_UNSUPPORTED
 * / NO_AUDIO), the browser's own decoder (decodeAudioFallback) is
 * tried once and the run restarts with raw audio. A file with
 * genuinely no audio ends as an error here — the Studio shows the
 * one-line message instead of an empty transcript.
 */

import { decodeAudioFallback } from "./speechAudio";
import { SPEECH_MODELS, speechErrorMessage, type SpeechLanguage } from "./speechModels";
import type { SpeechWord } from "./speechModels";
import type { In, Out } from "./speechWorker";

export type SpeechStage = "audio" | "download" | "load" | "transcribe";

export const SPEECH_STAGE_LABELS: Record<SpeechStage, string> = {
  audio: "Reading audio",
  download: "Downloading speech model",
  load: "Loading model",
  transcribe: "Transcribing",
};

export interface SpeechTranscribeEvents {
  onStatus: (stage: SpeechStage, progress: number, device?: string) => void;
  onPartial: (words: SpeechWord[], progress: number) => void;
}

export interface SpeechTranscribeResult {
  words: SpeechWord[];
  durationMs: number;
  device: string;
}

export interface SpeechTranscribeRun {
  promise: Promise<SpeechTranscribeResult>;
  cancel: () => void;
}

/** Can this browser run it at all? (Web Workers + WebAssembly.) */
export const canTranscribeInBrowser = () =>
  typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined";

/** The Whisper language token for a run: the choice on the page is always explicit, so the model's token is used. */
export function speechLanguageToken(language: SpeechLanguage): string {
  return SPEECH_MODELS[language].language;
}

const aborted = () => Object.assign(new Error("Transcription cancelled."), { code: "ABORTED" });

export function runSpeechTranscribe(
  file: Blob,
  language: SpeechLanguage,
  events: SpeechTranscribeEvents
): SpeechTranscribeRun {
  const token = speechLanguageToken(language);
  let worker: Worker | null = null;
  let settled = false;
  let rejectFn: ((e: Error) => void) | null = null;
  let words: SpeechWord[] = [];
  let durationMs = 0;
  let device = "";

  const promise = new Promise<SpeechTranscribeResult>((resolve, reject) => {
    rejectFn = reject;
    if (!canTranscribeInBrowser()) {
      reject(new Error("This browser can't run transcription (it needs Web Workers and WebAssembly)."));
      return;
    }
    worker = new Worker(new URL("./speechWorker.ts", import.meta.url), { type: "module" });
    let fallbackTried = false;
    const start = (audio?: Float32Array) => {
      const msg: In = {
        type: "run",
        model: language,
        file: audio ? null : file,
        ...(audio ? { audio } : {}),
        language: token,
      };
      worker!.postMessage(msg, audio ? [audio.buffer] : []);
    };
    worker.onmessage = (e: MessageEvent<Out>) => {
      const m = e.data;
      if (m.type === "status") {
        events.onStatus(m.stage, m.progress, m.device);
        if (m.device) device = m.device;
      } else if (m.type === "partial") {
        // chunk partials accumulate; the final message replaces
        // everything with the model's whole word list
        words = m.final ? m.words.map(toSpeechWord) : [...words, ...m.words.map(toSpeechWord)];
        events.onPartial(words, m.progress);
      } else if (m.type === "done") {
        if (settled) return;
        settled = true;
        durationMs = m.durationMs || durationMs;
        worker?.terminate();
        resolve({ words, durationMs, device: m.device || device });
      } else if (m.type === "error") {
        if (settled) return;
        if (!fallbackTried && (m.code === "AUDIO_UNSUPPORTED" || m.code === "NO_AUDIO")) {
          fallbackTried = true;
          words = [];
          durationMs = 0;
          decodeAudioFallback(file).then(
            (audio) => {
              if (!settled) start(audio);
            },
            (err: unknown) => {
              if (settled) return;
              settled = true;
              worker?.terminate();
              reject(new Error(speechErrorMessage((err as { code?: string }).code ?? "NO_AUDIO")));
            }
          );
          return;
        }
        settled = true;
        worker?.terminate();
        // A failed model download surfaces as a raw fetch TypeError ("Failed to fetch").
        // Say it in plain words: the raw error tells an offline user nothing.
        if (/network|fetch|load failed|failed to fetch/i.test(m.message)) {
          reject(Object.assign(new Error(speechErrorMessage("LOAD_FAILED")), { code: "LOAD_FAILED" }));
          return;
        }
        if (m.code === "DURATION") {
          reject(Object.assign(new Error(m.message), { code: "DURATION" }));
          return;
        }
        reject(Object.assign(new Error(speechErrorMessage(m.code ?? "TRANSCRIBE_FAILED")), { code: m.code }));
      }
      // "gpu-broken" needs no action: the worker retries on WASM itself.
    };
    worker.onerror = () => {
      if (settled) return;
      settled = true;
      worker?.terminate();
      reject(new Error("The speech worker stopped unexpectedly. Try again."));
    };
    start();
  });

  return {
    promise,
    cancel: () => {
      if (settled) return;
      settled = true;
      worker?.terminate();
      worker = null;
      rejectFn?.(aborted());
    },
  };
}

function toSpeechWord(w: { text: string; startMs: number; endMs: number }): SpeechWord {
  return { text: w.text, startSec: w.startMs / 1000, endSec: w.endMs / 1000 };
}
