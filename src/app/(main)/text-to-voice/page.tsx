"use client";

/**
 * Text-to-Voice — top-level route for the voiceover tool
 * (owner directive, 2026-12-06).
 *
 * Renders the EXISTING voiceover UI (voiceoverClient.tsx) exactly as
 * /studio/voiceover does — same component, same state, same voices
 * and export flow. No gate: any signed-in user gets the live tool.
 * /studio/voiceover keeps working as-is.
 *
 * Browser-only for the same reason as the studio wrapper: the Kokoro
 * export engine runs in the browser via kokoro-js, whose Node build
 * pulls in onnxruntime-node native (.node) binaries. Loading the
 * studio with ssr: false keeps kokoro-js out of the server bundle
 * entirely — the engine code ships only as a client chunk.
 */

import dynamic from "next/dynamic";

const VoiceoverStudioPage = dynamic(() => import("../studio/voiceover/voiceoverClient"), {
  ssr: false,
  loading: () => (
    <p className="text-sm text-muted-foreground">Loading Voiceover Studio…</p>
  ),
});

export default async function TextToVoicePageWrapper({
  searchParams,
}: {
  searchParams?: Promise<{ voice?: string }>;
}) {
  // Deep link from the All voices page: /text-to-voice?voice=<id>
  // pre-selects that voice (Fish or Kokoro) in the tool below.
  const params = (await searchParams) ?? {};
  return <VoiceoverStudioPage initialVoice={params.voice} />;
}
