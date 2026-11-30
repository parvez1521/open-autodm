/**
 * GET /api/publish — the caller's cross-post drafts with their
 * per-platform targets (newest first).
 * POST /api/publish — create a draft + one Facebook target and enqueue
 * its publish job. P0 creates Facebook targets only.
 *
 * The video itself is uploaded by the BROWSER directly to the
 * 'cross-post-videos' Supabase bucket before this call; the client
 * passes the storage path it uploaded to. The path must start with
 * the caller's own user id (the bucket policy enforces the same
 * owner-folder rule at upload time) and the file size is re-checked
 * server-side against the 50 MB free-plan cap.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import { getFacebookPageForRequest } from '@/lib/facebook/routeHelpers';
import { readWorkspaceFlags } from '@/lib/tenancy/workspaceFlags';
import { resolveRouteWorkspaceContext } from '@/lib/tenancy/routeContext';
import { listMembershipsForUser } from '@/lib/tenancy/context';
import { enqueueCrossPostTarget } from '@/lib/publish/queue';
import {
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_VIDEO_BYTES,
  buildFacebookDescription,
  crossPostPublicUrl,
  normalizeHashtags,
  validateFacebookFields,
} from '@/lib/publish/fields';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CrossPostDraftRow, CrossPostTargetRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish');

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'avi'];

/** Resolves the workspace to scope by (workspace mode only). Legacy
 * mode scopes by user_id and never calls this. Mirrors the selector
 * logic in lib/facebook/routeHelpers. */
async function resolveWorkspaceIdForRequest(
  db: SupabaseClient,
  userId: string,
  request: Request
): Promise<{ ok: true; workspaceId: string } | { ok: false; response: Response }> {
  const header = request.headers.get('x-workspace-id');
  let selector = header && header.trim().length > 0
    ? header
    : new URL(request.url).searchParams.get('workspace');
  if (!selector) {
    const memberships = await listMembershipsForUser(db, userId);
    if (memberships.length === 1) selector = memberships[0]!.workspaceId;
  }
  const resolved = await resolveRouteWorkspaceContext(db, userId, selector);
  if (!resolved.ok) {
    return {
      ok: false,
      response: Response.json({ error: resolved.message, code: resolved.code }, { status: resolved.status }),
    };
  }
  return { ok: true, workspaceId: resolved.ctx.workspaceId };
}

export interface PublishDraftWithTargets {
  draft: CrossPostDraftRow;
  targets: CrossPostTargetRow[];
}

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  let query = db
    .from('cross_post_drafts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  if (readWorkspaceFlags(process.env).workspaceRuntimeEnabled) {
    const resolved = await resolveWorkspaceIdForRequest(db, user.id, request);
    if (!resolved.ok) return resolved.response;
    query = query.eq('workspace_id', resolved.workspaceId);
  } else {
    query = query.eq('user_id', user.id);
  }

  const { data: drafts, error } = await query;
  if (error || !drafts) {
    logger.error({ err: error, userId: user.id }, 'Failed to list cross-post drafts');
    return Response.json({ error: 'Failed to load posts' }, { status: 500 });
  }

  const draftRows = drafts as CrossPostDraftRow[];
  const draftIds = draftRows.map((d) => d.id);
  let targets: CrossPostTargetRow[] = [];
  if (draftIds.length > 0) {
    const { data: targetRows, error: targetError } = await db
      .from('cross_post_targets')
      .select('*')
      .in('draft_id', draftIds)
      .order('created_at', { ascending: true });
    if (targetError) {
      logger.error({ err: targetError, userId: user.id }, 'Failed to list cross-post targets');
      return Response.json({ error: 'Failed to load posts' }, { status: 500 });
    }
    targets = (targetRows ?? []) as CrossPostTargetRow[];
  }

  const byDraft = new Map<string, CrossPostTargetRow[]>();
  for (const t of targets) {
    const list = byDraft.get(t.draft_id) ?? [];
    list.push(t);
    byDraft.set(t.draft_id, list);
  }
  const result: PublishDraftWithTargets[] = draftRows.map((draft) => ({
    draft,
    targets: byDraft.get(draft.id) ?? [],
  }));
  return Response.json({ drafts: result });
}

interface CreatePublishBody {
  title?: unknown;
  description?: unknown;
  hashtags?: unknown;
  facebookPageId?: unknown;
  storagePath?: unknown;
  fileSizeBytes?: unknown;
  durationSec?: unknown;
  width?: unknown;
  height?: unknown;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  let body: CreatePublishBody;
  try {
    body = (await request.json()) as CreatePublishBody;
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const title = asNonEmptyString(body.title);
  const description = typeof body.description === 'string' ? body.description : '';
  const hashtags = normalizeHashtags(
    Array.isArray(body.hashtags) ? body.hashtags.join(' ') : typeof body.hashtags === 'string' ? body.hashtags : ''
  );
  const facebookPageId = asNonEmptyString(body.facebookPageId);
  const storagePath = asNonEmptyString(body.storagePath);
  const fileSizeBytes = asNumber(body.fileSizeBytes);
  const durationSec = asNumber(body.durationSec);
  const width = asNumber(body.width);
  const height = asNumber(body.height);

  // ── Field validation ──────────────────────────────────────────────────
  if (!title) return Response.json({ error: 'Title is required.' }, { status: 400 });
  if (!facebookPageId) return Response.json({ error: 'Facebook Page is required.' }, { status: 400 });
  if (!storagePath) return Response.json({ error: 'Video storage path is required.' }, { status: 400 });
  if (description.length > MAX_FACEBOOK_DESCRIPTION_CHARS) {
    return Response.json({ error: 'Description is too long.' }, { status: 400 });
  }
  const fieldErrors = validateFacebookFields({ title, description, hashtags });
  if (fieldErrors.title) return Response.json({ error: fieldErrors.title }, { status: 400 });
  if (fieldErrors.description) return Response.json({ error: fieldErrors.description }, { status: 400 });

  // The storage path must live in the caller's own folder and point at
  // a video file — a caller must not be able to publish another user's
  // upload, or a non-video object, by naming its path.
  const ext = storagePath.split('.').pop()?.toLowerCase() ?? '';
  if (!storagePath.startsWith(`${user.id}/`) || !VIDEO_EXTENSIONS.includes(ext)) {
    return Response.json({ error: 'Invalid video storage path.' }, { status: 400 });
  }
  if (fileSizeBytes === null || fileSizeBytes <= 0 || fileSizeBytes > MAX_VIDEO_BYTES) {
    return Response.json({ error: 'Video must be between 1 byte and 50 MB.' }, { status: 400 });
  }

  // ── Page ownership (legacy: user_id; workspace mode: resolved ctx) ───
  const pageLookup = await getFacebookPageForRequest(db, user, request, facebookPageId);
  if (!pageLookup.ok) return pageLookup.response;
  const page = pageLookup.page;

  // The video must still exist: the 7-day cleanup deletes it once the
  // draft is terminal, so a draft is never reused — every publish
  // creates a fresh draft from a fresh upload.
  let videoUrl: string;
  try {
    videoUrl = crossPostPublicUrl(storagePath);
  } catch {
    return Response.json({ error: 'Video storage is not configured.' }, { status: 500 });
  }

  const workspaceId = pageLookup.workspaceId ?? page.workspace_id ?? null;

  // ── Insert draft + target, then enqueue ──────────────────────────────
  const { data: draft, error: draftError } = await db
    .from('cross_post_drafts')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      title,
      storage_path: storagePath,
      video_url: videoUrl,
      file_size_bytes: fileSizeBytes,
      duration_sec: durationSec,
      width,
      height,
      status: 'publishing',
    })
    .select('*')
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draft) {
    logger.error({ err: draftError, userId: user.id }, 'Failed to create cross-post draft');
    return Response.json({ error: 'Failed to create post' }, { status: 500 });
  }

  const { data: target, error: targetError } = await db
    .from('cross_post_targets')
    .insert({
      draft_id: draft.id,
      platform: 'facebook',
      social_account_id: page.id,
      status: 'pending',
      fields: { title, description, hashtags },
    })
    .select('*')
    .maybeSingle<CrossPostTargetRow>();
  if (targetError || !target) {
    logger.error({ err: targetError, userId: user.id, draftId: draft.id }, 'Failed to create cross-post target');
    await db.from('cross_post_drafts').delete().eq('id', draft.id);
    return Response.json({ error: 'Failed to create post' }, { status: 500 });
  }

  const jobId = await enqueueCrossPostTarget(db, target, workspaceId);
  if (!jobId) {
    // No job, no publish — roll the draft back rather than leaving a
    // 'publishing' draft with a pending target that can never run.
    logger.error({ userId: user.id, draftId: draft.id }, 'Failed to enqueue cross-post job - rolling back draft');
    await db.from('cross_post_drafts').delete().eq('id', draft.id);
    return Response.json({ error: 'Failed to queue the publish job. Try again.' }, { status: 500 });
  }

  logger.info({ userId: user.id, draftId: draft.id, jobId }, 'Cross-post draft created and queued');
  return Response.json(
    {
      draft,
      target,
      jobId,
      // Echo the exact description Facebook will receive (hashtags appended).
      facebookDescription: buildFacebookDescription(description, hashtags),
    },
    { status: 201 }
  );
}
