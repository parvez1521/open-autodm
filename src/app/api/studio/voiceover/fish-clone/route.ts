/**
 * Creator Studio — Fish Audio voice-clone endpoint.
 *
 * GET    /api/studio/voiceover/fish-clone
 *   { ok: true, clones: [...] } — the caller's own clones.
 * GET    /api/studio/voiceover/fish-clone?id=<fish_voice_id>
 *   { ok: true, clone: {...} } — polls Fish for the model's state
 *   and stores the new state when it changed.
 * POST   /api/studio/voiceover/fish-clone (multipart/form-data)
 *   fields: audio (File, .wav/.mp3/.m4a/.opus, ≤10 MB), title,
 *   consent ("true"), sample_language ("en" | "hi", default "en"),
 *   transcript (optional, ≤2000 chars).
 *   → { ok: true, id, title, state }
 * DELETE /api/studio/voiceover/fish-clone?id=<fish_voice_id>
 *   → { ok: true, deleted: true }
 *
 * Zero-cost contract (same shape as /api/studio/voiceover/fish-tts):
 *  - The ONLY provider is Fish Audio's free model path; cloning
 *    uses POST /model with visibility=private ALWAYS and
 *    train_mode=fast. The worker key is the OWNER's Fish key, so
 *    clones land in his Fish account — the Studio only records the
 *    mapping in its own DB (see src/lib/studio/fishClones.ts).
 *  - Expected degradations return HTTP 200 with a typed `code`
 *    (not_configured / clone_limit_reached /
 *    clone_storage_unavailable / fish_unavailable / quota_reached).
 *    The route's OWN per-user throttle is the only 429.
 *  - If the DB write fails AFTER Fish created the model, the model
 *    is deleted from Fish again — never an orphaned model.
 *  - Until the fish_cloned_voices migration is applied, every
 *    mutating call returns clone_storage_unavailable and creates
 *    nothing on Fish.
 *  - Max 3 clones per user (same as Fish's free voice slots).
 *    Create is rate-limited 1/minute, 5/day per user.
 *  - The audio sample is forwarded to Fish once and never stored.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createPerUserRateLimiter } from '@/lib/studio/groq';
import {
  FishError,
  createFishVoiceClone,
  deleteFishVoiceModel,
  getFishVoiceModel,
} from '@/lib/studio/fishAudio';
import {
  FISH_CLONE_MAX_PER_USER,
  FishCloneStorageError,
  countClonedVoices,
  deleteClonedVoice,
  getClonedVoice,
  insertClonedVoice,
  listClonedVoices,
  updateClonedVoiceState,
  type ClonedVoiceRecord,
  type FishCloneSampleLanguage,
} from '@/lib/studio/fishClones';
import { createServiceClient } from '@/lib/supabase/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:studio:voiceover:fish-clone');

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_TITLE_CHARS = 64;
const MAX_TRANSCRIPT_CHARS = 2000;
const ACCEPTED_AUDIO_TYPES = [
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/ogg',
  'audio/opus',
  'audio/webm',
];

const createLimiter = createPerUserRateLimiter({
  perMinute: 1,
  perDay: 5,
});

function cloneResponse(clone: ClonedVoiceRecord) {
  return {
    id: clone.fish_voice_id,
    title: clone.title,
    state: clone.state,
    sample_language: clone.sample_language,
    created_at: clone.created_at,
  };
}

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

function storageCode(err: FishCloneStorageError): 'clone_storage_unavailable' {
  return 'clone_storage_unavailable';
}

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const db = createServiceClient();
  const id = new URL(request.url).searchParams.get('id')?.trim() ?? '';

  try {
    if (!id) {
      const clones = await listClonedVoices(db, user.id);
      return Response.json({ ok: true, clones: clones.map(cloneResponse) });
    }

    const row = await getClonedVoice(db, user.id, id);
    if (!row) {
      return Response.json({ error: 'Voice clone not found' }, { status: 404 });
    }

    // Poll Fish for the live state; store it when it moved.
    const apiKey = process.env['FISH_AUDIO_API_KEY'];
    if (!apiKey) {
      return Response.json({ ok: false, code: 'not_configured' });
    }
    try {
      const model = await getFishVoiceModel({ apiKey, id: row.fish_voice_id });
      if (model.state !== row.state) {
        try {
          await updateClonedVoiceState(db, user.id, row.fish_voice_id, model.state);
          row.state = model.state;
        } catch {
          // State sync is best-effort — the polled state is still returned.
        }
      }
    } catch (err) {
      if (err instanceof FishError) {
        logger.warn(
          { userId: user.id, code: fishCode(err) },
          'Fish clone status poll degraded'
        );
        return Response.json({ ok: false, code: fishCode(err) });
      }
      throw err;
    }
    return Response.json({ ok: true, clone: cloneResponse(row) });
  } catch (err) {
    if (err instanceof FishCloneStorageError) {
      logger.warn(
        { userId: user.id, code: err.code },
        'Fish clone store degraded'
      );
      return Response.json({ ok: false, code: storageCode(err) });
    }
    logger.error({ err }, 'Fish clone read failed unexpectedly');
    return Response.json({ ok: false, code: 'clone_storage_unavailable' });
  }
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: 'Invalid multipart body' }, { status: 400 });
  }

  const audio = form.get('audio');
  const title = String(form.get('title') ?? '').trim();
  const consent = String(form.get('consent') ?? '').trim();
  const sampleLanguageRaw = String(
    form.get('sample_language') ?? 'en'
  ).trim();
  const transcript = String(form.get('transcript') ?? '').trim();

  if (!(audio instanceof File) || audio.size === 0) {
    return Response.json(
      { error: 'An audio sample file is required' },
      { status: 400 }
    );
  }
  if (
    audio.type &&
    !ACCEPTED_AUDIO_TYPES.includes(audio.type.toLowerCase()) &&
    !audio.type.toLowerCase().startsWith('audio/')
  ) {
    return Response.json(
      { error: 'Audio sample must be .wav, .mp3, .m4a or .opus' },
      { status: 400 }
    );
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return Response.json(
      { error: 'Audio sample must be 10 MB or smaller' },
      { status: 400 }
    );
  }
  if (title.length === 0 || title.length > MAX_TITLE_CHARS) {
    return Response.json(
      { error: 'A voice name of 1–64 characters is required' },
      { status: 400 }
    );
  }
  if (consent !== 'true') {
    return Response.json(
      { error: 'Confirm this is your own voice to continue' },
      { status: 400 }
    );
  }
  if (sampleLanguageRaw !== 'en' && sampleLanguageRaw !== 'hi') {
    return Response.json(
      { error: 'sample_language must be "en" or "hi"' },
      { status: 400 }
    );
  }
  const sampleLanguage: FishCloneSampleLanguage = sampleLanguageRaw;
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    return Response.json(
      { error: 'Transcript must be 2000 characters or fewer' },
      { status: 400 }
    );
  }

  const apiKey = process.env['FISH_AUDIO_API_KEY'];
  if (!apiKey) {
    return Response.json({ ok: false, code: 'not_configured' });
  }

  const refusal = createLimiter.check(user.id);
  if (refusal) {
    logger.warn(
      { userId: user.id, refusal },
      'Fish clone create refused by per-user limiter'
    );
    return Response.json({ ok: false, code: refusal }, { status: 429 });
  }
  createLimiter.record(user.id);

  const db = createServiceClient();
  try {
    const count = await countClonedVoices(db, user.id);
    if (count >= FISH_CLONE_MAX_PER_USER) {
      return Response.json({ ok: false, code: 'clone_limit_reached' });
    }
  } catch (err) {
    if (err instanceof FishCloneStorageError) {
      return Response.json({ ok: false, code: storageCode(err) });
    }
    throw err;
  }

  let model: { id: string; state: 'created' | 'trained' | 'failed' };
  try {
    model = await createFishVoiceClone({
      apiKey,
      title,
      audio: await audio.arrayBuffer(),
      filename: audio.name || 'voice-sample.wav',
      contentType: audio.type || 'audio/wav',
      transcript: transcript || undefined,
    });
  } catch (err) {
    if (err instanceof FishError) {
      logger.warn(
        { userId: user.id, code: fishCode(err) },
        'Fish clone create degraded'
      );
      return Response.json({ ok: false, code: fishCode(err) });
    }
    throw err;
  }

  try {
    const row = await insertClonedVoice(db, {
      user_id: user.id,
      fish_voice_id: model.id,
      title,
      state: model.state,
      sample_language: sampleLanguage,
    });
    return Response.json({ ok: true, ...cloneResponse(row) });
  } catch (err) {
    // The Fish model exists but the row did not save — delete the
    // model again so no orphaned clone is left in the Fish account.
    try {
      await deleteFishVoiceModel({ apiKey, id: model.id });
    } catch {
      logger.error(
        { userId: user.id, fishVoiceId: model.id },
        'Fish clone orphan cleanup failed after DB insert failure'
      );
    }
    if (err instanceof FishCloneStorageError) {
      return Response.json({ ok: false, code: storageCode(err) });
    }
    logger.error({ err }, 'Fish clone save failed unexpectedly');
    return Response.json({ ok: false, code: 'clone_storage_unavailable' });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const id = new URL(request.url).searchParams.get('id')?.trim() ?? '';
  if (!id) {
    return Response.json(
      { error: 'A voice clone id is required' },
      { status: 400 }
    );
  }

  const apiKey = process.env['FISH_AUDIO_API_KEY'];
  if (!apiKey) {
    return Response.json({ ok: false, code: 'not_configured' });
  }

  const db = createServiceClient();
  try {
    const row = await getClonedVoice(db, user.id, id);
    if (!row) {
      return Response.json({ error: 'Voice clone not found' }, { status: 404 });
    }
    try {
      await deleteFishVoiceModel({ apiKey, id: row.fish_voice_id });
    } catch (err) {
      if (err instanceof FishError) {
        logger.warn(
          { userId: user.id, code: fishCode(err) },
          'Fish clone delete degraded'
        );
        return Response.json({ ok: false, code: fishCode(err) });
      }
      throw err;
    }
    await deleteClonedVoice(db, user.id, row.fish_voice_id);
    return Response.json({ ok: true, deleted: true });
  } catch (err) {
    if (err instanceof FishCloneStorageError) {
      return Response.json({ ok: false, code: storageCode(err) });
    }
    logger.error({ err }, 'Fish clone delete failed unexpectedly');
    return Response.json({ ok: false, code: 'clone_storage_unavailable' });
  }
}
