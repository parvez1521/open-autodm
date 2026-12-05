/**
 * Script Writer AI providers.
 *
 * Primary: Cloudflare Workers AI - Llama 3.3 70B (fp8-fast).
 *   Two ways in, tried in this order:
 *   1. The Workers AI binding (`AI`) when the app itself runs on
 *      Cloudflare via OpenNext - zero keys, zero extra setup, free
 *      allocation of 10,000 neurons/day on the Workers account.
 *   2. The Workers AI REST API when CLOUDFLARE_ACCOUNT_ID +
 *      CLOUDFLARE_API_TOKEN are set - this is the path for Vercel
 *      deployments and local development.
 *
 * Optional fallback: Groq (GROQ_API_KEY).
 *   Groq's free tier is fast and generous; its model catalogue changes
 *   often, so a small chain of currently-served free models is tried in
 *   order and the first that answers wins.
 *
 * Nothing here is added to the strict getEnv() schema on purpose:
 * existing deployments must keep booting without any AI variables set.
 * When no provider is configured the route returns a setup error with
 * exact instructions instead of failing mysteriously.
 */

import { createLogger } from "@/lib/logger";
import type { WorkersAiBindingStatus } from "./status";

const logger = createLogger("script-writer");

export type AiProviderName = "workers-ai" | "groq";

export interface AiResult {
  text: string;
  provider: AiProviderName;
  model: string;
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const WORKERS_AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

/** Default cap for a full script (the prompt's JSON shape is ~1500-2500 tokens); continuations need far less. */
const DEFAULT_MAX_TOKENS = 3000;

/* Groq free-tier models, best first. This mirrors the model list the
   Creator Studio Groq client (lib/studio/groq.ts) runs against the
   same account: the older llama names were retired by Groq and answer
   404/model_not_found. A model that no longer exists is skipped the
   same way, so keep the two lists in step when the catalogue rotates. */
const GROQ_MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];

export function providerStatus(): { workersAiRest: boolean; groq: boolean } {
  return {
    workersAiRest: Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN),
    groq: Boolean(process.env.GROQ_API_KEY),
  };
}

/**
 * Probe the Workers AI binding state. The binding exists only when the
 * app runs on Cloudflare via OpenNext, so env vars cannot confirm it:
 * "available" when the Cloudflare context carries a working AI binding,
 * "unavailable" when the context exists but carries no binding,
 * "unknown" off-Cloudflare or when the probe itself fails. Never throws.
 */
export async function workersAiBindingStatus(): Promise<WorkersAiBindingStatus> {
  try {
    const mod = (await import("@opennextjs/cloudflare")) as unknown as {
      getCloudflareContext?: (opts?: { async?: boolean }) => Promise<{ env?: Record<string, unknown> }>;
    };
    if (!mod.getCloudflareContext) return "unknown";
    const ctx = await mod.getCloudflareContext({ async: true });
    const ai = ctx?.env?.AI as { run?: unknown } | undefined;
    if (ai && typeof ai.run === "function") return "available";
    return ctx?.env ? "unavailable" : "unknown";
  } catch {
    return "unknown";
  }
}

/** Try the Workers AI binding via OpenNext's Cloudflare context. */
async function tryWorkersAiBinding(messages: ChatMessage[], maxTokens: number): Promise<AiResult | null> {
  try {
    // Dynamic import: this package is only present/meaningful on
    // Cloudflare builds. On Vercel or local Node it throws and we
    // fall through to the REST path.
    const mod = (await import("@opennextjs/cloudflare")) as unknown as {
      getCloudflareContext?: (opts?: { async?: boolean }) => Promise<{ env?: Record<string, unknown> }>;
    };
    if (!mod.getCloudflareContext) return null;
    const ctx = await mod.getCloudflareContext({ async: true });
    const ai = ctx?.env?.AI as
      | { run: (model: string, input: { messages: ChatMessage[]; max_tokens?: number }) => Promise<{ response?: string }> }
      | undefined;
    if (!ai || typeof ai.run !== "function") return null;
    const out = await ai.run(WORKERS_AI_MODEL, { messages, max_tokens: maxTokens });
    const rawResponse: unknown = (out as { response?: unknown } | undefined)?.response;
    const text =
      typeof rawResponse === "string" ? rawResponse : rawResponse ? JSON.stringify(rawResponse) : "";
    if (!text) return null;
    return { text, provider: "workers-ai", model: WORKERS_AI_MODEL };
  } catch {
    return null;
  }
}

async function tryWorkersAiRest(messages: ChatMessage[], maxTokens: number): Promise<AiResult | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) return null;
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${WORKERS_AI_MODEL}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages, max_tokens: maxTokens }),
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    logger.warn({ status: res.status, body: body.slice(0, 300) }, "Workers AI REST call failed");
    return null;
  }
  const json = (await res.json()) as { result?: { response?: unknown } };
  const rawResponse: unknown = json?.result?.response;
  const text =
    typeof rawResponse === "string" ? rawResponse : rawResponse ? JSON.stringify(rawResponse) : "";
  if (!text) return null;
  return { text, provider: "workers-ai", model: WORKERS_AI_MODEL };
}

async function tryGroq(messages: ChatMessage[], maxTokens: number): Promise<AiResult | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  for (const model of GROQ_MODELS) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        // No response_format: Groq's json_object mode makes the
        // gpt-oss models fail with a 400 json_validate_failed before
        // their content can be used. The system prompt already demands
        // a bare JSON object and parseGeneratedScript tolerates fences
        // and surrounding prose. Same pattern as lib/studio/groq.ts.
        max_tokens: maxTokens,
        temperature: 0.8,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.warn({ model, status: res.status, body: body.slice(0, 300) }, "Groq call failed, trying next model");
      continue;
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json?.choices?.[0]?.message?.content ?? "";
    if (text) return { text, provider: "groq", model };
  }
  return null;
}

/**
 * Generate with the requested strategy. "auto" = Workers AI primary,
 * Groq fallback - the configuration the product ships with.
 * `opts.maxTokens` caps the reply (default 3000); continuations pass a
 * smaller cap since only the remainder of the JSON is still missing.
 */
export async function generateWithAi(
  messages: ChatMessage[],
  preference: "auto" | "workers-ai" | "groq",
  opts?: { maxTokens?: number },
): Promise<AiResult | null> {
  const maxTokens = opts?.maxTokens ?? DEFAULT_MAX_TOKENS;
  if (preference === "workers-ai") {
    return (await tryWorkersAiBinding(messages, maxTokens)) ?? (await tryWorkersAiRest(messages, maxTokens));
  }
  if (preference === "groq") {
    return tryGroq(messages, maxTokens);
  }
  const workers = (await tryWorkersAiBinding(messages, maxTokens)) ?? (await tryWorkersAiRest(messages, maxTokens));
  if (workers) return workers;
  return tryGroq(messages, maxTokens);
}

export const NO_PROVIDER_MESSAGE =
  "Free AI isn't available right now — try again later.";
