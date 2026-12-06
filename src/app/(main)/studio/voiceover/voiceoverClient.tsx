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
 * build ships English voices only (kokoro-js@1.2.1 phonemizes en-us /
 * en-gb only) — so Hindi has no Kokoro voice to pick and no WAV
 * export, and bundling a Hindi Kokoro voice is not possible through
 * this library. Hindi is NOT a dead end, though: the Hindi panel
 * routes to Fish Audio, whose 9 Hindi voices (Bunty first) generate
 * MP3 when the worker has a Fish key. When Fish is not set up, the
 * Hindi panel says exactly that instead of pretending the tool works.
 * Fish Audio voices DO work in Hindi (Bunty and others).
 */

import { useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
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
} from "@/lib/studio/fishAudio";
import { resolveVoiceoverVoice } from "@/lib/studio/allVoices";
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

/** Fish voice list: how many voices show before "View more voices". */
const FISH_VOICES_VISIBLE_DEFAULT = 5;

/** Human wording for the clone route's typed codes. */
function cloneErrorMessage(code?: string): string {
  switch (code) {
    case "not_configured":
      return "Fish Audio voices are not set up on this workspace yet.";
    case "clone_limit_reached":
      return "You already have 3 cloned voices — delete one to add another.";
    case "clone_storage_unavailable":
      return "Cloned voices are not set up yet — ask the workspace owner to run the setup.";
    case "quota_reached":
      return "Fish Audio's free model did not apply to this request.";
    case "unauthorized":
      return "The Fish Audio key looks wrong — ask the workspace owner to check it.";
    case "rate_limited":
      return "Fish Audio is rate-limiting requests right now — try again shortly.";
    default:
      return "Voice clone failed.";
  }
}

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

export default function VoiceoverStudioPage({
  initialVoice,
}: {
  /** Deep link from the All voices page (?voice=<id>). */
  initialVoice?: string;
}) {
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
  // ── Fish voice list: first 5 shown, the rest behind "View more voices" ──
  // Per language tab, so switching tabs keeps each tab's expand choice.
  const [fishListExpanded, setFishListExpanded] = useState<
    Record<"en" | "hi", boolean>
  >({ en: false, hi: false });
  // ── Fish Audio voice clones ────────────────────────────────────
  interface ClonedVoice {
    id: string;
    title: string;
    state: "created" | "trained" | "failed";
    sample_language: "en" | "hi";
  }
  const [clones, setClones] = useState<ClonedVoice[]>([]);
  const [clonesLoaded, setClonesLoaded] = useState(false);
  const [cloneFile, setCloneFile] = useState<File | null>(null);
  const [cloneTitle, setCloneTitle] = useState("");
  const [cloneConsent, setCloneConsent] = useState(false);
  const [cloneCreating, setCloneCreating] = useState(false);
  const [cloneError, setCloneError] = useState<string | null>(null);
  const [cloneDeletingId, setCloneDeletingId] = useState<string | null>(null);
  const [cloneBusyId, setCloneBusyId] = useState<string | null>(null);
  const cloneFileInputRef = useRef<HTMLInputElement | null>(null);
  const clonePollsRef = useRef(0);

  const fishVoices = fishVoicesForSampleLanguage(
    language === "hi" ? "hi" : "en"
  );
  const fishSampleLanguage = language === "hi" ? "hi" : "en";
  const fishListExpandedForLanguage = fishListExpanded[fishSampleLanguage];
  const fishVisibleVoices = fishListExpandedForLanguage
    ? fishVoices
    : fishVoices.slice(0, FISH_VOICES_VISIBLE_DEFAULT);
  const fishHiddenCount = fishVoices.length - FISH_VOICES_VISIBLE_DEFAULT;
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

  // ── Deep link from the All voices page (?voice=<id>) ──────────
  // Runs once on mount: selects the named voice (Fish or Kokoro)
  // and switches to its language tab. Unknown ids are ignored —
  // the tool keeps its default voice.
  useEffect(() => {
    const selection = resolveVoiceoverVoice(initialVoice);
    if (!selection) return;
    if (selection.engine === "fish") {
      setFishVoiceId(selection.voiceId);
    } else {
      setVoiceId(selection.voiceId);
    }
    setLanguage(selection.language);
    setResult(null);
    setSaved(false);
    setFishResult(null);
    setFishError(null);
    setFishPreviewError(null);
  }, []);

  // ── Fish Audio voice clones: load once, then poll while training ──
  useEffect(() => {
    if (fishStatus !== "configured" || clonesLoaded) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/studio/voiceover/fish-clone");
        if (!res.ok) return;
        const data = (await res.json()) as { clones?: ClonedVoice[] };
        if (!cancelled && Array.isArray(data.clones)) {
          setClones(data.clones);
          setClonesLoaded(true);
        }
      } catch {
        // Clones stay empty; the clone form still renders.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fishStatus, clonesLoaded]);

  useEffect(() => {
    if (!clones.some((c) => c.state === "created")) return;
    if (clonePollsRef.current >= 60) return;
    const timer = setInterval(async () => {
      clonePollsRef.current += 1;
      if (clonePollsRef.current > 60) {
        clearInterval(timer);
        return;
      }
      const training = clones.filter((c) => c.state === "created");
      for (const c of training) {
        try {
          const res = await fetch(
            `/api/studio/voiceover/fish-clone?id=${encodeURIComponent(c.id)}`
          );
          if (!res.ok) continue;
          const data = (await res.json()) as { clone?: ClonedVoice };
          if (data.clone) {
            setClones((prev) =>
              prev.map((p) => (p.id === data.clone!.id ? data.clone! : p))
            );
          }
        } catch {
          // Retry on the next tick.
        }
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [clones]);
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

  const playFishPreview = async (voiceId: string) => {
    if (fishPreviewVoiceId) return;
    setFishPreviewError(null);
    setFishPreviewVoiceId(voiceId);
    try {
      const res = await fetch("/api/studio/voiceover/fish-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", voiceId }),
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
  const generateFish = async (voiceId?: string, voiceName?: string) => {
    const id = voiceId ?? fishVoice?.id;
    const name = voiceName ?? fishVoice?.name ?? "Fish";
    if (!text.trim() || !id || fishGenerating) return;
    setFishGenerating(true);
    setCloneBusyId(voiceId ?? null);
    setFishError(null);
    setFishResult(null);
    try {
      const res = await fetch("/api/studio/voiceover/fish-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          voiceId: id,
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
        voiceName: name,
      });
    } catch (err) {
      setFishError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setFishGenerating(false);
      setCloneBusyId(null);
    }
  };

  // ── Fish Audio voice clone: create / delete ────────────────────
  const createClone = async () => {
    if (!cloneFile || !cloneTitle.trim() || !cloneConsent || cloneCreating)
      return;
    setCloneCreating(true);
    setCloneError(null);
    try {
      const form = new FormData();
      form.append("audio", cloneFile);
      form.append("title", cloneTitle.trim());
      form.append("consent", "true");
      form.append("sample_language", language === "hi" ? "hi" : "en");
      const res = await fetch("/api/studio/voiceover/fish-clone", {
        method: "POST",
        body: form,
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        id?: string;
        title?: string;
        state?: ClonedVoice["state"];
        sample_language?: "en" | "hi";
        code?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok || !data.id) {
        throw new Error(data?.error ?? cloneErrorMessage(data?.code));
      }
      clonePollsRef.current = 0;
      setClones((prev) => [
        {
          id: data.id!,
          title: data.title ?? cloneTitle.trim(),
          state: data.state ?? "created",
          sample_language:
            data.sample_language ?? (language === "hi" ? "hi" : "en"),
        },
        ...prev,
      ]);
      setCloneFile(null);
      setCloneTitle("");
      setCloneConsent(false);
      if (cloneFileInputRef.current) cloneFileInputRef.current.value = "";
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : "Voice clone failed.");
    } finally {
      setCloneCreating(false);
    }
  };

  const deleteClone = async (id: string) => {
    if (cloneDeletingId) return;
    setCloneDeletingId(id);
    setCloneError(null);
    try {
      const res = await fetch(
        `/api/studio/voiceover/fish-clone?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        code?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? cloneErrorMessage(data?.code));
      }
      setClones((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setCloneDeletingId(null);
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
      <StudioToolHeader icon={Waveform} title="Voiceover Studio" />
      <div className={studioCardClass}>
        <div>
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
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
            <p className="text-[13px] text-muted-foreground">
              {fishStatus === "configured"
                ? "Kokoro has no Hindi voice in this build — use the Fish Audio Hindi voices below to generate an MP3."
                : "Kokoro has no Hindi voice in this build, and Fish Audio isn't set up on this workspace yet — ask the workspace owner to add the Fish Audio key."}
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
          <p className="mt-1 text-[13px] text-muted-foreground">
            Fish Audio voices — not set up yet.
          </p>
        )}
        {fishStatus === "error" && (
          <p className="mt-1 text-[13px] text-muted-foreground">
            Fish Audio setup could not be checked.
          </p>
        )}
        {fishStatus === "configured" && (
          <>
            <div className="mt-3 space-y-2">
              {fishVisibleVoices.map((v) => {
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
                        onClick={() => playFishPreview(v.id)}
                        disabled={fishPreviewVoiceId !== null}
                      >
                        <Play className="w-4 h-4" /> Preview
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {fishHiddenCount > 0 && !fishListExpandedForLanguage && (
              <button
                type="button"
                onClick={() =>
                  setFishListExpanded((prev) => ({
                    ...prev,
                    [fishSampleLanguage]: true,
                  }))
                }
                className="mt-3 w-full rounded-lg bg-[linear-gradient(120deg,#F97316,#EC4899)] px-4 py-2.5 text-sm font-semibold text-obsidian hover:opacity-90 transition-opacity"
              >
                View more voices ({fishHiddenCount} more)
              </button>
            )}
            {fishHiddenCount > 0 && fishListExpandedForLanguage && (
              <button
                type="button"
                onClick={() =>
                  setFishListExpanded((prev) => ({
                    ...prev,
                    [fishSampleLanguage]: false,
                  }))
                }
                className="mt-3 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
              >
                Show less
              </button>
            )}
            {fishPreviewError && (
              <p role="alert" className="mt-2 text-xs text-red-500">
                {fishPreviewError}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={studioPrimaryButtonClass}
                onClick={() => generateFish()}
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
                Fish generation accepts up to 5,000.{" "}
                {language === "hi"
                  ? "Shorten it to 5,000 characters."
                  : "Shorten it, or use Kokoro export below."}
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

            {/* ── Clone your voice ── */}
            <div className="mt-4 border-t border-border pt-4">
              <h4 className="text-sm font-semibold">Clone your voice</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                10–30 second clip, one speaker, no background music.
              </p>
              <div className="mt-3 space-y-2">
                <input
                  ref={cloneFileInputRef}
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a,.opus"
                  className={studioInputClass}
                  onChange={(e) =>
                    setCloneFile(e.target.files?.[0] ?? null)
                  }
                />
                <input
                  type="text"
                  className={studioInputClass}
                  placeholder="Voice name"
                  value={cloneTitle}
                  maxLength={64}
                  onChange={(e) => setCloneTitle(e.target.value)}
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={cloneConsent}
                    onChange={(e) => setCloneConsent(e.target.checked)}
                  />
                  This is my own voice
                </label>
                <button
                  type="button"
                  className={studioPrimaryButtonClass}
                  onClick={createClone}
                  disabled={
                    !cloneFile ||
                    !cloneTitle.trim() ||
                    !cloneConsent ||
                    cloneCreating ||
                    clones.length >= 3
                  }
                >
                  {cloneCreating ? (
                    <CircleNotch className="w-4 h-4 animate-spin" />
                  ) : (
                    <Waveform className="w-4 h-4" />
                  )}
                  {cloneCreating ? "Creating…" : "Create voice"}
                </button>
                {clones.length >= 3 && (
                  <span className="text-xs text-muted-foreground">
                    3 cloned voices — delete one to add another.
                  </span>
                )}
              </div>
              {cloneError && (
                <p role="alert" className="mt-2 text-xs text-red-500">
                  {cloneError}
                </p>
              )}
            </div>

            {clones.filter(
              (c) => c.sample_language === (language === "hi" ? "hi" : "en")
            ).length > 0 && (
              <div className="mt-4 border-t border-border pt-4">
                <h4 className="text-sm font-semibold">My cloned voices</h4>
                <div className="mt-3 space-y-2">
                  {clones
                    .filter(
                      (c) =>
                        c.sample_language ===
                        (language === "hi" ? "hi" : "en")
                    )
                    .map((c) => {
                      const previewing = fishPreviewVoiceId === c.id;
                      const busy =
                        (fishGenerating && cloneBusyId === c.id) ||
                        cloneDeletingId === c.id;
                      return (
                        <div
                          key={c.id}
                          className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              {c.title}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {c.state === "trained"
                                ? "Ready"
                                : c.state === "failed"
                                  ? "Failed"
                                  : "Training…"}
                            </span>
                          </div>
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
                              onClick={() => playFishPreview(c.id)}
                              disabled={fishPreviewVoiceId !== null}
                            >
                              <Play className="w-4 h-4" /> Preview
                            </button>
                          )}
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/60 transition-colors disabled:opacity-60"
                            onClick={() => generateFish(c.id, c.title)}
                            disabled={
                              !text.trim() ||
                              c.state !== "trained" ||
                              fishGenerating
                            }
                          >
                            {busy ? (
                              <CircleNotch className="w-4 h-4 animate-spin" />
                            ) : (
                              <FileAudio className="w-4 h-4" />
                            )}
                            Generate
                          </button>
                          <button
                            type="button"
                            className="rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-60"
                            onClick={() => deleteClone(c.id)}
                            disabled={cloneDeletingId !== null}
                          >
                            Delete
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </>
        )}
        <Link
          href="/studio/voices"
          className="mt-4 block text-center text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
        >
          View all voices
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={studioCardClass}>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Play className="w-4 h-4" /> Preview, browser speech
          </h3>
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
            <p className="mt-1 text-[13px] text-muted-foreground">
              {fishStatus === "configured"
                ? "Kokoro export has no Hindi voice — generate the MP3 with a Fish Audio Hindi voice in the section above."
                : "Kokoro export has no Hindi voice, and Fish Audio isn't set up on this workspace yet."}
            </p>
          ) : (
            <>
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
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    The voice model could not be downloaded or started here.
                    {engineDetail ? ` (${engineDetail})` : ""}
                  </p>
                </div>
              )}
              {engine.phase === "error" && engine.errorCode === "generation_failed" && (
                <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
                  <p className="flex items-center gap-1.5 text-[13px] font-medium">
                    <Warning className="w-4 h-4" /> Generation failed partway through.
                  </p>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Try again.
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
