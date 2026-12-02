/**
 * Creator Studio — Fish Audio TTS client (Programme S2 follow-up).
 *
 * Server-side only: the Fish API key lives in the FISH_AUDIO_API_KEY
 * worker secret and never reaches the browser. The client is built
 * with injected fetch so it is fully unit-testable (same pattern as
 * src/lib/studio/groq.ts).
 *
 * API facts (verified against docs.fish.audio + the live /model API,
 * 2026-12-02):
 *  - POST https://api.fish.audio/v1/tts, `Authorization: Bearer <key>`,
 *    `Content-Type: application/json`, and the `model` HTTP HEADER
 *    (never the JSON body). A missing or misspelled model header makes
 *    the server fall back to paid s2.1-pro and 402 when there is no
 *    API credit — the header value is pinned by unit test.
 *  - Body: { text, reference_id (the voice model _id), format: "mp3" }.
 *    Success is raw audio bytes (no JSON wrapper); errors are JSON
 *    { status, message }.
 *  - Free model `s2.1-pro-free` is $0 per 1M UTF-8 bytes on the
 *    official pricing page (docs.fish.audio, updated 2026-12-01),
 *    fair-use, no SLA, and can change with notice. Paid fallback
 *    `s2.1-pro` is $15 per 1M UTF-8 bytes (~$1.25/hr of English
 *    speech), pay-as-you-go — it is documented here only and NEVER
 *    auto-used: a 402 means the free model did not apply, and the
 *    route surfaces `quota_reached` instead of spending money.
 *  - Voices: GET https://api.fish.audio/model is public (no key).
 *
 * THE CATALOGUE IS CURATED, not the whole library: 21 voices picked
 * 2026-12-02 from the live public list (verified IDs, authors, tags
 * and usage counts). Rules: Fish Official voices first (Fish's own),
 * then the owner's reel voice Bunty; no celebrity or character
 * clones (no impersonation risk); community voices show their author
 * in the UI. Bunty is the voice the owner already uses for his reels
 * (_id 6366ea69a97d41ada9eb855a64e56fba, Suman Chaudhary, hi+en).
 *
 * VOICE CLONING (added 2026-12-02): POST /model with multipart
 * form-data (type=tts, title, visibility=private ALWAYS,
 * train_mode=fast, voices=@sample, optional texts[] transcript).
 * Returns the model _id + state (created → trained / failed);
 * the id is used as reference_id in TTS like any library voice.
 * Clones land in the OWNER's Fish account (the worker key is his),
 * so the Studio stores one row per clone per user in the DB
 * (see src/lib/studio/fishClones.ts) and caps at 3 clones/user.
 * The instant-clone path (reference audio inline per TTS call via
 * `references`) is deliberately NOT built — persistent models only.
 */

export const FISH_TTS_URL = "https://api.fish.audio/v1/tts";

/** Fish voice-model API (cloning): create / fetch / delete models. */
export const FISH_MODEL_URL = "https://api.fish.audio/model";

/** Free model — $0, fair-use, no SLA (see header). */
export const FISH_FREE_MODEL = "s2.1-pro-free";

/** Paid fallback — documented only, NEVER auto-used (see header). */
export const FISH_PAID_MODEL = "s2.1-pro";

/** Fish generate is capped per request so one user cannot spend the
 * shared free fair-use allowance on a whole audiobook. */
export const FISH_GENERATE_MAX_CHARS = 5000;

export type FishSampleLanguage = "en" | "hi";

export interface FishVoice {
  /** Fish model `_id` (the `reference_id` for /v1/tts). */
  id: string;
  name: string;
  author: string;
  /** Languages the voice speaks (Fish `languages` field). */
  languages: string[];
  gender: "female" | "male";
  tags: string[];
  /** Language of the fixed preview text for this voice. */
  sampleLanguage: FishSampleLanguage;
}

export const FISH_VOICES: FishVoice[] = [
  // English — Fish Official (Fish's own voices)
  {
    id: "933563129e564b19a115bedd57b7406a",
    name: "Sarah",
    author: "Fish Official",
    languages: ["en"],
    gender: "female",
    tags: ["conversational", "narration", "soft", "breathy"],
    sampleLanguage: "en",
  },
  {
    id: "b347db033a6549378b48d00acb0d06cd",
    name: "Selene",
    author: "Fish Official",
    languages: ["en"],
    gender: "female",
    tags: ["narration", "soft", "calm", "gentle"],
    sampleLanguage: "en",
  },
  {
    id: "bf322df2096a46f18c579d0baa36f41d",
    name: "Adrian",
    author: "Fish Official",
    languages: ["en"],
    gender: "male",
    tags: ["narration", "deep", "slow", "measured"],
    sampleLanguage: "en",
  },
  {
    id: "536d3a5e000945adb7038665781a4aca",
    name: "Ethan",
    author: "Fish Official",
    languages: ["en"],
    gender: "male",
    tags: ["educational", "narration", "professional", "clear"],
    sampleLanguage: "en",
  },
  // English — popular public voices
  {
    id: "711cf3ed00ab441a8f54a45058047b7a",
    name: "Verity",
    author: "Uğur Aldorias",
    languages: ["en"],
    gender: "male",
    tags: ["conversational", "energetic"],
    sampleLanguage: "en",
  },
  {
    id: "35a41c4c9e754e49a124a4bab5aa47e6",
    name: "Energetic Crowd",
    author: "Ahmad Rifai",
    languages: ["en"],
    gender: "male",
    tags: ["social-media", "energetic", "dynamic"],
    sampleLanguage: "en",
  },
  {
    id: "8ec9973300874562962bbcb300f82213",
    name: "Guyzo",
    author: "Pablo Amoroso",
    languages: ["it", "en"],
    gender: "male",
    tags: ["narration", "deep", "advertisement"],
    sampleLanguage: "en",
  },
  {
    id: "f48d143a59a946ab87c0130fd081f349",
    name: "Polo",
    author: "Tấn Đạt Nguyễn",
    languages: ["en"],
    gender: "female",
    tags: ["young"],
    sampleLanguage: "en",
  },
  {
    id: "c5f56a6cc2ec4fa8920cb4c5889a3fb7",
    name: "Slax",
    author: "Thiago",
    languages: ["en"],
    gender: "male",
    tags: ["clear", "crisp", "smooth", "calm"],
    sampleLanguage: "en",
  },
  {
    id: "52e0660e03fe4f9a8d2336f67cab5440",
    name: "ALEX_CHIKNA",
    author: "Zaindesignes",
    languages: ["en"],
    gender: "male",
    tags: ["social-media", "energetic", "confident"],
    sampleLanguage: "en",
  },
  {
    id: "4c6a6762e4ac4bdebdb4fa8525d054a2",
    name: "ATOMIC",
    author: "Adi Khalifah",
    languages: ["en"],
    gender: "male",
    tags: ["narration", "educational", "deep"],
    sampleLanguage: "en",
  },
  {
    id: "802e3bc2b27e49c2995d23ef70e6ac89",
    name: "Energetic Male",
    author: "lengyue",
    languages: ["en"],
    gender: "male",
    tags: ["social-media", "advertisement", "energetic"],
    sampleLanguage: "en",
  },
  // Hindi / Hinglish — Bunty first (the owner's reel voice)
  {
    id: "6366ea69a97d41ada9eb855a64e56fba",
    name: "Bunty",
    author: "Suman Chaudhary",
    languages: ["hi", "en"],
    gender: "male",
    tags: ["conversational", "warm", "friendly", "Indian Accent"],
    sampleLanguage: "hi",
  },
  {
    id: "7cccb9161ca24b13861f77f038aaa97a",
    name: "Amir",
    author: "Yusef Zakhia Douaihy",
    languages: ["en", "hi"],
    gender: "male",
    tags: ["conversational", "social-media", "energetic", "fast"],
    sampleLanguage: "hi",
  },
  {
    id: "0de8162a9e384545a0106046b57488a7",
    name: "Narration",
    author: "Prakash Yadav",
    languages: ["hi"],
    gender: "male",
    tags: ["social-media", "bright", "deep"],
    sampleLanguage: "hi",
  },
  {
    id: "4d7609058bd34213b1378b29efbde1f1",
    name: "Girl Hindi",
    author: "Ravi Prajapati",
    languages: ["hi"],
    gender: "female",
    tags: ["conversational", "educational", "energetic", "confident"],
    sampleLanguage: "hi",
  },
  {
    id: "2b9e2a84cb664489a7ab9ca71af5dff5",
    name: "Indian girl",
    author: "Anu Kumari",
    languages: ["hi"],
    gender: "female",
    tags: ["conversational", "social-media", "friendly", "bright"],
    sampleLanguage: "hi",
  },
  {
    id: "7db45f836fc541ab8993d0d1b9edea3c",
    name: "Papa Explain",
    author: "Iam Sunny",
    languages: ["hi"],
    gender: "male",
    tags: ["narration", "educational", "calm", "clear"],
    sampleLanguage: "hi",
  },
  {
    id: "015e4f0be89c4c7b834ac30876597fc0",
    name: "Viraj",
    author: "Shivam Kumar",
    languages: ["hi", "en"],
    gender: "male",
    tags: ["narration", "deep", "smooth", "professional"],
    sampleLanguage: "hi",
  },
  {
    id: "94fc4065e6e04b9baf1aea2107e91d66",
    name: "Friendly Hindi Voice",
    author: "Samasan Shu",
    languages: ["hi"],
    gender: "female",
    tags: ["conversational", "social-media", "friendly", "bright"],
    sampleLanguage: "hi",
  },
  {
    id: "6209a5682085409fa935f901f0bce950",
    name: "neel",
    author: "nocag67098",
    languages: ["hi"],
    gender: "male",
    tags: ["narration", "educational", "calm", "confident"],
    sampleLanguage: "hi",
  },
];

export function getFishVoice(id: string): FishVoice | undefined {
  return FISH_VOICES.find((v) => v.id === id);
}

export function fishVoicesForSampleLanguage(
  language: FishSampleLanguage
): FishVoice[] {
  return FISH_VOICES.filter((v) => v.sampleLanguage === language);
}

/** Fixed preview text per language. Same voice + same text always
 * produces identical audio, so previews are cached (see below). */
export const FISH_PREVIEW_TEXT_EN =
  "Hello! This is a quick preview of this voice. It sounds natural and clear, and it is ready for your next video.";

export const FISH_PREVIEW_TEXT_HI =
  "नमस्ते! यह इस आवाज़ का एक छोटा सा प्रीव्यू है। यह नैचुरल और क्लियर सुनाई देती है, और आपके अगले वीडियो के लिए तैयार है।";

export function previewTextForVoice(voice: FishVoice): string {
  return voice.sampleLanguage === "hi"
    ? FISH_PREVIEW_TEXT_HI
    : FISH_PREVIEW_TEXT_EN;
}

export type FishErrorCode =
  | "unauthorized"
  | "quota"
  | "unavailable"
  | "bad_response"
  | "rate_limited";

export class FishError extends Error {
  constructor(
    public readonly code: FishErrorCode,
    message: string
  ) {
    super(message);
    this.name = "FishError";
  }
}

type FetchFn = (
  url: string,
  init?: RequestInit
) => Promise<Response>;

export interface FishSynthesizeInput {
  apiKey: string;
  voiceId: string;
  text: string;
  fetchFn?: FetchFn;
  /** Abort the Fish call after this long (default 60s). */
  timeoutMs?: number;
}

/**
 * One Fish TTS call. Returns raw MP3 bytes. The `model` header is
 * sent exactly (see header comment) — never in the JSON body.
 */
export async function synthesizeFishSpeech(
  input: FishSynthesizeInput
): Promise<ArrayBuffer> {
  const { apiKey, voiceId, text } = input;
  const fetchFn: FetchFn =
    input.fetchFn ?? ((url, init) => fetch(url, init));
  const timeoutMs = input.timeoutMs ?? 60_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(FISH_TTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        model: FISH_FREE_MODEL,
      },
      body: JSON.stringify({
        text,
        reference_id: voiceId,
        format: "mp3",
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new FishError(
        "unavailable",
        "Fish Audio did not answer in time."
      );
    }
    throw new FishError(
      "unavailable",
      "Fish Audio could not be reached."
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = "";
    try {
      const data = (await response.json()) as {
        message?: unknown;
      };
      if (typeof data?.message === "string") message = data.message;
    } catch {
      // Non-JSON error body — fall through to the status mapping.
    }
    if (response.status === 401) {
      throw new FishError(
        "unauthorized",
        message || "Fish Audio rejected the API key."
      );
    }
    if (response.status === 402) {
      throw new FishError(
        "quota",
        message ||
          "The Fish Audio free model did not apply to this request."
      );
    }
    if (response.status === 429) {
      throw new FishError(
        "rate_limited",
        message || "Fish Audio is rate-limiting requests right now."
      );
    }
    throw new FishError(
      "unavailable",
      message || `Fish Audio returned ${response.status}.`
    );
  }

  const audio = await response.arrayBuffer();
  if (audio.byteLength === 0) {
    throw new FishError("bad_response", "Fish Audio returned no audio.");
  }
  return audio;
}

// ── Preview cache ────────────────────────────────────────────────

/**
 * In-memory preview cache, same pattern as the Groq client's
 * response cache in src/lib/studio/groq.ts: the provider clients
 * cache successful responses in-process. One entry per voice (the
 * preview text is fixed per voice), so a preview costs one Fish
 * call per voice per worker isolate and is instant after that.
 * Bounded (32 entries, FIFO) so the cache cannot grow without
 * limit. Previews are tiny (~100 characters of speech).
 */
const PREVIEW_CACHE_MAX_ENTRIES = 32;
const previewCache = new Map<string, ArrayBuffer>();

export interface FishPreviewResult {
  audio: ArrayBuffer;
  /** True when the audio came from the cache (no Fish call). */
  cached: boolean;
}

export function hasFishPreviewCached(voiceId: string): boolean {
  return previewCache.has(voiceId);
}

/** Test hook — clears the preview cache. */
export function clearFishPreviewCache(): void {
  previewCache.clear();
}

export async function getFishPreview(input: {
  apiKey: string;
  voiceId: string;
  /**
   * Preview-text language for voices NOT in the static catalogue
   * (user clones). Catalogue voices use their own sampleLanguage;
   * a clone must pass the language stored with its DB row.
   */
  sampleLanguage?: FishSampleLanguage;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}): Promise<FishPreviewResult> {
  const voice = getFishVoice(input.voiceId);
  const sampleLanguage = voice?.sampleLanguage ?? input.sampleLanguage;
  if (!sampleLanguage) {
    throw new FishError("bad_response", "Unknown Fish voice.");
  }
  const cached = previewCache.get(input.voiceId);
  if (cached) {
    return { audio: cached.slice(0), cached: true };
  }
  const audio = await synthesizeFishSpeech({
    apiKey: input.apiKey,
    voiceId: input.voiceId,
    text:
      sampleLanguage === "hi" ? FISH_PREVIEW_TEXT_HI : FISH_PREVIEW_TEXT_EN,
    fetchFn: input.fetchFn,
    timeoutMs: input.timeoutMs ?? 30_000,
  });
  if (previewCache.size >= PREVIEW_CACHE_MAX_ENTRIES) {
    const oldest = previewCache.keys().next().value;
    if (oldest !== undefined) previewCache.delete(oldest);
  }
  previewCache.set(input.voiceId, audio);
  return { audio: audio.slice(0), cached: false };
}

// ── Voice cloning (Fish /model API) ─────────────────────────────

export type FishModelState = "created" | "trained" | "failed";

export interface FishClonedModel {
  id: string;
  title: string;
  state: FishModelState;
}

export interface FishCloneInput {
  apiKey: string;
  title: string;
  description?: string;
  /** Raw sample bytes (.wav / .mp3 / .m4a / .opus, ≥10s, one speaker). */
  audio: ArrayBuffer;
  /** Original filename, kept so Fish sees the real extension. */
  filename: string;
  contentType: string;
  /** Matching transcript for the sample — sharpens pronunciation. */
  transcript?: string;
  fetchFn?: FetchFn;
  /** Abort the Fish call after this long (default 120s — training starts here). */
  timeoutMs?: number;
}

/** Maps a Fish /model error response onto the shared FishError codes. */
async function throwFishModelError(response: Response): Promise<never> {
  let message = "";
  try {
    const data = (await response.json()) as { message?: unknown };
    if (typeof data?.message === "string") message = data.message;
  } catch {
    // Non-JSON error body — fall through to the status mapping.
  }
  if (response.status === 401) {
    throw new FishError("unauthorized", message || "Fish Audio rejected the API key.");
  }
  if (response.status === 402) {
    throw new FishError(
      "quota",
      message || "The Fish Audio free model did not apply to this request."
    );
  }
  if (response.status === 404) {
    throw new FishError("bad_response", message || "Fish Audio voice model not found.");
  }
  if (response.status === 429) {
    throw new FishError(
      "rate_limited",
      message || "Fish Audio is rate-limiting requests right now."
    );
  }
  throw new FishError(
    "unavailable",
    message || `Fish Audio returned ${response.status}.`
  );
}

/**
 * Creates a persistent voice model from one audio sample. The model
 * is ALWAYS private (never public/unlisted) and trains in fast mode.
 * Returns the model _id + state (usually already "trained" with
 * fast mode; otherwise the client polls getFishVoiceModel).
 */
export async function createFishVoiceClone(
  input: FishCloneInput
): Promise<FishClonedModel> {
  const fetchFn: FetchFn =
    input.fetchFn ?? ((url, init) => fetch(url, init));
  const timeoutMs = input.timeoutMs ?? 120_000;

  const form = new FormData();
  form.append("type", "tts");
  form.append("title", input.title);
  if (input.description) form.append("description", input.description);
  form.append("visibility", "private");
  form.append("train_mode", "fast");
  form.append(
    "voices",
    new File([input.audio], input.filename, { type: input.contentType })
  );
  if (input.transcript) form.append("texts", input.transcript);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(FISH_MODEL_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${input.apiKey}` },
      body: form,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new FishError("unavailable", "Fish Audio did not answer in time.");
    }
    throw new FishError("unavailable", "Fish Audio could not be reached.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    await throwFishModelError(response);
  }
  const data = (await response.json()) as {
    _id?: unknown;
    title?: unknown;
    state?: unknown;
  };
  if (typeof data._id !== "string" || data._id.length === 0) {
    throw new FishError(
      "bad_response",
      "Fish Audio did not return a voice model id."
    );
  }
  const state =
    data.state === "trained" || data.state === "failed"
      ? data.state
      : "created";
  return {
    id: data._id,
    title: typeof data.title === "string" ? data.title : input.title,
    state,
  };
}

/** Fetches one model (for polling state until trained / failed). */
export async function getFishVoiceModel(input: {
  apiKey: string;
  id: string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}): Promise<FishClonedModel> {
  const fetchFn: FetchFn =
    input.fetchFn ?? ((url, init) => fetch(url, init));
  const timeoutMs = input.timeoutMs ?? 30_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(`${FISH_MODEL_URL}/${encodeURIComponent(input.id)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${input.apiKey}` },
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new FishError("unavailable", "Fish Audio did not answer in time.");
    }
    throw new FishError("unavailable", "Fish Audio could not be reached.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    await throwFishModelError(response);
  }
  const data = (await response.json()) as {
    _id?: unknown;
    title?: unknown;
    state?: unknown;
  };
  if (typeof data._id !== "string" || data._id.length === 0) {
    throw new FishError(
      "bad_response",
      "Fish Audio did not return a voice model."
    );
  }
  const state =
    data.state === "trained" || data.state === "failed"
      ? data.state
      : "created";
  return {
    id: data._id,
    title: typeof data.title === "string" ? data.title : "",
    state,
  };
}

/**
 * Deletes a model from Fish Audio. A 404 means the model is already
 * gone (e.g. deleted from the Fish dashboard) — that is success for
 * cleanup purposes, reported as existed: false.
 */
export async function deleteFishVoiceModel(input: {
  apiKey: string;
  id: string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}): Promise<{ existed: boolean }> {
  const fetchFn: FetchFn =
    input.fetchFn ?? ((url, init) => fetch(url, init));
  const timeoutMs = input.timeoutMs ?? 30_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(`${FISH_MODEL_URL}/${encodeURIComponent(input.id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${input.apiKey}` },
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new FishError("unavailable", "Fish Audio did not answer in time.");
    }
    throw new FishError("unavailable", "Fish Audio could not be reached.");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 404) return { existed: false };
  if (!response.ok) {
    await throwFishModelError(response);
  }
  return { existed: true };
}
