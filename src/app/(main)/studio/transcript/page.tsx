"use client";

/**
 * Creator Studio — Transcript Tools (Programme S2).
 *
 * Paste a transcript or upload a caption file (.srt / .vtt / .txt) and
 * everything is processed locally in the browser: statistics, a
 * timestamped view, a cleaned single-paragraph form, clean-text and
 * SRT downloads, saving to Projects, and a hand-off into the Script
 * Builder. There is deliberately no URL import — see the honest note
 * in the header.
 */

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { FileText, FloppyDisk, Check, CaretDown, DownloadSimple, ArrowRight, Microphone } from "@/components/phosphor";
import {
  cleanTranscriptText,
  formatTimestamp,
  parseTranscript,
  serializeSrt,
  timestampedText,
  transcriptStats,
} from "@/lib/studio/transcriptEngine";
import {
  SPEECH_LANGUAGE_CHOICES,
  SPEECH_MODELS,
  wordsToSegments,
  type SpeechLanguage,
  type SpeechModel,
} from "@/lib/studio/speechModels";
import { SPEECH_MEDIA_ACCEPT, validateSpeechFile } from "@/lib/studio/speechAudio";
import {
  SPEECH_STAGE_LABELS,
  canTranscribeInBrowser,
  runSpeechTranscribe,
  type SpeechStage,
  type SpeechTranscribeRun,
} from "@/lib/studio/speechTranscribe";
import type {
  TranscriptDoc,
  TranscriptProjectPayload,
} from "@/lib/studio/types";
import {
  getBrowserProjectStore,
  STUDIO_PROJECTS_SAVE_FAILED_MESSAGE,
} from "@/lib/studio/projects";
import { getBrowserHandoffStore } from "@/lib/studio/handoff";
import {
  CopyButton,
  StudioToolHeader,
  studioCardClass,
  studioInputClass,
  studioLabelClass,
  studioPrimaryButtonClass,
} from "@/components/studio/ui";
import { cn } from "@/lib/utils";

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted/60 transition-colors disabled:opacity-60";

/**
 * Language picker for speech-to-text (2026-12-03): one button showing
 * the selected language, an animated menu with all 23 languages.
 * Fade + slight scale/slide via motion/react, same as the site's other
 * popovers. Keyboard: arrows move, Enter picks, Escape closes.
 */
function SpeechLanguageDropdown({
  value,
  onChange,
  disabled,
}: {
  value: SpeechLanguage;
  onChange: (language: SpeechLanguage) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = SPEECH_LANGUAGE_CHOICES.findIndex((c) => c.key === value);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const choose = (choice: SpeechModel) => {
    onChange(choice.key);
    setOpen(false);
    buttonRef.current?.focus();
  };

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        listRef.current?.contains(e.target as Node) ||
        buttonRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Keep the active option focused + visible while navigating.
  useEffect(() => {
    if (!open) return;
    const el = optionRefs.current[activeIndex];
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const openMenu = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const onButtonKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open) openMenu();
    }
  };

  const onListKeyDown = (e: React.KeyboardEvent) => {
    const count = SPEECH_LANGUAGE_CHOICES.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % count);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + count) % count);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const choice = SPEECH_LANGUAGE_CHOICES[activeIndex];
      if (choice) choose(choice);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        id="stt-language-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="stt-language-label stt-language-button"
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onButtonKeyDown}
        className={cn(
          "inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs text-foreground transition-colors hover:bg-muted/60 disabled:opacity-60",
          open && "border-primary"
        )}
      >
        {SPEECH_MODELS[value].choiceLabel}
        <CaretDown
          className={cn(
            "w-3.5 h-3.5 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            role="listbox"
            aria-labelledby="stt-language-label"
            onKeyDown={onListKeyDown}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 z-50 mt-1 max-h-64 w-72 max-w-[calc(100vw-48px)] overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl"
          >
            {SPEECH_LANGUAGE_CHOICES.map((choice, i) => (
              <li key={choice.key} role="presentation">
                <button
                  ref={(el) => {
                    optionRefs.current[i] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={choice.key === value}
                  onClick={() => choose(choice)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                    i === activeIndex ? "bg-muted" : "bg-transparent",
                    choice.key === value ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  <span className="w-4 shrink-0">
                    {choice.key === value && <Check className="w-3.5 h-3.5 text-primary" />}
                  </span>
                  {choice.choiceLabel}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TranscriptToolsPage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [doc, setDoc] = useState<TranscriptDoc | null>(null);
  const [view, setView] = useState<"timestamped" | "clean">("timestamped");
  const [removeBracketed, setRemoveBracketed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Speech-to-text: a video or audio file transcribed in this browser
  // (Whisper base, ~90 MB model downloaded once and cached; the file
  // itself is never uploaded).
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [sttLanguage, setSttLanguage] = useState<SpeechLanguage>("en");
  const [sttStage, setSttStage] = useState<SpeechStage | null>(null);
  const [sttProgress, setSttProgress] = useState(0);
  const [sttDevice, setSttDevice] = useState<string | null>(null);
  const [sttError, setSttError] = useState<string | null>(null);
  const [sttRunning, setSttRunning] = useState(false);
  const [sttWords, setSttWords] = useState(0);
  const [sttSupported, setSttSupported] = useState(false);
  const sttRunRef = useRef<SpeechTranscribeRun | null>(null);

  useEffect(() => {
    setSttSupported(canTranscribeInBrowser());
  }, []);

  const stats = doc ? transcriptStats(doc) : null;
  const cleanText = doc ? cleanTranscriptText(doc, { removeBracketed }) : "";
  const srtText = doc ? serializeSrt(doc) : "";
  const displayText = doc
    ? view === "timestamped"
      ? timestampedText(doc)
      : cleanText
    : "";

  const handleInputChange = (value: string) => {
    setInput(value);
    // Clear the previous result so stale output is never shown as
    // current once the input has changed.
    setDoc(null);
    setSaved(false);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setInput(text);
    setFileName(file.name);
    setDoc(null);
    setSaved(false);
  };

  const process = () => {
    if (!input.trim()) return;
    setDoc(parseTranscript(input));
    setSaved(false);
  };

  const handleMediaFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const problem = validateSpeechFile(file);
    if (problem) {
      setMediaFile(null);
      setSttError(problem);
      return;
    }
    setMediaFile(file);
    setSttError(null);
    setSttStage(null);
    setSttProgress(0);
    setSttWords(0);
  };

  const transcribe = () => {
    if (!mediaFile || sttRunning) return;
    setSttError(null);
    setSttRunning(true);
    setSttProgress(0);
    setSttWords(0);
    const run = runSpeechTranscribe(mediaFile, sttLanguage, {
      onStatus: (stage, progress, device) => {
        setSttStage(stage);
        setSttProgress(progress);
        if (device) setSttDevice(device);
      },
      onPartial: (words, progress) => {
        setSttWords(words.length);
        setSttProgress(progress);
      },
    });
    sttRunRef.current = run;
    run.promise
      .then((result) => {
        const segments = wordsToSegments(result.words);
        if (segments.length === 0) {
          setSttError("No speech was found in this file.");
        } else {
          setDoc({ format: "srt", segments, skipped: 0 });
          setFileName(mediaFile.name);
          setSaved(false);
        }
        setSttRunning(false);
        sttRunRef.current = null;
      })
      .catch((err: unknown) => {
        if ((err as { code?: string }).code === "ABORTED") {
          setSttError(null);
        } else {
          setSttError(err instanceof Error ? err.message : "Transcription failed.");
        }
        setSttRunning(false);
        sttRunRef.current = null;
      });
  };

  const cancelTranscribe = () => {
    sttRunRef.current?.cancel();
  };

  const save = () => {
    if (!doc || !stats) return;
    const payload: TranscriptProjectPayload = {
      format: doc.format,
      skipped: doc.skipped,
      segments: doc.segments,
      cleanText,
      stats,
    };
    try {
      getBrowserProjectStore().save({
        kind: "transcript",
        title: `Transcript: ${fileName ?? "Pasted transcript"}`,
        summary: `${stats.words} words · ${stats.segmentCount} segments · ${
          stats.durationSec !== null ? formatTimestamp(stats.durationSec) : "no timings"
        }`,
        payload,
      });
      setSaved(true);
      setSaveError(null);
    } catch {
      setSaved(false);
      setSaveError(STUDIO_PROJECTS_SAVE_FAILED_MESSAGE);
    }
  };

  const useInScriptBuilder = () => {
    if (!doc) return;
    getBrowserHandoffStore().setScript({
      sourceText: cleanText,
      from: "Transcript Tools",
    });
    router.push("/studio/script");
  };

  return (
    <div className="space-y-5">
      <StudioToolHeader
        icon={FileText}
        title="Transcript Tools"
        purpose="Clean, format and reuse transcripts — paste, upload, or transcribe audio and video in your browser."
      />
      <div className={studioCardClass}>
        <div className="flex items-center gap-2">
          <Microphone className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-medium">Transcribe audio or video</h2>
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Upload a video or audio file (up to 50 MB, 15 min) — transcribed in your
          browser, your file never leaves your device.
        </p>

        <div className="mt-4">
          <label className={studioLabelClass} htmlFor="transcript-media-file">
            Video or audio file
          </label>
          <input
            id="transcript-media-file"
            type="file"
            accept={SPEECH_MEDIA_ACCEPT}
            onChange={handleMediaFile}
            disabled={sttRunning}
            className="block text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-xs file:text-foreground hover:file:bg-muted/60"
          />
          {mediaFile && (
            <p className="mt-1.5 text-xs text-muted-foreground">Loaded: {mediaFile.name}</p>
          )}
        </div>

        <div className="mt-4">
          <span className={studioLabelClass} id="stt-language-label">
            What language is spoken?
          </span>
          <SpeechLanguageDropdown value={sttLanguage} onChange={setSttLanguage} disabled={sttRunning} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={studioPrimaryButtonClass}
            onClick={transcribe}
            disabled={!mediaFile || sttRunning || !sttSupported}
          >
            {sttRunning ? "Transcribing…" : "Transcribe"}
          </button>
          {sttRunning && (
            <button type="button" className={secondaryButtonClass} onClick={cancelTranscribe}>
              Cancel
            </button>
          )}
          {!sttSupported && (
            <span className="text-xs text-muted-foreground">
              This browser can&apos;t run transcription (it needs Web Workers and WebAssembly).
            </span>
          )}
        </div>

        {sttStage && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground">
              {SPEECH_STAGE_LABELS[sttStage]}
              {sttStage === "download"
                ? ` — about ${SPEECH_MODELS[sttLanguage].approxDownloadMb} MB, once, then cached`
                : ""}
              {sttDevice ? ` · ${sttDevice === "webgpu" ? "GPU" : "CPU"}` : ""} ·{" "}
              {Math.round(sttProgress * 100)}%
              {sttWords > 0 ? ` · ${sttWords} words so far` : ""}
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.round(sttProgress * 100)}%` }}
              />
            </div>
          </div>
        )}
        {sttError && (
          <p role="alert" className="mt-3 text-xs text-red-500">
            {sttError}
          </p>
        )}
      </div>
      <div className={studioCardClass}>
        <p className="text-[13px] text-muted-foreground">
          Paste a transcript or upload a caption file (.srt, .vtt, .txt) — check the
          timing, clean it up, download it, or send it to the Script Builder.
        </p>

        <div className="mt-4">
          <label className={studioLabelClass} htmlFor="transcript-input">
            Transcript or caption contents
          </label>
          <textarea
            id="transcript-input"
            className={cn(studioInputClass, "font-mono leading-relaxed")}
            rows={10}
            placeholder={
              "1\n00:00:01,000 --> 00:00:04,000\nPaste your transcript or caption file contents here…"
            }
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
          />
        </div>

        <div className="mt-3">
          <label className={studioLabelClass} htmlFor="transcript-file">
            Or upload a caption file
          </label>
          <input
            id="transcript-file"
            type="file"
            accept=".srt,.vtt,.txt,text/plain"
            onChange={handleFile}
            className="block text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-xs file:text-foreground hover:file:bg-muted/60"
          />
          {fileName && (
            <p className="mt-1.5 text-xs text-muted-foreground">Loaded: {fileName}</p>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            className={studioPrimaryButtonClass}
            onClick={process}
            disabled={!input.trim()}
          >
            Process transcript
          </button>
        </div>
      </div>

      {doc && stats && (
        <>
          <div className={studioCardClass}>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Segments: {stats.segmentCount}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Words: {stats.words}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Duration:{" "}
                {stats.durationSec !== null ? formatTimestamp(stats.durationSec) : "No timings"}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Speaking rate:{" "}
                {stats.wordsPerMinute !== null ? `${stats.wordsPerMinute} wpm` : "—"}
              </span>
              {doc.skipped > 0 && (
                <span className="rounded-full bg-rose-500/10 px-2.5 py-1 text-xs text-rose-500">
                  Skipped cues: {doc.skipped}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex gap-1.5" role="group" aria-label="Transcript view">
                <button
                  type="button"
                  onClick={() => setView("timestamped")}
                  aria-pressed={view === "timestamped"}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs transition-colors",
                    view === "timestamped"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground hover:bg-muted/60"
                  )}
                >
                  Timestamped
                </button>
                <button
                  type="button"
                  onClick={() => setView("clean")}
                  aria-pressed={view === "clean"}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs transition-colors",
                    view === "clean"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground hover:bg-muted/60"
                  )}
                >
                  Clean text
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={removeBracketed}
                  onChange={(e) => {
                    setRemoveBracketed(e.target.checked);
                    setSaved(false);
                  }}
                />
                Remove markers like [Music]
              </label>
            </div>

            <pre className="mt-4 whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-[13px] leading-relaxed font-sans">
              {displayText || "No transcript text found."}
            </pre>
          </div>

          <div className={studioCardClass}>
            <h3 className="text-sm font-medium mb-3">Use this transcript</h3>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={cleanText} label="Copy clean text" />
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => downloadText("transcript-clean.txt", cleanText)}
              >
                <DownloadSimple className="w-3.5 h-3.5" /> Download clean .txt
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => downloadText("transcript.srt", srtText)}
                disabled={srtText === ""}
              >
                <DownloadSimple className="w-3.5 h-3.5" /> Download .srt
              </button>
              {srtText === "" && (
                <span className="text-xs text-muted-foreground">
                  Available when the transcript has timings
                </span>
              )}
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={save}
                disabled={saved}
              >
                {saved ? <Check className="w-3.5 h-3.5" /> : <FloppyDisk className="w-3.5 h-3.5" />}
                {saved ? "Saved" : "Save to Projects"}
              </button>
              {saveError && (
                <span role="alert" className="text-xs text-red-500">
                  {saveError}
                </span>
              )}
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={useInScriptBuilder}
              >
                Use in Script Builder <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
