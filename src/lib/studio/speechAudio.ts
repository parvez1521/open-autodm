/**
 * Creator Studio — speech-to-text audio helpers (2026-12-02).
 *
 * Pure audio plumbing shared by the speech worker (Mediabunny
 * extraction) and the main thread (the AudioContext fallback):
 * Whisper wants 16 kHz mono, so decoded planes are downmixed and
 * resampled here. The resampler is plain linear interpolation —
 * plenty for ASR input — and streams, so a long clip is never held
 * whole in memory at its source rate.
 */

export const SPEECH_SR = 16_000;

/** Max file the transcribe tool accepts (the file never leaves the device; this is a memory guard). */
export const SPEECH_MAX_BYTES = 50 * 1024 * 1024;
/** Max clip length the transcribe tool accepts, in seconds. */
export const SPEECH_MAX_DURATION_SEC = 15 * 60;

/** Accept list for the media file input: video and audio containers the browser can decode. */
export const SPEECH_MEDIA_ACCEPT =
  "video/*,audio/*,.mp4,.mov,.webm,.mkv,.mp3,.wav,.m4a,.ogg,.flac,.aac,.opus";

/** Mix channel planes down to one mono channel. */
export function downmixToMono(planes: Float32Array[]): Float32Array {
  if (planes.length === 0) return new Float32Array(0);
  if (planes.length === 1) return planes[0]!;
  const len = planes[0]!.length;
  const out = new Float32Array(len);
  for (const plane of planes) {
    for (let i = 0; i < len; i++) out[i]! += plane[i]! / planes.length;
  }
  return out;
}

/**
 * Streaming linear-interpolation resampler to 16 kHz. Feed source-rate
 * mono samples with push(); flush() drains the tail. Keeps the last
 * input sample across pushes so the interpolation never steps.
 */
export class LinearResampler {
  private carry: Float32Array = new Float32Array(0);
  private carryPos = 0; // fractional read position within carry, in input samples

  constructor(private readonly fromRate: number) {}

  push(input: Float32Array): Float32Array {
    const merged = new Float32Array(this.carry.length + input.length);
    merged.set(this.carry, 0);
    merged.set(input, this.carry.length);
    const out = this.interpolate(merged, this.carryPos);
    // Input position consumed by the output just produced; keep one
    // sample before it for the next push's interpolation.
    const consumed = this.carryPos + out.length / (SPEECH_SR / this.fromRate);
    const keepFrom = Math.max(0, Math.floor(consumed) - 1);
    this.carry = merged.slice(keepFrom);
    this.carryPos = consumed - keepFrom;
    return out;
  }

  flush(): Float32Array {
    const out = this.interpolate(this.carry, this.carryPos);
    this.carry = new Float32Array(0);
    this.carryPos = 0;
    return out;
  }

  private interpolate(buf: Float32Array, startPos: number): Float32Array {
    const ratio = SPEECH_SR / this.fromRate;
    const available = buf.length - startPos;
    if (available <= 0) return new Float32Array(0);
    const outLen = Math.floor(available * ratio);
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = startPos + i / ratio;
      const j = Math.floor(pos);
      const frac = pos - j;
      const a = buf[j] ?? 0;
      const b = buf[j + 1] ?? a;
      out[i] = a + (b - a) * frac;
    }
    return out;
  }
}

/**
 * Fallback for audio the worker's decoder can't read: the browser's
 * own decoder (needs the whole file in memory). Returns 16 kHz mono.
 */
export async function decodeAudioFallback(src: Blob): Promise<Float32Array> {
  const buf = await src.arrayBuffer();
  const ctx = new OfflineAudioContext({ numberOfChannels: 1, length: 1, sampleRate: SPEECH_SR });
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(buf);
  } catch {
    throw Object.assign(new Error("This file has no audio track the browser can read."), { code: "NO_AUDIO" });
  }
  if (audio.numberOfChannels === 1) return audio.getChannelData(0);
  const out = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const ch = audio.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i]! += ch[i]! / audio.numberOfChannels;
  }
  return out;
}

const AUDIO_EXTS = [".mp3", ".m4a", ".wav", ".ogg", ".flac", ".aac", ".opus"];
const VIDEO_EXTS = [".mp4", ".mov", ".webm", ".mkv"];

/** Synchronous file check: kind + size. Returns a one-line error or null. */
export function validateSpeechFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const knownExt = [...AUDIO_EXTS, ...VIDEO_EXTS].some((e) => name.endsWith(e));
  const knownType = file.type.startsWith("video/") || file.type.startsWith("audio/");
  if (!knownType && !knownExt) {
    return "Choose a video or audio file (MP4, MOV, WebM, MKV, MP3, M4A, WAV, OGG, FLAC, AAC).";
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > SPEECH_MAX_BYTES) {
    return "This file is over the 50 MB limit for this tool. Trim it and try again.";
  }
  return null;
}
