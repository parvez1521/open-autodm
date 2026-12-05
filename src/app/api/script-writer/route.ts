/**
 * Viral Script Writer - generate + provider status.
 *
 * Auth: same rule as every other API route - identity comes from the
 * verified Supabase JWT, never from the request body. Access requires
 * a verified identity, so this also keeps the owner's free AI quota
 * from being burned by strangers.
 *
 * This feature talks to NO Meta/Instagram API and needs NO new Meta
 * permission - it is a pure writing tool, so it has no effect on the
 * app's Meta App Review submission.
 */

import { z } from "zod";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createLogger } from "@/lib/logger";
import {
  buildContinuationMessages,
  buildScriptMessages,
  looksLikeFreshRestart,
  looksTruncatedJson,
  parseGeneratedScript,
  salvageTruncatedJson,
  stitchWithMethod,
} from "@/lib/script-writer/prompt";
import {
  generateWithAi,
  providerStatus,
  workersAiBindingStatus,
  NO_PROVIDER_MESSAGE,
} from "@/lib/script-writer/providers";
import type { ScriptWriterStatus } from "@/lib/script-writer/status";
import { createPerUserRateLimiter } from "@/lib/studio/groq";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const logger = createLogger("api:script-writer");

// Rate limiting (2026-11-09): the Studio AI routes have always run
// behind the shared per-user limiter (lib/studio/groq.ts); this
// route generated against the same free AI quota WITHOUT one. Same
// limiter, same defaults (10/min burst, 50/day per user), counted
// on attempts so a failing provider cannot be hammered either.
const limiter = createPerUserRateLimiter();

const GenerateSchema = z.object({
  topic: z.string().min(3, "topic is too short").max(600),
  niche: z.string().min(1).max(80),
  language: z.enum(["english", "hindi", "hinglish"]),
  durationSeconds: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60), z.literal(90)]),
  tone: z.string().min(1).max(60),
  hookStyle: z.string().min(1).max(60),
  audience: z.string().max(200).optional(),
  ctaKeyword: z
    .string()
    .min(1)
    .max(30)
    .transform((s) => s.trim().toUpperCase().replace(/\s+/g, "")),
  ctaResource: z.string().max(200).optional(),
  provider: z.enum(["auto", "workers-ai", "groq"]).default("auto"),
});

/** GET - which AI providers are configured (booleans only, never keys). */
export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const status: ScriptWriterStatus = {
    ...providerStatus(),
    // The binding cannot be confirmed from env vars, so probe it:
    // "available" on Cloudflare with the binding, "unavailable" when
    // the context exists without one, "unknown" anywhere else. The UI
    // must not read "unknown" as "unavailable".
    workersAiBinding: await workersAiBindingStatus(),
  };
  return Response.json(status);
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = GenerateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid input", issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) },
      { status: 400 },
    );
  }

  const refusal = limiter.check(user.id);
  if (refusal) {
    logger.warn({ userId: user.id, refusal }, "Script generation refused by per-user limiter");
    return Response.json(
      {
        error: refusal,
        message:
          refusal === "daily_quota_reached"
            ? "You have reached today's script generation limit. Please try again tomorrow."
            : "Too many script requests in a row. Please wait a minute and try again.",
      },
      { status: 429 },
    );
  }
  limiter.record(user.id);

  const messages = buildScriptMessages(parsed.data);
  const result = await generateWithAi(messages, parsed.data.provider);
  if (!result) {
    logger.warn({ userId: user.id, preference: parsed.data.provider }, "Script generation failed - no provider answered");
    return Response.json({ error: "ai_unavailable", message: NO_PROVIDER_MESSAGE }, { status: 503 });
  }

  // Recovery on an unparseable reply — at most ONE extra generation, so
  // a request never costs more than 2 generations (per-user limiter is
  // per request, and the free neurons quota is shared).
  let used = result;
  let script = parseGeneratedScript(result.text);
  let recovery:
    | "none"
    | "continuation"
    | "groq-fallback"
    | "fresh-retry"
    | "salvage-close"
    | "salvage-after-stitch" = "none";
  // Why the repair failed, when it did — the round-1 warn only logged
  // `recovery: "none"` for both a dead continuation call and a failed
  // stitch, so the next diagnosis had to guess. "stitch-exact" /
  // "stitch-close" say which stitch attempt saved the script.
  let recoveryDetail: string | undefined;
  let continuationLen: number | undefined;
  let continuationHead: string | undefined;
  if (!script) {
    if (looksTruncatedJson(result.text)) {
      // The model stopped mid-JSON (~475 tokens in the observed case,
      // far under the 3000 cap: it emitted EOS early). Ask the SAME
      // provider to finish the JSON it started — a continuation, not a
      // fresh prompt that may stop at the same place. Small cap: only
      // the remainder of the JSON is still missing.
      const continuation = await generateWithAi(
        buildContinuationMessages(messages, result.text),
        result.provider,
        { maxTokens: 1000 },
      );
      if (continuation) {
        continuationLen = continuation.text.length;
        // A continuation that parses on its own is a full re-emission:
        // take it as-is (the pre-round-3 "continuation-only" path).
        const alone = parseGeneratedScript(continuation.text);
        if (alone) {
          used = continuation;
          script = alone;
          recovery = "continuation";
          recoveryDetail = "continuation-only";
        } else if (looksLikeFreshRestart(continuation.text)) {
          // Live 2026-12-06 (19:30:16Z / 19:31:24Z): the model does NOT
          // continue — it restarts a brand-new object and truncates
          // again mid-sections (1684 / 1839 chars). A restart carries
          // no remainder, so every stitch variant can only corrupt the
          // primary: the close-stitched hybrid embeds the fresh object
          // inside "hashtags" as "[object Object]". Ignore the restart
          // and salvage the primary alone instead.
          recoveryDetail = "continuation-restart";
          continuationHead = continuation.text.slice(0, 200);
          const salvaged = salvageTruncatedJson(result.text);
          if (salvaged) {
            script = salvaged;
            recovery = "salvage-after-stitch";
          }
        } else {
          const stitched = stitchWithMethod(result.text, continuation.text);
          if (stitched) {
            used = continuation;
            script = stitched.script;
            recovery = "continuation";
            recoveryDetail =
              stitched.method === "direct" || stitched.method === "overlap" || stitched.method === "continuation-only"
                ? "stitch-exact"
                : "stitch-close";
          } else {
            // Every stitch attempt failed — including closing the braces
            // on the stitched and truncated strings. Log what the model
            // actually returned so the next diagnosis can see it.
            recoveryDetail = "stitch-failed";
            continuationHead = continuation.text.slice(0, 200);
            // Explicit route-level fallback: the primary alone may
            // already hold the script. stitchWithMethod tries this
            // last as "close-truncated", so this only fires if that
            // path is ever bypassed — one cheap call, and it is the
            // path the "salvage-after-stitch" recovery value names.
            const salvaged = salvageTruncatedJson(result.text);
            if (salvaged) {
              script = salvaged;
              recovery = "salvage-after-stitch";
            }
          }
        }
      } else {
        // The continuation call itself answered nothing (binding error
        // or an empty reply) — the partial is still closed into a
        // usable script when it already holds the sections. No third
        // generation: the 2-per-request budget is spent.
        recoveryDetail = "continuation-null";
        continuationLen = 0;
        const salvaged = salvageTruncatedJson(result.text);
        if (salvaged) {
          script = salvaged;
          recovery = "salvage-close";
        }
      }
    } else if (parsed.data.provider === "auto") {
      // "Auto" promises a fallback chain: if the primary provider
      // answered with output the parser cannot use, give the fallback
      // provider one chance before reporting bad_model_output.
      // (Dead today without GROQ_API_KEY — kept so the chain revives
      // the moment a key is configured.)
      const fallback = await generateWithAi(messages, "groq");
      if (fallback && fallback.provider !== result.provider) {
        const retry = parseGeneratedScript(fallback.text);
        if (retry) {
          used = fallback;
          script = retry;
          recovery = "groq-fallback";
        }
      }
    } else {
      // Explicit provider, non-JSON output: one fresh attempt on the
      // same provider — a second sample may complete where the first
      // did not.
      const retryResult = await generateWithAi(messages, parsed.data.provider);
      if (retryResult) {
        const retry = parseGeneratedScript(retryResult.text);
        if (retry) {
          used = retryResult;
          script = retry;
          recovery = "fresh-retry";
        }
      }
    }
  }
  if (!script) {
    const warnFields: Record<string, unknown> = {
      provider: used.provider,
      model: used.model,
      truncated: looksTruncatedJson(result.text),
      recovery,
    };
    if (recoveryDetail) warnFields.recoveryDetail = recoveryDetail;
    if (continuationLen !== undefined) warnFields.continuationLen = continuationLen;
    if (continuationHead !== undefined) warnFields.continuationHead = continuationHead;
    logger.warn(warnFields, "Model returned unparseable output");
    // Honest error: a truncated reply says so (the repair was tried
    // and failed); a non-JSON reply keeps the original wording.
    const message = looksTruncatedJson(result.text)
      ? "The AI model's reply was cut off before the script was complete, and the automatic repair could not finish it. Please try Generate again."
      : "The AI model returned a response that could not be parsed as a script. Please try Generate again.";
    return Response.json(
      {
        error: "bad_model_output",
        message,
        raw: result.text.slice(0, 4000),
      },
      { status: 502 },
    );
  }

  // The prompt demands the creator's keyword back; enforce it server-side
  // so a drifting model can never break the automation connection.
  script.ctaKeyword = parsed.data.ctaKeyword;

  // Which repair (if any) saved the script — surfaced so the client and
  // tests can tell a salvaged script from a clean first-attempt one.
  // "none" is omitted: a direct parse needs no explanation.
  return Response.json({
    script,
    provider: used.provider,
    model: used.model,
    ...(recovery !== "none" ? { recovery } : {}),
  });
}
