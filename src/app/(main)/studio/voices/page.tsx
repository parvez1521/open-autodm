"use client";

/**
 * Creator Studio — All voices (2026-12-02).
 *
 * A dedicated page for every free sample voice in the product:
 *  - Fish Audio (21 curated voices, English + Hindi) with TRUE
 *    previews — the same POST /api/studio/voiceover/fish-tts
 *    preview path Voiceover Studio uses, fixed sample text, one
 *    Fish call per voice per worker isolate (server-side cache).
 *  - Kokoro-82M (28 English voices, in your browser) with
 *    browser-speech previews — the preview plays through the
 *    browser's built-in speech, NOT the Kokoro voice itself; the
 *    Kokoro voice applies when a WAV is exported. The page says
 *    so plainly instead of implying otherwise.
 *
 * Every card has a "Use this voice" link to Voiceover Studio with
 * ?voice=<id>, which pre-selects that voice there. The user's own
 * cloned voices are NOT on this page — they stay in "My cloned
 * voices" inside Voiceover Studio.
 *
 * The voice lists are read from the single sources of truth
 * (FISH_VOICES / KOKORO_VOICES via src/lib/studio/allVoices.ts) —
 * no ids are copied here.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Play, Square, Waveform } from "@/components/phosphor";
import {
  KOKORO_PREVIEW_TEXT,
  fishVoicesByGroup,
  kokoroVoicesByGroup,
  voiceoverHrefForVoice,
} from "@/lib/studio/allVoices";
import {
  StudioToolHeader,
  studioCardClass,
} from "@/components/studio/ui";
import { cn } from "@/lib/utils";

type FishStatus = "checking" | "configured" | "not-configured" | "error";

function VoiceCard({
  name,
  meta,
  languageTag,
  previewing,
  previewDisabled,
  onPreview,
  onStop,
  useHref,
}: {
  name: string;
  meta: string;
  languageTag: string;
  previewing: boolean;
  previewDisabled: boolean;
  onPreview: () => void;
  onStop: () => void;
  useHref: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2.5">
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-medium">
          {name}{" "}
          <span className="ml-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
            {languageTag}
          </span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {meta}
        </span>
      </div>
      {previewing ? (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/60 transition-colors"
          onClick={onStop}
        >
          <Square className="w-4 h-4" /> Stop
        </button>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/60 transition-colors disabled:opacity-60"
          onClick={onPreview}
          disabled={previewDisabled}
        >
          <Play className="w-4 h-4" /> Preview
        </button>
      )}
      <Link
        href={useHref}
        className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted/60 transition-colors"
      >
        Use this voice <ArrowUpRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

export default function AllVoicesPage() {
  const fishGroups = fishVoicesByGroup();
  const kokoroGroups = kokoroVoicesByGroup();
  const [fishStatus, setFishStatus] = useState<FishStatus>("checking");
  // One preview at a time across both engines: "fish:<id>" or "kokoro:<id>".
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [fishPreviewError, setFishPreviewError] = useState<string | null>(null);
  const [previewSupported, setPreviewSupported] = useState(false);
  const fishAudioRef = useRef<HTMLAudioElement | null>(null);
  const fishPreviewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setPreviewSupported(
      typeof window !== "undefined" && "speechSynthesis" in window
    );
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
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (fishAudioRef.current) fishAudioRef.current.pause();
      if (fishPreviewUrlRef.current) {
        URL.revokeObjectURL(fishPreviewUrlRef.current);
      }
    };
  }, []);

  // ── Fish Audio preview (true voice, same path as Voiceover Studio) ──
  const stopFishPreview = () => {
    if (fishAudioRef.current) fishAudioRef.current.pause();
    fishAudioRef.current = null;
    if (fishPreviewUrlRef.current) {
      URL.revokeObjectURL(fishPreviewUrlRef.current);
      fishPreviewUrlRef.current = null;
    }
    setPreviewingId(null);
  };

  const playFishPreview = async (voiceId: string) => {
    if (previewingId) return;
    setFishPreviewError(null);
    setPreviewingId(`fish:${voiceId}`);
    try {
      const res = await fetch("/api/studio/voiceover/fish-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", voiceId }),
      });
      const contentType = res.headers.get("Content-Type") ?? "";
      if (!res.ok || !contentType.includes("audio/")) {
        throw new Error("Fish Audio preview is unavailable right now.");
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

  // ── Kokoro preview (browser speech — NOT the Kokoro voice itself) ──
  const stopKokoroPreview = () => {
    if (previewSupported) window.speechSynthesis.cancel();
    setPreviewingId(null);
  };

  const playKokoroPreview = (voiceId: string, lang: "en-US" | "en-GB") => {
    if (!previewSupported || previewingId) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(KOKORO_PREVIEW_TEXT);
    utterance.lang = lang;
    const match = synth
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2)));
    if (match) utterance.voice = match;
    utterance.onend = () => setPreviewingId(null);
    utterance.onerror = () => setPreviewingId(null);
    setPreviewingId(`kokoro:${voiceId}`);
    synth.speak(utterance);
  };

  const fishPreviewsReady = fishStatus === "configured";

  return (
    <div className="space-y-5">
      <StudioToolHeader
        icon={Waveform}
        title="All voices"
        purpose="Every free sample voice in the Studio — hear each one, then open it in Voiceover Studio."
        points={[
          "21 Fish Audio voices with true previews",
          "28 Kokoro voices, free in your browser",
          "Your cloned voices stay in Voiceover Studio",
        ]}
      />

      {/* ── Fish Audio voices ── */}
      <div className={studioCardClass}>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Waveform className="w-4 h-4" /> Fish Audio voices — true previews
        </h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {fishGroups.en.length + fishGroups.hi.length} voices · previews play
          in the exact voice · free model
        </p>
        {fishStatus === "checking" && (
          <p className="mt-3 text-[13px] text-muted-foreground">
            Checking Fish Audio setup…
          </p>
        )}
        {(fishStatus === "not-configured" || fishStatus === "error") && (
          <p className="mt-3 text-[13px] text-muted-foreground">
            Fish Audio voices are not set up on this workspace yet — previews
            need setup. You can still open any voice in Voiceover Studio.
          </p>
        )}
        <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          English · {fishGroups.en.length} voices
        </h4>
        <div className="mt-2 space-y-2">
          {fishGroups.en.map((v) => (
            <VoiceCard
              key={v.id}
              name={v.name}
              meta={`${v.gender === "female" ? "Female" : "Male"} · ${v.languages.join("/").toUpperCase()} · ${v.author} · ${v.tags.join(", ")}`}
              languageTag="English"
              previewing={previewingId === `fish:${v.id}`}
              previewDisabled={previewingId !== null || !fishPreviewsReady}
              onPreview={() => playFishPreview(v.id)}
              onStop={stopFishPreview}
              useHref={voiceoverHrefForVoice(v.id)}
            />
          ))}
        </div>
        <h4 className="mt-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Hindi · {fishGroups.hi.length} voices
        </h4>
        <div className="mt-2 space-y-2">
          {fishGroups.hi.map((v) => (
            <VoiceCard
              key={v.id}
              name={v.name}
              meta={`${v.gender === "female" ? "Female" : "Male"} · ${v.languages.join("/").toUpperCase()} · ${v.author} · ${v.tags.join(", ")}`}
              languageTag="Hindi"
              previewing={previewingId === `fish:${v.id}`}
              previewDisabled={previewingId !== null || !fishPreviewsReady}
              onPreview={() => playFishPreview(v.id)}
              onStop={stopFishPreview}
              useHref={voiceoverHrefForVoice(v.id)}
            />
          ))}
        </div>
        {fishPreviewError && (
          <p role="alert" className="mt-3 text-xs text-red-500">
            {fishPreviewError}
          </p>
        )}
      </div>

      {/* ── Kokoro voices ── */}
      <div className={studioCardClass}>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Waveform className="w-4 h-4" /> Kokoro voices — in your browser
        </h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {kokoroGroups["en-US"].length + kokoroGroups["en-GB"].length} voices
          · free, runs on your device · exports a WAV from Voiceover Studio
        </p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Previews here play through your browser&apos;s built-in speech, not
          the Kokoro voice itself — the Kokoro voice applies when you export.
        </p>
        {!previewSupported && (
          <p className="mt-3 text-[13px] text-muted-foreground">
            This browser does not provide speech preview.
          </p>
        )}
        <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          English (US) · {kokoroGroups["en-US"].length} voices
        </h4>
        <div className="mt-2 space-y-2">
          {kokoroGroups["en-US"].map((v) => (
            <VoiceCard
              key={v.id}
              name={v.name}
              meta={`${v.gender === "female" ? "Female" : "Male"} · English (US)`}
              languageTag="English"
              previewing={previewingId === `kokoro:${v.id}`}
              previewDisabled={previewingId !== null || !previewSupported}
              onPreview={() => playKokoroPreview(v.id, "en-US")}
              onStop={stopKokoroPreview}
              useHref={voiceoverHrefForVoice(v.id)}
            />
          ))}
        </div>
        <h4 className="mt-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          English (GB) · {kokoroGroups["en-GB"].length} voices
        </h4>
        <div className="mt-2 space-y-2">
          {kokoroGroups["en-GB"].map((v) => (
            <VoiceCard
              key={v.id}
              name={v.name}
              meta={`${v.gender === "female" ? "Female" : "Male"} · English (GB)`}
              languageTag="English"
              previewing={previewingId === `kokoro:${v.id}`}
              previewDisabled={previewingId !== null || !previewSupported}
              onPreview={() => playKokoroPreview(v.id, "en-GB")}
              onStop={stopKokoroPreview}
              useHref={voiceoverHrefForVoice(v.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
