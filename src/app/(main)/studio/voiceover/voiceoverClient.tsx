"use client";

/**
 * Creator Studio — Voiceover Studio (Programme S2).
 *
 * Three paths, honestly labelled:
 *  (a) PREVIEW — the browser's built-in speech (Web Speech API).
 *      Instant playback, but the browser cannot save it as a file,
 *      and it is the device's voice, not the voice you picked.
 *  (b) EXPORT — Kokoro-82M running in the browser via kokoro-js.
 *      Produces a downloadable WAV; the model downloads once
 *      (~90 MB) and then runs on this device, even offline. Your
 *      text never leaves the device for this engine.
 *  (c) FISH AUDIO — server-side voices with TRUE previews: the
 *      Preview button plays a short sample in that exact voice, and
 *      Generate downloads an MP3. Your text is sent to Fish Audio's
 *      servers for this engine (free s2.1-pro-free model, fair use).
 *      It only appears when the worker has a Fish API key; without
 *      it the section says so plainly and Kokoro keeps working.
 *
 * The export catalogue is the library's real one (28 English voices).
 * The Kokoro model family also has Hindi voices, but this library
 * build ships English voices only — the Hindi panel below says so
 * plainly instead of offering an export control that cannot work.
 * Fish Audio voices DO work in Hindi (Bunty and others).
 */

import { useEffect, useReducer, useRef, useState } from "react";
import {
  Waveform,
  Play,
  Square,
  DownloadSimple,
  BookmarkSimple,
  Check,
  CircleNotch,
  Warning,
  FileAudio,
} from "@/components/phosphor";
import { getBrowserHandoffStore } from "@/lib/studio/handoff";
import {
  getBrowserProjectStore,
  STUDIO_PROJECTS_SAVE_FAILED_MESSAGE,
} from "@/lib/studio/projects";
import { formatDuration } from "@/lib/studio/scriptEngine";
import {
  HINDI_MODEL_VOICES,
  VOICE_LANGUAGES,
  estimateSpeechSeconds,
  initialVoiceoverState,
  voiceoverReducer,
  voicesForLanguage,
  type VoiceoverEngineState,
} from "@/lib/studio/voiceover";
import {
  FISH_GENERATE_MAX_CHARS,
  fishVoicesForSampleLanguage,
  type FishVoice,
} from "@/lib/studio/fishAudio";
import { KokoroEngineError, generateVoiceoverWav } from "@/lib/studio/kokoroEngine";
import type { VoiceLanguage, VoiceoverProjectPayload } from "@/lib/studio/types";
import {
  StudioToolHeader,
  studioCardClass,
  studioInputClass,
  studioLabelClass,
  studioPrimaryButtonClass,
} from "@/components/studio/ui";
import { cn } from "@/lib/utils";

interface GenerationResult {
  url: string;
  sizeBytes: number;
  durationSec: number;
  chunks: number;
  voiceName: string;
}

interface FishGenerationResult {
  url: string;
  sizeBytes: number;
  voiceName: string;
}

type FishStatus = "checking" | "configured" | "not-configured" | "error";

/** Human wording for the route's typed Fish degradation codes. */
function fishErrorMessage(status: number, code?: string): string {
  if (status === 429) {
    return "Fish Audio limit reached for now — try again in a bit.";
  }
  switch (code) {
    case "not_configured":
      return "Fish Audio voices are not set up on this workspace yet.";
    case "unauthorized":
      return "The Fish Audio key looks wrong — ask the workspace owner to check it.";
    case "quota_reached":
      return "Fish Audio's free model did not apply to this request.";
    case "rate_limited":
      return "Fish Audio is rate-limiting requests right now — try again shortly.";
    default:
      return "Fish Audio is unavailable right now — Kokoro below still works.";
  }
}

const PREVIEW_LANG: Record<VoiceLanguage, string> = {
  "en-US": "en-US",
  "en-GB": "en-GB",
  hi: "hi-IN",
};

export default function VoiceoverStudioPage() {
  const [text, setText] = useState("");
  const [handoffNote, setHandoffNote] = useState<string | null>(null);
  const [language, setLanguage] = useState<VoiceLanguage>("en-US");
  const [voiceId, setVoiceId] = useState("af_heart");
  const [engine, dispatch] = useReducer(voiceoverReducer, initialVoiceoverState);
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [downloadFile, setDownloadFile] = useState<string | null>(null);
  const [engineDetail, setEngineDetail] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [previewSupported, setPreviewSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const startedRef = useRef(false);
  const resultUrlRef = useRef<string | null>(null);
  // ── Fish Audio ────────────────────────────────────────────────
  const [fishStatus, setFishStatus] = useState<FishStatus>("checking");
  const [fishVoiceId, setFishVoiceId] = useState(
    "933563129e564b19a115bedd57b7406a"
  ); // Sarah (English default)
  const [fishPreviewVoiceId, setFishPreviewVoiceId] = useState<string | null>(
    null
  );
  const [fishPreviewError, setFishPreviewError] = useState<string | null>(null);
  const [fishGenerating, setFishGenerating] = useState(false);
  const [fishResult, setFishResult] = useState<FishGenerationResult | null>(
    null
  );
  const [fishError, setFishError] = useState<string | null>(null);
  const fishAudioRef = useRef<HTMLAudioElement | null>(null);
  const fishPreviewUrlRef = useRef<string | null>(null);
  const fishResultUrlRef = useRef<string | null>(null);

  const fishVoices = fishVoicesForSampleLanguage(
    language === "hi" ? "hi" : "en"
  );
  const fishVoice = fishVoices.find((v) => v.id === fishVoiceId) ?? fishVoices[0];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/studio/voiceover/fish-tts");
        if (!res.ok) {
          if (!cancelled) setFishStatus("error");
          return;
        }
        const data = (await res.json()) as { configured?: boolean };
        if (!cancelled) {
          setFishStatus(data.configured ? "configured" : "not-configured");
        }
      } catch {
        if (!cancelled) setFishStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setPreviewSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    const handoff = getBrowserHandoffStore().takeVoiceover();
    if (handoff?.text) {
      setText(handoff.text);
      setHandoffNote(`Carried over from ${handoff.from ?? "another Studio tool"}.`);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      if (fishAudioRef.current) fishAudioRef.current.pause();
      if (fishPreviewUrlRef.current) {
        URL.revokeObjectURL(fishPreviewUrlRef.current);
      }
      if (fishResultUrlRef.current) {
        URL.revokeObjectURL(fishResultUrlRef.current);
      }
    };
  }, []);

  const voices = voicesForLanguage(language);
  const voice = voices.find((v) => v.id === voiceId) ?? voices[0];
  const busy = engine.phase === "loading-model" || engine.phase === "generating";
  const estSeconds = estimateSpeechSeconds(text);

  const pickLanguage = (lang: VoiceLanguage) => {
    setLanguage(lang);
    const first = voicesForLanguage(lang)[0];
    if (first) setVoiceId(first.id);
    const firstFish = fishVoicesForSampleLanguage(lang === "hi" ? "hi" : "en")[0];
    if (firstFish) setFishVoiceId(firstFish.id);
    setResult(null);
    setSaved(false);
    setFishResult(null);
    setFishError(null);
    setFishPreviewError(null);
    stopFishPreview();
  };

  // ── Fish Audio preview (true voice) ──────────────────────────
  const stopFishPreview = () => {
    if (fishAudioRef.current) fishAudioRef.current.pause();
    fishAudioRef.current = null;
    if (fishPreviewUrlRef.current) {
      URL.revokeObjectURL(fishPreviewUrlRef.current);
      fishPreviewUrlRef.current = null;
    }
    setFishPreviewVoiceId(null);
  };

  const playFishPreview = async (voice: FishVoice) => {
    if (fishPreviewVoiceId) return;
    setFishPreviewError(null);
    setFishPreviewVoiceId(voice.id);
    try {
      const res = await fetch("/api/studio/voiceover/fish-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", voiceId: voice.id }),
      });
      const contentType = res.headers.get("Content-Type") ?? "";
      if (!res.ok || !contentType.includes("audio/")) {
        const data = (await res.json().catch(() => null)) as {
          code?: string;
        } | null;
        throw new Error(fishErrorMessage(res.status, data?.code));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      fishPreviewUrlRef.current = url;
      const audio = new Audio(url);
      fishAudioRef.current = audio;
      audio.onended = () => {
        stopFishPreview();
      };
      audio.onerror = () => {
        stopFishPreview();
        setFishPreviewError("Preview could not be played.");
      };
      await audio.play();
    } catch (err) {
      stopFishPreview();
      setFishPreviewError(
        err instanceof Error ? err.message : "Preview failed."
      );
    }
  };

  // ── Fish Audio generate (MP3) ────────────────────────────────
  const generateFish = async () => {
    if (!text.trim() || !fishVoice || fishGenerating) return;
    setFishGenerating(true);
    setFishError(null);
    setFishResult(null);
    try {
      const res = await fetch("/api/studio/voiceover/fish-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          voiceId: fishVoice.id,
          text: text.trim(),
        }),
      });
      const contentType = res.headers.get("Content-Type") ?? "";
      if (!res.ok || !contentType.includes("audio/")) {
        const data = (await res.json().catch(() => null)) as {
          code?: string;
        } | null;
        throw new Error(fishErrorMessage(res.status, data?.code));
      }
      const blob = await res.blob();
      if (fishResultUrlRef.current) {
        URL.revokeObjectURL(fishResultUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      fishResultUrlRef.current = url;
      setFishResult({
        url,
        sizeBytes: blob.size,
        voiceName: fishVoice.name,
      });
    } catch (err) {
      setFishError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setFishGenerating(false);
    }
  };

  // ── Preview (Web Speech) ────────────────────────────────────────
  const playPreview = () => {
    if (!previewSupported || !text.trim()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = PREVIEW_LANG[language];
    const match = synth
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith(PREVIEW_LANG[language].toLowerCase().slice(0, 2)));
    if (match) utterance.voice = match;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };

  const stopPreview = () => {
    if (previewSupported) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  // ── Export (Kokoro in-browser) ──────────────────────────────────
  const generate = async () => {
    if (!text.trim() || !voice || busy) return;
    startedRef.current = false;
    setResult(null);
    setEngineDetail(null);
    setDownloadPercent(null);
    setDownloadFile(null);
    setSaved(false);
    dispatch({ type: "load-start" });
    try {
      const out = await generateVoiceoverWav(text, voice.id, (p) => {
        if (p.phase === "download") {
          if (typeof p.percent === "number") setDownloadPercent(Math.round(p.percent));
          if (p.file) setDownloadFile(p.file.split("/").pop() ?? null);
        } else {
          if (!startedRef.current) {
            startedRef.current = true;
            dispatch({ type: "load-ok" });
            dispatch({ type: "generate-start", chunks: p.total });
          }
          dispatch({ type: "generate-progress", done: p.done });
        }
      });
      if (!startedRef.current) {
        dispatch({ type: "load-ok" });
        dispatch({ type: "generate-start", chunks: out.chunks });
        dispatch({ type: "generate-progress", done: out.chunks });
      }
      dispatch({ type: "generate-ok" });
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      const url = URL.createObjectURL(out.blob);
      resultUrlRef.current = url;
      setResult({
        url,
        sizeBytes: out.blob.size,
        durationSec: out.durationSec,
        chunks: out.chunks,
        voiceName: voice.name,
      });
    } catch (err) {
      const code = err instanceof KokoroEngineError ? err.code : "generation_failed";
      setEngineDetail(err instanceof Error ? err.message : null);
      if (code === "init_failed") {
        dispatch({ type: "load-fail" });
      } else {
        if (!startedRef.current) {
          dispatch({ type: "load-ok" });
          dispatch({ type: "generate-start", chunks: 1 });
        }
        dispatch({ type: "generate-fail" });
      }
    }
  };

  const saveToProjects = () => {
    if (!voice || !text.trim()) return;
    const payload: VoiceoverProjectPayload = {
      text,
      voiceId: voice.id,
      voiceName: voice.name,
      language,
      charCount: text.length,
    };
    try {
      getBrowserProjectStore().save({
        kind: "voiceover",
        title: `Voiceover: ${voice.name}`,
        summary: `${voice.name} · ${language} · ${text.length} characters · audio not stored`,
        payload,
      });
      setSaved(true);
      setSaveError(null);
    } catch {
      setSaved(false);
      setSaveError(STUDIO_PROJECTS_SAVE_FAILED_MESSAGE);
    }
  };

  const engineStatusLine = (state: VoiceoverEngineState): string | null => {
    switch (state.phase) {
      case "loading-model":
        return downloadPercent !== null
          ? `Downloading the voice model${downloadFile ? ` (${downloadFile})` : ""}, ${downloadPercent}%`
          : "Downloading the voice model…";
      case "generating":
        return `Generating audio, part ${state.chunksDone} of ${state.chunksTotal}…`;
      default:
        return null;
    }
  };
  const statusLine = engineStatusLine(engine);

  return (
    <div className="space-y-5">
      <StudioToolHeader
        icon={Waveform}
        title="Voiceover Studio"
        purpose="Turn the script into narration — free Kokoro voices on your device, or Fish Audio voices with true previews."
        points={[
          "Fish Audio voices with true voice previews (when set up)",
          "Export a real WAV with Kokoro-82M running on your device",
          "Kokoro runs on your device — your text never leaves it",
        ]}
      />
      <div className={studioCardClass}>
        <p className="text-[13px] text-muted-foreground">
          Turn a script into narration. Preview instantly with your
          browser's built-in voice, export a real audio file with the
          Kokoro-82M voice model running on this device, or use a Fish
          Audio voice with a true preview and an MP3 export. Kokoro is
          free and on-device; Fish Audio sends your text to Fish Audio's
          servers and uses the free s2.1-pro-free model.
        </p>
        <div className="mt-4">
          <label className={studioLabelClass} htmlFor="voiceover-text">
            Narration text
          </label>
          <textarea
            id="voiceover-text"
            className={cn(studioInputClass, "min-h-32")}
            placeholder="Paste or write the words to speak, or send a finished script here from the Script Builder."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSaved(false);
            }}
            maxLength={20000}
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{text.length} characters</span>
            <span>Estimated length ≈ {formatDuration(estSeconds)}</span>
            {text.length > 4000 && (
              <span>Long text is generated in parts, it can take a little while.</span>
            )}
            {handoffNote && <span className="text-foreground">{handoffNote}</span>}
          </div>
        </div>

        <div className="mt-4">
          <span className={studioLabelClass}>Language</span>
          <div className="flex flex-wrap gap-2">
            {VOICE_LANGUAGES.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => pickLanguage(l.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs transition-colors",
                  language === l.id
                    ? "border-primary/50 bg-primary/10 font-medium text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {language !== "hi" ? (
          <div className="mt-4">
            <label className={studioLabelClass} htmlFor="voiceover-voice">
              Voice
            </label>
            <select
              id="voiceover-voice"
              className={studioInputClass}
              value={voice?.id ?? ""}
              onChange={(e) => {
                setVoiceId(e.target.value);
                setResult(null);
                setSaved(false);
              }}
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}, {v.gender === "female" ? "Female" : "Male"}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-muted-foreground">
              English is Kokoro's quality tier, its strongest, most natural voices.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
            <p className="text-[13px] font-medium">
              Beta, Hindi voices are experimental
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              The Kokoro model family includes four Hindi voices (
              {HINDI_MODEL_VOICES.map((v) => v.name).join(", ")}), but the in-browser
              library build used here ships English voices only, so Hindi export is not
              available in this build. We would rather say that plainly than offer a
              button that cannot work. If your device has a Hindi voice installed, the
              Preview below can still read Hindi text aloud. Fish Audio voices below
              work in Hindi when set up.
            </p>
          </div>
        )}
      </div>

      {/* ── Fish Audio voices (true previews, MP3 export) ──────── */}
      <div className={studioCardClass}>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Waveform className="w-4 h-4" /> Fish Audio voices — true previews
        </h3>
        {fishStatus === "checking" && (
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Checking Fish Audio setup…
          </p>
        )}
        {fishStatus === "not-configured" && (
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Fish Audio voices are not set up on this workspace yet. The
            workspace owner needs to add the Fish Audio API key to the
            worker — until then, the Kokoro voices below work without any
            setup.
          </p>
        )}
        {fishStatus === "error" && (
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Fish Audio setup could not be checked right now — the Kokoro
            voices below still work.
          </p>
        )}
        {fishStatus === "configured" && (
          <>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              Preview plays a short sample in that exact voice — not your
              browser's voice. Generate turns the text above into an MP3
              in the selected voice. Your text is sent to Fish Audio's
              servers for this, using the free s2.1-pro-free model (fair
              use). Previews are cached, so the second listen is instant.
              {language === "hi"
                ? " Fish Audio voices work in Hindi — Kokoro export does not in this build."
                : ""}
            </p>
            <div className="mt-3 space-y-2">
              {fishVoices.map((v) => {
                const selected = fishVoiceId === v.id;
                const previewing = fishPreviewVoiceId === v.id;
                return (
                  <div
                    key={v.id}
                    className={cn(
                      "flex flex-wrap items-center gap-2 rounded-lg border p-2.5",
                      selected
                        ? "border-primary/50 bg-primary/5"
                        : "border-border"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFishVoiceId(v.id);
                        setFishResult(null);
                        setFishError(null);
                      }}
                      aria-pressed={selected}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block text-sm font-medium">
                        {v.name}
                        {selected && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            Selected
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {v.gender === "female" ? "Female" : "Male"} ·{" "}
                        {v.languages.join("/").toUpperCase()} · {v.author} ·{" "}
                        {v.tags.join(", ")}
                      </span>
                    </button>
                    {previewing ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/60 transition-colors"
                        onClick={stopFishPreview}
                      >
                        <Square className="w-4 h-4" /> Stop
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/60 transition-colors disabled:opacity-60"
                        onClick={() => playFishPreview(v)}
                        disabled={fishPreviewVoiceId !== null}
                      >
                        <Play className="w-4 h-4" /> Preview
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {fishPreviewError && (
              <p role="alert" className="mt-2 text-xs text-red-500">
                {fishPreviewError}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={studioPrimaryButtonClass}
                onClick={generateFish}
                disabled={
                  !text.trim() ||
                  fishGenerating ||
                  text.length > FISH_GENERATE_MAX_CHARS
                }
              >
                {fishGenerating ? (
                  <CircleNotch className="w-4 h-4 animate-spin" />
                ) : (
                  <FileAudio className="w-4 h-4" />
                )}
                {fishGenerating
                  ? "Generating…"
                  : `Generate MP3 with ${fishVoice?.name ?? "Fish"}`}
              </button>
              <span className="text-xs text-muted-foreground">
                Fish generation is limited to 5,000 characters per request
                (3 per minute, 20 per day).
              </span>
            </div>
            {text.length > FISH_GENERATE_MAX_CHARS && (
              <p role="alert" className="mt-1.5 text-xs text-red-500">
                This text is {text.length.toLocaleString()} characters —
                Fish generation accepts up to 5,000. Shorten it, or use
                Kokoro export above.
              </p>
            )}
            {fishError && (
              <p role="alert" className="mt-2 text-xs text-red-500">
                {fishError}
              </p>
            )}
            {fishResult && (
              <div className="mt-3 space-y-2">
                <audio controls src={fishResult.url} className="w-full" />
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={fishResult.url}
                    download="voiceover-fish.mp3"
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted/60 transition-colors"
                  >
                    <DownloadSimple className="w-4 h-4" /> Download MP3
                  </a>
                  <span className="text-xs text-muted-foreground">
                    {fishResult.voiceName} · Fish Audio ·{" "}
                    {(fishResult.sizeBytes / 1024).toFixed(0)} KB
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={studioCardClass}>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Play className="w-4 h-4" /> Preview, browser speech
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Instant playback using your device's built-in voice. Preview only: the
            browser cannot save this as an audio file, use Export when you need the
            file.
          </p>
          <div className="mt-3 flex items-center gap-2">
            {speaking ? (
              <button type="button" className={studioPrimaryButtonClass} onClick={stopPreview}>
                <Square className="w-4 h-4" /> Stop
              </button>
            ) : (
              <button
                type="button"
                className={studioPrimaryButtonClass}
                onClick={playPreview}
                disabled={!previewSupported || !text.trim()}
              >
                <Play className="w-4 h-4" /> Play preview
              </button>
            )}
            {!previewSupported && (
              <span className="text-xs text-muted-foreground">
                This browser does not provide speech preview.
              </span>
            )}
          </div>
        </div>

        <div className={studioCardClass}>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <FileAudio className="w-4 h-4" /> Export, Kokoro-82M in your browser
          </h3>
          {language === "hi" ? (
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              Export is not available for Hindi in this build (see the note above).
              Switch to an English language to generate a WAV file.
            </p>
          ) : (
            <>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                First use downloads the voice model (about 90 MB) into your browser;
                after that it runs on your device, even offline. Generation produces a
                WAV file you can download and use anywhere.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={studioPrimaryButtonClass}
                  onClick={generate}
                  disabled={!text.trim() || busy}
                >
                  {busy ? (
                    <CircleNotch className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileAudio className="w-4 h-4" />
                  )}
                  {engine.phase === "error" ? "Try again" : "Generate WAV file"}
                </button>
                {text.trim() && voice && (
                  <button
                    type="button"
                    onClick={saveToProjects}
                    disabled={saved}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-60"
                    title="Save the text and voice choice to Projects"
                  >
                    {saved ? <Check className="w-4 h-4" /> : <BookmarkSimple className="w-4 h-4" />}
                    {saved ? "Saved" : "Save to Projects"}
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Projects saves the text and voice choice, audio files are not stored at
                this tier; you can regenerate the WAV any time.
              </p>
              {saveError && (
                <p role="alert" className="mt-1.5 text-xs text-red-500">
                  {saveError}
                </p>
              )}
              {statusLine && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
                  <CircleNotch className="w-3.5 h-3.5 animate-spin" /> {statusLine}
                </p>
              )}
              {engine.phase === "error" && engine.errorCode === "init_failed" && (
                <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
                  <p className="flex items-center gap-1.5 text-[13px] font-medium">
                    <Warning className="w-4 h-4" /> The export engine could not be
                    initialised in this browser.
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    The voice model could not be downloaded or started here. Your text
                    and settings are unchanged, and the Preview above still works.
                    {engineDetail ? ` (${engineDetail})` : ""}
                  </p>
                </div>
              )}
              {engine.phase === "error" && engine.errorCode === "generation_failed" && (
                <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
                  <p className="flex items-center gap-1.5 text-[13px] font-medium">
                    <Warning className="w-4 h-4" /> Generation failed partway through.
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    Your text and settings are unchanged, try again.
                    {engineDetail ? ` (${engineDetail})` : ""}
                  </p>
                </div>
              )}
              {result && (
                <div className="mt-3 space-y-2">
                  <audio id="voiceover-audio" controls src={result.url} className="w-full" />
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      id="voiceover-download"
                      href={result.url}
                      download="voiceover.wav"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted/60 transition-colors"
                    >
                      <DownloadSimple className="w-4 h-4" /> Download WAV
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {result.voiceName} · {formatDuration(Math.round(result.durationSec))} of
                      audio · {(result.sizeBytes / 1024).toFixed(0)} KB · generated in{" "}
                      {result.chunks} part{result.chunks === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
