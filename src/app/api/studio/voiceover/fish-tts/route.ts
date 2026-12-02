/**
 * Creator Studio — Fish Audio TTS endpoint.
 *
 * GET  /api/studio/voiceover/fish-tts
 *   { ok: true, configured: boolean } — whether the worker has a
 *   Fish Audio API key. The key itself never leaves the server.
 *
 * POST /api/studio/voiceover/fish-tts
 *   { mode: "preview", voiceId }            → fixed sample text, MP3
 *   { mode: "generate", voiceId, text }     → full text (≤5000 chars), MP3
 *
 * Zero-cost contract (same shape as /api/studio/generate):
 *  - The ONLY provider is Fish Audio's free model `s2.1-pro-free`,
 *    used only when FISH_AUDIO_API_KEY is configured. With no key
 *    the route returns a typed `not_configured` response and the
 *    Studio keeps working on Kokoro — Fish here is an enhancement,
 *    never a dependency.
 *  - The paid model is NEVER auto-used: a 402 from Fish surfaces as
 *    `quota_reached` instead of spending money.
 *  - Expected degradations (not configured / quota / provider
 *    unavailable) return HTTP 200 with a typed `code`, so the client
 *    can label the fallback honestly. The route's OWN per-user
 *    throttle is the only 429.
 *  - Previews are cached per voice (see src/lib/studio/fishAudio.ts),
 *    so a preview costs one Fish call per voice per worker isolate
 *    and is instant after that. Cache hits skip the per-user limiter
 *    entirely — no Fish call happens, so nothing is spent.
 *  - Per-user rate limiting is in-memory at this tier (per instance,
 *    resets on restart) — a cost guardrail for the shared free pool,
 *    not a billing-grade quota. Generate is stricter than preview:
 *    3/minute, 20/day per user.
 *  - Nothing about the prompt or output is persisted by this route.
 */

import { z } from 'zod';
import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createPerUserRateLimiter } from '@/lib/studio/groq';
import {
  FISH_GENERATE_MAX_CHARS,
  FishError,
  getFishPreview,
  getFishVoice,
  hasFishPreviewCached,
  synthesizeFishSpeech,
  type FishSampleLanguage,
} from '@/lib/studio/fishAudio';
import { getClonedVoice } from '@/lib/studio/fishClones';
import { createServiceClient } from '@/lib/supabase/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:studio:voiceover:fish-tts');

const PreviewRequestSchema = z.object({
  mode: z.literal('preview'),
  voiceId: z.string().trim().min(1).max(64),
});

const GenerateRequestSchema = z.object({
  mode: z.literal('generate'),
  voiceId: z.string().trim().min(1).max(64),
  text: z.string().trim().min(1).max(FISH_GENERATE_MAX_CHARS),
});

const RequestSchema = z.discriminatedUnion('mode', [
  PreviewRequestSchema,
  GenerateRequestSchema,
]);

// Module-level singletons: the per-user limiters live for the process.
const previewLimiter = createPerUserRateLimiter({
  perMinute: 10,
  perDay: 100,
});
const generateLimiter = createPerUserRateLimiter({
  perMinute: 3,
  perDay: 20,
});

/** Studio-wide degradation code for a Fish provider failure. */
function fishCode(
  err: FishError
): 'unauthorized' | 'quota_reached' | 'rate_limited' | 'fish_unavailable' {
  switch (err.code) {
    case 'unauthorized':
      return 'unauthorized';
    case 'quota':
      return 'quota_reached';
    case 'rate_limited':
      return 'rate_limited';
    default:
      return 'fish_unavailable';
  }
}

function audioResponse(audio: ArrayBuffer, cached: boolean): Response {
  return new Response(audio, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'X-Fish-Cached': cached ? '1' : '0',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  return Response.json({
    ok: true,
    configured: Boolean(process.env['FISH_AUDIO_API_KEY']),
  });
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const voice = getFishVoice(parsed.data.voiceId);
  // Cloned voices are not in the static catalogue — they live in
  // the caller's own DB rows. Only a trained clone may be used
  // (Fish rejects a reference_id that is still training). A missing
  // table (migration not applied) degrades to "unknown voice" here,
  // never to a 500 — the clone routes report that state properly.
  let cloneSampleLanguage: FishSampleLanguage | undefined;
  if (!voice) {
    try {
      const clone = await getClonedVoice(
        createServiceClient(),
        user.id,
        parsed.data.voiceId
      );
      if (clone && clone.state === 'trained') {
        cloneSampleLanguage = clone.sample_language;
      }
    } catch {
      // Fall through to the 400 below.
    }
  }
  if (!voice && !cloneSampleLanguage) {
    return Response.json({ error: 'Unknown Fish voice' }, { status: 400 });
  }

  const apiKey = process.env['FISH_AUDIO_API_KEY'];
  if (!apiKey) {
    return Response.json({ ok: false, code: 'not_configured' });
  }

  try {
    if (parsed.data.mode === 'preview') {
      // A cache hit costs nothing and skips the limiter entirely.
      if (!hasFishPreviewCached(parsed.data.voiceId)) {
        const refusal = previewLimiter.check(user.id);
        if (refusal) {
          logger.warn(
            { userId: user.id, refusal },
            'Fish preview refused by per-user limiter'
          );
          return Response.json(
            { ok: false, code: refusal },
            { status: 429 }
          );
        }
        previewLimiter.record(user.id);
      }
      const result = await getFishPreview({
        apiKey,
        voiceId: parsed.data.voiceId,
        sampleLanguage: cloneSampleLanguage,
      });
      return audioResponse(result.audio, result.cached);
    }

    const refusal = generateLimiter.check(user.id);
    if (refusal) {
      logger.warn(
        { userId: user.id, refusal },
        'Fish generate refused by per-user limiter'
      );
      return Response.json({ ok: false, code: refusal }, { status: 429 });
    }
    generateLimiter.record(user.id);

    const audio = await synthesizeFishSpeech({
      apiKey,
      voiceId: parsed.data.voiceId,
      text: parsed.data.text,
    });
    return audioResponse(audio, false);
  } catch (err) {
    if (err instanceof FishError) {
      const code = fishCode(err);
      logger.warn(
        { userId: user.id, code },
        'Fish Audio request degraded'
      );
      return Response.json({ ok: false, code });
    }
    logger.error({ err }, 'Fish Audio request failed unexpectedly');
    return Response.json({ ok: false, code: 'fish_unavailable' });
  }
}
