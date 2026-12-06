/**
 * Script Writer provider status — pure, client-safe (no node imports).
 *
 * The Cloudflare Workers AI binding cannot be confirmed from server env
 * vars: it exists only when the app runs on Cloudflare via OpenNext.
 * Its state is therefore three-valued, and the UI must never collapse
 * "unknown" into "unavailable" — on 2026-12-05 the badge said
 * "Free AI unavailable" while the binding was in fact answering (it
 * returned unparseable output, which is a different failure).
 */

export type WorkersAiBindingStatus = "available" | "unavailable" | "unknown";

export interface ScriptWriterStatus {
  workersAiRest: boolean;
  groq: boolean;
  workersAiBinding: WorkersAiBindingStatus;
}

export function freeAiBadge(status: ScriptWriterStatus): {
  label: string;
  tone: "ready" | "unknown" | "unavailable";
} {
  if (status.workersAiRest || status.groq || status.workersAiBinding === "available") {
    return { label: "Free AI ready", tone: "ready" };
  }
  if (status.workersAiBinding === "unavailable") {
    // Only claim "unavailable" when the binding was probed and is
    // provably absent AND no other provider is configured.
    return { label: "Free AI unavailable", tone: "unavailable" };
  }
  // Binding state unknown (off-Cloudflare, or the probe failed):
  // say nothing about availability rather than claiming it is off.
  return { label: "Free AI", tone: "unknown" };
}

/**
 * The badge the Script Writer page shows now that Groq serves every
 * generation (owner order, 2026-12-06: no provider selection, Groq is
 * the only provider). Unlike the Workers AI binding, Groq readiness is
 * a plain boolean from env — configured or not, never "unknown" — so
 * the badge is honest either way and never claims Workers AI readiness
 * for generations Groq actually serves.
 */
export function groqAiBadge(status: Pick<ScriptWriterStatus, "groq">): {
  label: string;
  tone: "ready" | "unavailable";
} {
  return status.groq
    ? { label: "Free AI ready", tone: "ready" }
    : { label: "Free AI unavailable", tone: "unavailable" };
}
