/// <reference lib="webworker" />
/**
 * Creator Studio — Whisper in a Web Worker (transformers.js).
 *
 * The speech model runs here so the page stays smooth. The model
 * downloads once (~90 MB) and is cached by the browser (Cache
 * Storage). No audio ever leaves the device.
 *
 * transformers.js itself loads from the jsDelivr CDN at first use
 * (dynamic import, webpackIgnore) instead of being bundled: bundling
 * it pulls onnxruntime-web's 26.8 MB threaded WASM into the
 * Cloudflare Worker build, over the 25 MiB per-file asset cap, and
 * the deploy fails. The CDN build is transformers' own web build
 * (transformers.web.js) with its imports rewritten to the CDN, so
 * the WASM runtime loads from there too. The model files still come
 * from Hugging Face, and everything is cached by the browser.
 *
 * Pipeline:
 *   1. the model loads while the audio decodes (Mediabunny streams
 *      the audio track to 16 kHz mono; the whole file is never held
 *      in memory),
 *   2. the pipeline transcribes with its built-in 30 s chunking
 *      (5 s stride) and returns word-level timestamps — possible
 *      only because the models are `_timestamped` exports,
 *   3. words are posted as they arrive ("partial") and once more
 *      whole at the end ("done").
 *
 * WebGPU (fp16 encoder, q4f16 decoder) when the GPU supports f16
 * shaders, otherwise WASM with 8-bit weights. A GPU that fails to
 * compile, or loses its device mid-run, falls back to WASM.
 */

import { SPEECH_MODELS, hasWebgpuF16, isConstrainedDevice, speechRuntimeFor, type SpeechDevice, type SpeechLanguage } from "./speechModels";
import { capWordEnd, dropRepeatedRuns, isLooping } from "./speechLoopGuard";
import { LinearResampler, SPEECH_MAX_DURATION_SEC, SPEECH_SR, downmixToMono } from "./speechAudio";

/**
 * transformers.js, loaded from its pinned CDN build at first use.
 * The package stays in dependencies for its types; nothing in the
 * app imports it statically, so webpack never bundles it (and its
 * oversized onnxruntime-web WASM never lands in the Worker build).
 */
const TRANSFORMERS_CDN_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0/+esm";
type TransformersModule = typeof import("@huggingface/transformers");
let transformersPromise: Promise<TransformersModule> | null = null;
function loadTransformers(): Promise<TransformersModule> {
  transformersPromise ??= (async () => {
    // webpackIgnore: the URL is fetched at runtime, never bundled.
    const mod = (await import(/* webpackIgnore: true */ TRANSFORMERS_CDN_URL)) as TransformersModule;
    mod.env.allowLocalModels = false;
    return mod;
  })();
  return transformersPromise;
}

export type SpeechWorkerWord = { text: string; startMs: number; endMs: number };
export type In =
  | { type: "run"; model: SpeechLanguage; file: Blob | null; audio?: Float32Array; language: string | null; forceWasm?: boolean }
  | { type: "preload"; model: SpeechLanguage; forceWasm?: boolean };
export type Out =
  | { type: "status"; stage: "audio" | "download" | "load" | "transcribe"; progress: number; device?: string }
  | { type: "partial"; words: SpeechWorkerWord[]; progress: number; device: string; final?: boolean }
  | { type: "done"; device: string; durationMs: number }
  | { type: "gpu-broken"; reason: string }
  | { type: "error"; message: string; code?: string };

const post = (m: Out) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m);
const coded = (code: string, message: string) => Object.assign(new Error(message), { code });

/** The pipeline's call shape, typed loosely on purpose: the exact
 *  option types moved between transformers.js v3 and v4, and this
 *  cast keeps the call explicit without pinning to one version's
 *  names. */
type AsrCall = (
  audio: Float32Array,
  opts: {
    return_timestamps: "word";
    chunk_length_s: number;
    stride_length_s: number;
    max_new_tokens: number;
    stopping_criteria: unknown;
    language?: string;
    task: "transcribe";
    chunk_callback?: (chunk: { text: string; timestamp: [number, number | null] }) => void;
  }
) => Promise<{ text: string; chunks?: Array<{ text: string; timestamp: [number, number | null] }> }>;

let asr: AsrCall | null = null;
/** which model `asr` / `loading` hold: one model in memory at a time */
let loadedFor: SpeechLanguage | null = null;
let device: SpeechDevice = "wasm";
let loading: Promise<AsrCall> | null = null;
/** the model the current run wants */
let wanted: SpeechLanguage = "en";

/** Ends a window's decoding the moment Whisper starts repeating itself. Created lazily once transformers.js has loaded (its StoppingCriteria base class comes from the CDN module). */
let stopLoops: unknown = null;
function getStopLoops(mod: TransformersModule): unknown {
  if (!stopLoops) {
    const Base = mod.StoppingCriteria;
    stopLoops = new (class extends Base {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      _call(inputIds: (number | bigint)[][]): boolean[] {
        return inputIds.map((ids) => isLooping(ids));
      }
    })();
  }
  return stopLoops;
}

function load(forceWasm = false): Promise<AsrCall> {
  if (loadedFor !== wanted) {
    const old = asr;
    const pending = loading;
    asr = null;
    loading = null;
    loadedFor = wanted;
    void (old as unknown as { dispose?: () => Promise<void> } | null)?.dispose?.().catch(() => undefined);
    void pending?.then((m) => (m as unknown as { dispose?: () => Promise<void> }).dispose?.()).catch(() => undefined);
  }
  if (asr) return Promise.resolve(asr);
  if (!forceWasm && loading) return loading;
  const p = loadModel(forceWasm).finally(() => {
    if (loading === p) loading = null;
  });
  if (!forceWasm) loading = p;
  return p;
}

async function loadModel(forceWasm: boolean): Promise<AsrCall> {
  if (asr) return asr;
  const spec = SPEECH_MODELS[wanted];
  const mod = await loadTransformers();
  const { env, pipeline } = mod;
  getStopLoops(mod);
  // WASM threads need SharedArrayBuffer, which only exists when the page is cross-origin isolated.
  // Phones/low-memory devices stay on ONE thread: extra WASM threads multiply the runtime's memory.
  const wasm = env.backends.onnx.wasm;
  if (isConstrainedDevice()) {
    if (wasm) wasm.numThreads = 1;
  } else if (self.crossOriginIsolated && wasm) {
    wasm.numThreads = Math.min(8, Math.max(2, (navigator.hardwareConcurrency || 4) - 1));
  }
  device = forceWasm ? "wasm" : (await hasWebgpuF16()) ? "webgpu" : "wasm";
  // per-file byte progress -> one overall download percentage
  const files = new Map<string, { loaded: number; total: number }>();
  const onProgress = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
    if (p.status !== "progress" || !p.file || !p.total) return;
    files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
    let l = 0;
    let t = 0;
    files.forEach((f) => {
      l += f.loaded;
      t += f.total;
    });
    post({ type: "status", stage: "download", progress: t ? l / t : 0, device });
  };
  const make = (dev: SpeechDevice) => {
    env.remoteHost = spec.host;
    return pipeline("automatic-speech-recognition", spec.id, {
      device: dev,
      dtype: speechRuntimeFor(dev).dtype,
      revision: spec.revision,
      progress_callback: onProgress,
    }) as unknown as Promise<AsrCall>;
  };
  let made: AsrCall;
  try {
    made = await make(device);
  } catch (e) {
    if (device !== "webgpu") throw e;
    post({ type: "gpu-broken", reason: e instanceof Error ? e.message.slice(0, 200) : "compile failed" });
    device = "wasm"; // some GPUs advertise f16 but fail to compile the graph
    made = await make("wasm");
  }
  // the creator switched language while this one was loading: it's no longer wanted
  if (loadedFor !== spec.key) {
    void (made as unknown as { dispose?: () => Promise<void> }).dispose?.().catch(() => undefined);
    return load(forceWasm);
  }
  asr = made;
  post({ type: "status", stage: "load", progress: 1, device });
  return asr;
}

/** Decode the audio track and stream it through the resampler: 16 kHz mono, never the whole file in memory. */
async function extractAudio(file: Blob, onProgress?: (p: number) => void): Promise<Float32Array> {
  const { Input, BlobSource, ALL_FORMATS, AudioSampleSink } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw coded("NO_AUDIO", "This file has no audio track.");
  if (!(await track.canDecode().catch(() => false))) {
    throw coded("AUDIO_UNSUPPORTED", "This browser can't decode this audio format.");
  }
  const total = await input.computeDuration().catch(() => 0);
  const sink = new AudioSampleSink(track);
  const chunks: Float32Array[] = [];
  let emitted = 0;
  let resampler: LinearResampler | null = null;
  // Gaps in the media clock (edit lists, codec priming) pad with
  // silence so word timestamps stay on the clip's clock instead of
  // compressing together.
  let expectedTs: number | null = null;
  let lastPost = 0;
  const pushChunk = (part: Float32Array) => {
    if (!part.length) return;
    chunks.push(part);
    emitted += part.length;
  };
  try {
    for await (const sample of sink.samples()) {
      const planes: Float32Array[] = [];
      for (let c = 0; c < sample.numberOfChannels; c++) {
        const plane = new Float32Array(sample.numberOfFrames);
        sample.copyTo(plane, { planeIndex: c, format: "f32-planar" });
        planes.push(plane);
      }
      resampler ??= new LinearResampler(sample.sampleRate);
      const mono = downmixToMono(planes);
      const ts = sample.timestamp;
      if (expectedTs === null) {
        expectedTs = ts;
      } else if (ts - expectedTs > 0.05) {
        // a gap: pad it with silence at the source rate
        const gapSamples = Math.round((ts - expectedTs) * sample.sampleRate);
        if (gapSamples > 0) pushChunk(resampler.push(new Float32Array(gapSamples)));
      }
      expectedTs = ts + sample.numberOfFrames / sample.sampleRate;
      pushChunk(resampler.push(mono));
      sample.close();
      const now = performance.now();
      if (total && now - lastPost > 250) {
        lastPost = now;
        onProgress?.(Math.min(1, ts / total));
      }
    }
    if (resampler) pushChunk(resampler.flush());
  } catch (e) {
    if ((e as { code?: string }).code) throw e;
    throw coded("AUDIO_UNSUPPORTED", e instanceof Error ? e.message : "audio decode failed");
  } finally {
    input.dispose?.();
  }
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  if (!out.length) throw coded("NO_AUDIO", "This file has no audio.");
  return out;
}

type Chunk = { text: string; timestamp: [number, number | null] };

/** One full run through the model (falls back from a failed GPU to the processor), words on the clip's clock. */
async function runModel(
  audio: Float32Array,
  language: string | null,
  onPartial?: (words: SpeechWorkerWord[], progress: number) => void
): Promise<SpeechWorkerWord[]> {
  let model = await load();
  const seconds = audio.length / SPEECH_SR;
  const opts = {
    return_timestamps: "word" as const,
    task: "transcribe" as const,
    // Whisper loops until its token limit on music or noise; cap it near the fastest speech that fits the audio
    max_new_tokens: Math.min(440, Math.ceil(seconds * SPEECH_MODELS[wanted].tokensPerSecond) + 20),
    stopping_criteria: stopLoops,
    chunk_length_s: 30,
    stride_length_s: 5,
    ...(language ? { language } : {}),
    chunk_callback: (c: Chunk) => {
      if (!c.text.trim()) return;
      const [a, b] = c.timestamp;
      const end = capWordEnd(c.text, a, b ?? a + 0.3, seconds);
      onPartial?.([{ text: c.text, startMs: a * 1000, endMs: end * 1000 }], Math.min(1, (b ?? a) / seconds));
    },
  };
  let out: { chunks?: Chunk[] };
  try {
    out = await model(audio, opts);
  } catch (gpuErr) {
    // the graphics card ran out of memory (or lost its device): carry on with the processor instead
    if (device !== "webgpu") throw gpuErr;
    post({ type: "gpu-broken", reason: gpuErr instanceof Error ? gpuErr.message.slice(0, 200) : "device lost" });
    try {
      await (asr as unknown as { dispose?: () => Promise<void> } | null)?.dispose?.();
    } catch {
      /* the GPU may already be gone */
    }
    asr = null;
    model = await load(true);
    out = await model(audio, opts);
  }
  const words: SpeechWorkerWord[] = [];
  for (const c of out.chunks ?? []) {
    if (!c.text.trim()) continue;
    const [a, b] = c.timestamp;
    const end = capWordEnd(c.text, a, b ?? a + 0.3, seconds);
    words.push({ text: c.text, startMs: a * 1000, endMs: end * 1000 });
  }
  return dropRepeatedRuns(words);
}

self.onmessage = async (e: MessageEvent<In>) => {
  wanted = e.data.model;
  if (e.data.type === "preload") {
    load(e.data.forceWasm).catch(() => {
      /* the real run retries and reports the error */
    });
    return;
  }
  try {
    const { file, language } = e.data;
    const forceWasm = !!e.data.forceWasm;
    // start the model while the audio decodes: the slower of the two sets the pace, not their sum
    const modelReady = load(forceWasm);
    modelReady.catch(() => {
      /* awaited below; avoids an unhandled rejection while audio is still decoding */
    });
    let audio: Float32Array;
    if (e.data.audio) {
      audio = e.data.audio;
      post({ type: "status", stage: "audio", progress: 1 });
    } else if (file) {
      post({ type: "status", stage: "audio", progress: 0 });
      audio = await extractAudio(file, (p) => post({ type: "status", stage: "audio", progress: p }));
      post({ type: "status", stage: "audio", progress: 1 });
    } else {
      throw coded("NO_AUDIO", "No audio was provided.");
    }
    const durationMs = (audio.length / SPEECH_SR) * 1000;
    if (durationMs > SPEECH_MAX_DURATION_SEC * 1000) {
      throw coded(
        "DURATION",
        `This file is ${Math.ceil(durationMs / 60000)} minutes long. Transcribe handles up to 15 minutes for now.`
      );
    }
    await modelReady;
    post({ type: "status", stage: "transcribe", progress: 0, device });
    const words = await runModel(audio, language, (partial, p) =>
      post({ type: "partial", words: partial, progress: p, device })
    );
    post({ type: "status", stage: "transcribe", progress: 1, device });
    // the final word list is the source of truth (chunk_callback
    // partials are progress display only): the client replaces
    // everything it accumulated with this one
    post({ type: "partial", words, progress: 1, device, final: true });
    post({ type: "done", device, durationMs });
  } catch (err) {
    post({
      type: "error",
      message: err instanceof Error ? err.message : String(err),
      code: (err as { code?: string }).code,
    });
  }
};
