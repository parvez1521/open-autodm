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
  CROSS_POST_BUCKET,
  CROSS_POST_IMAGE_BUCKET,
  DEFAULT_YOUTUBE_CATEGORY_ID,
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  YOUTUBE_DAILY_UPLOADS_PER_USER,
  buildFacebookDescription,
  crossPostImagePublicUrl,
  crossPostPublicUrl,
  normalizeHashtags,
  validateBlueskyFields,
  validateDiscordFields,
  validateFacebookFields,
  validateInstagramFields,
  validateLinkedInFields,
  validateMastodonFields,
  validatePinterestFields,
  validateRedditFields,
  validateTelegramFields,
  validateThreadsFields,
  validateTikTokFields,
  validateWordPressFields,
  validateYouTubeFields,
} from '@/lib/publish/fields';
import { isPublishablePlatform, platformAcceptsMedia, platformDef } from '@/lib/publish/platforms';
import { statCrossPostMedia } from '@/lib/publish/mediaStat';
import { countYouTubeUploadsToday } from '@/lib/youtube/publish';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CrossPostDraftRow, CrossPostPlatform, CrossPostTargetRow, InstagramAccountRow, SocialAccountRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish');

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'avi'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
/** Scheduled posts may be at most 30 days ahead. */
const MAX_SCHEDULE_AHEAD_MS = 30 * 24 * 60 * 60 * 1000;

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

  // Cross-posting module: ?status= filters by draft status, ?limit= /
  // ?offset= paginate (default 20, max 100). The Activity and Posts
  // tabs page through history this way.
  const url = new URL(request.url);
  const statusFilter = url.searchParams.get('status');
  const limitRaw = Number(url.searchParams.get('limit') ?? '20');
  const offsetRaw = Number(url.searchParams.get('offset') ?? '0');
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 20;
  const offset = Number.isFinite(offsetRaw) ? Math.max(Math.floor(offsetRaw), 0) : 0;

  let query = db
    .from('cross_post_drafts')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (statusFilter) {
    query = query.eq('status', statusFilter);
  }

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
  /** Multi-target shape (P1+): one entry per selected platform. When
   * present and non-empty, the legacy facebookPageId path is skipped. */
  targets?: unknown;
  /** Cross-posting module: 'video' | 'image' | 'text' (default 'video'). */
  postKind?: unknown;
  /** Cross-posting module: shared caption for the composer. Per-platform
   * fields override it. */
  globalCaption?: unknown;
  /** Cross-posting module: ISO timestamp to publish at (future, ≤ 30
   * days). When set, the draft is 'scheduled' and jobs wait in the
   * queue until that time. */
  scheduledAt?: unknown;
  /** Draft autosave (P1-9): when true, only a status 'draft' row is
   * created — no targets, no jobs. The composer PATCHes it as the
   * user types and publishes from it later. */
  saveDraft?: unknown;
}

/** One platform entry of the multi-target body. */
interface PublishTargetInput {
  platform: string;
  accountId: string;
  fields: Record<string, unknown>;
}

function parseTargetInputs(value: unknown): PublishTargetInput[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const out: PublishTargetInput[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) return null;
    const platform = (entry as Record<string, unknown>)['platform'];
    const accountId = (entry as Record<string, unknown>)['accountId'];
    const fields = (entry as Record<string, unknown>)['fields'];
    if (typeof platform !== 'string' || typeof accountId !== 'string' || accountId.trim() === '') return null;
    if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) return null;
    out.push({ platform, accountId: accountId.trim(), fields: fields as Record<string, unknown> });
  }
  return out;
}

type InstagramAccountLookup =
  | { ok: true; account: InstagramAccountRow; workspaceId: string | null }
  | { ok: false; response: Response };

/**
 * Loads one Instagram account for the caller, scoped to their
 * ownership (legacy) or their resolved workspace (workspace mode) —
 * the same scoping the Facebook Page helper applies. A caller
 * supplied id is never trusted on its own.
 */
async function getInstagramAccountForRequest(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  accountId: string
): Promise<InstagramAccountLookup> {
  const notFound = () => Response.json({ error: 'Instagram account not found' }, { status: 404 });
  if (!readWorkspaceFlags(process.env).workspaceRuntimeEnabled) {
    const { data: account, error } = await db
      .from('instagram_accounts')
      .select('*')
      .eq('id', accountId)
      .eq('user_id', user.id)
      .maybeSingle<InstagramAccountRow>();
    if (error || !account) return { ok: false, response: notFound() };
    if (!account.is_active) return { ok: false, response: notFound() };
    const workspaceId =
      (account as InstagramAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
    return { ok: true, account, workspaceId };
  }

  const header = request.headers.get('x-workspace-id');
  let selector =
    header && header.trim().length > 0
      ? header
      : new URL(request.url).searchParams.get('workspace');
  if (!selector) {
    const memberships = await listMembershipsForUser(db, user.id);
    if (memberships.length === 1) selector = memberships[0]!.workspaceId;
  }
  const resolved = await resolveRouteWorkspaceContext(db, user.id, selector);
  if (!resolved.ok) {
    return {
      ok: false,
      response: Response.json({ error: resolved.message, code: resolved.code }, { status: resolved.status }),
    };
  }
  const { data: account, error } = await db
    .from('instagram_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('workspace_id', resolved.ctx.workspaceId)
    .maybeSingle<InstagramAccountRow>();
  if (error || !account) return { ok: false, response: notFound() };
  if (!account.is_active) return { ok: false, response: notFound() };
  return { ok: true, account, workspaceId: resolved.ctx.workspaceId };
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

type SocialAccountLookup =
  | { ok: true; account: SocialAccountRow; workspaceId: string | null }
  | { ok: false; response: Response };

/**
 * Loads one social_accounts row (YouTube / LinkedIn in P2/P3, the new
 * platforms in the cross-posting module) for the caller — same scoping
 * as the Instagram helper (legacy user_id, or the resolved workspace
 * in workspace mode). A caller supplied id is never trusted on its
 * own. social_accounts rows created by the OAuth callbacks carry
 * workspace_id NULL (user scoped); they match only in legacy mode,
 * or when the resolved workspace is the caller's default one — the
 * processor still enforces user ownership before any upload.
 */
async function getSocialAccountForRequest(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  accountId: string,
  platform: CrossPostPlatform
): Promise<SocialAccountLookup> {
  const label = platformDef(platform)?.name ?? platform;
  const notFound = () => Response.json({ error: `${label} not found` }, { status: 404 });
  if (!readWorkspaceFlags(process.env).workspaceRuntimeEnabled) {
    const { data: account, error } = await db
      .from('social_accounts')
      .select('*')
      .eq('id', accountId)
      .eq('user_id', user.id)
      .eq('platform', platform)
      .maybeSingle<SocialAccountRow>();
    if (error || !account) return { ok: false, response: notFound() };
    if (!account.is_active) return { ok: false, response: notFound() };
    const workspaceId =
      (account as SocialAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
    return { ok: true, account, workspaceId };
  }

  const header = request.headers.get('x-workspace-id');
  let selector =
    header && header.trim().length > 0
      ? header
      : new URL(request.url).searchParams.get('workspace');
  if (!selector) {
    const memberships = await listMembershipsForUser(db, user.id);
    if (memberships.length === 1) selector = memberships[0]!.workspaceId;
  }
  const resolved = await resolveRouteWorkspaceContext(db, user.id, selector);
  if (!resolved.ok) {
    return {
      ok: false,
      response: Response.json({ error: resolved.message, code: resolved.code }, { status: resolved.status }),
    };
  }
  const { data: account, error } = await db
    .from('social_accounts')
    .select('*')
    .eq('id', accountId)
    .eq('platform', platform)
    .eq('workspace_id', resolved.ctx.workspaceId)
    .maybeSingle<SocialAccountRow>();
  if (error || !account) return { ok: false, response: notFound() };
  if (!account.is_active) return { ok: false, response: notFound() };
  return { ok: true, account, workspaceId: resolved.ctx.workspaceId };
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
  const storagePath = asNonEmptyString(body.storagePath);
  // NOTE (P1-7): body.fileSizeBytes is intentionally ignored — the
  // server stats the object in Storage instead. It stays in the
  // request shape so old clients keep working.
  const durationSec = asNumber(body.durationSec);
  const width = asNumber(body.width);
  const height = asNumber(body.height);
  const targetInputs = parseTargetInputs(body.targets);
  // Cross-posting module: post kind + shared caption + scheduling.
  const postKind = body.postKind === 'image' ? 'image' : body.postKind === 'text' ? 'text' : 'video';
  const globalCaption = typeof body.globalCaption === 'string' ? body.globalCaption : '';
  let scheduledAt: Date | null = null;
  if (typeof body.scheduledAt === 'string' && body.scheduledAt.trim() !== '') {
    const parsed = new Date(body.scheduledAt.trim());
    if (Number.isNaN(parsed.getTime())) {
      return Response.json({ error: 'Scheduled time is not a valid date.' }, { status: 400 });
    }
    if (parsed.getTime() <= Date.now()) {
      return Response.json({ error: 'Scheduled time must be in the future.' }, { status: 400 });
    }
    if (parsed.getTime() - Date.now() > MAX_SCHEDULE_AHEAD_MS) {
      return Response.json({ error: 'Scheduled time must be within 30 days.' }, { status: 400 });
    }
    scheduledAt = parsed;
  }
  // P1-9: draft autosave — a bare 'draft' row, no targets, no jobs.
  // Media, when given, is validated exactly like a real post (own
  // folder, extension, server-side stat); without media the draft
  // just holds title/caption until the file is picked.
  if (body.saveDraft === true) {
    return createDraftOnlyPost(db, user, request, {
      title: title ?? '',
      postKind,
      globalCaption,
      storagePath,
    });
  }

  if (postKind !== 'video' && !targetInputs) {
    return Response.json({ error: 'Image and text posts need at least one platform target.' }, { status: 400 });
  }

  // ── Shared validation (both paths) ──────────────────────────────────
  if (!title) return Response.json({ error: 'Title is required.' }, { status: 400 });

  // Media validation depends on the post kind (cross-posting module).
  // Video: the P0 rules (own folder, video extension, 1 byte–50 MB).
  // Image: same, but the cross-post-images bucket and image extensions.
  // Text: no file at all — storage_path is NULL and file_size_bytes 0.
  let mediaPath: string | null = null;
  let mediaUrl: string | null = null;
  let mediaSizeBytes = 0;
  if (postKind === 'text') {
    mediaPath = null;
    mediaUrl = null;
    mediaSizeBytes = 0;
  } else {
    if (!storagePath) {
      return Response.json(
        { error: postKind === 'image' ? 'Image storage path is required.' : 'Video storage path is required.' },
        { status: 400 }
      );
    }
    // The storage path must live in the caller's own folder and point
    // at a media file — a caller must not be able to publish another
    // user's upload, or a non-media object, by naming its path.
    const ext = storagePath.split('.').pop()?.toLowerCase() ?? '';
    const allowedExts = postKind === 'image' ? IMAGE_EXTENSIONS : VIDEO_EXTENSIONS;
    if (!storagePath.startsWith(`${user.id}/`) || !allowedExts.includes(ext)) {
      return Response.json(
        { error: postKind === 'image' ? 'Invalid image storage path.' : 'Invalid video storage path.' },
        { status: 400 }
      );
    }
    // P1-7: never trust the client-asserted fileSizeBytes — stat the
    // object in Storage and use the real size + MIME type. An unknown
    // path (no such object in the caller's folder) is rejected.
    const bucket = postKind === 'image' ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
    const stat = await statCrossPostMedia(db, bucket, storagePath);
    if (!stat) {
      return Response.json(
        { error: 'Media file not found. Upload it again before publishing.' },
        { status: 400 }
      );
    }
    const cap = postKind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if (stat.sizeBytes <= 0 || stat.sizeBytes > cap) {
      return Response.json(
        { error: postKind === 'image' ? 'Image must be between 1 byte and 50 MB.' : 'Video must be between 1 byte and 50 MB.' },
        { status: 400 }
      );
    }
    const expectedMimePrefix = postKind === 'image' ? 'image/' : 'video/';
    if (stat.mimeType && !stat.mimeType.startsWith(expectedMimePrefix)) {
      return Response.json(
        { error: `This file is not a ${postKind} (${stat.mimeType}).` },
        { status: 400 }
      );
    }
    mediaPath = storagePath;
    mediaSizeBytes = stat.sizeBytes;
    try {
      // video_url holds the draft's public media URL (video or image —
      // the column name is historical). The processor reads it first.
      mediaUrl = postKind === 'image' ? crossPostImagePublicUrl(storagePath) : crossPostPublicUrl(storagePath);
    } catch {
      return Response.json({ error: 'Media storage is not configured.' }, { status: 500 });
    }
  }

  if (targetInputs) {
    return createMultiTargetPost(db, user, request, {
      title,
      storagePath: mediaPath,
      videoUrl: mediaUrl,
      fileSizeBytes: mediaSizeBytes,
      durationSec,
      width,
      height,
      targetInputs,
      postKind,
      globalCaption,
      scheduledAt,
    });
  }

  return createLegacyFacebookPost(db, user, request, {
    title,
    body,
    storagePath: mediaPath ?? '',
    videoUrl: mediaUrl ?? '',
    fileSizeBytes: mediaSizeBytes,
    durationSec,
    width,
    height,
    // P0-2: the legacy path used to drop the schedule and publish
    // immediately — pass it through exactly as the multi-target path does.
    scheduledAt,
    postKind,
    globalCaption,
  });
}

/**
 * Draft-only path (P1-9 autosave): one 'draft' row, no targets, no
 * jobs. The composer PATCHes it as the user types (title/caption)
 * and publishes from it later; publishing creates its own draft and
 * the composer deletes this one.
 */
async function createDraftOnlyPost(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  input: {
    title: string;
    postKind: 'video' | 'image' | 'text';
    globalCaption: string;
    storagePath: string | null;
  }
): Promise<Response> {
  if (!input.title) return Response.json({ error: 'Title is required.' }, { status: 400 });

  let mediaPath: string | null = null;
  let mediaUrl: string | null = null;
  let mediaSizeBytes = 0;
  if (input.storagePath) {
    const ext = input.storagePath.split('.').pop()?.toLowerCase() ?? '';
    const allowedExts = input.postKind === 'image' ? IMAGE_EXTENSIONS : VIDEO_EXTENSIONS;
    if (!input.storagePath.startsWith(`${user.id}/`) || !allowedExts.includes(ext)) {
      return Response.json({ error: 'Invalid media storage path.' }, { status: 400 });
    }
    const bucket = input.postKind === 'image' ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
    const stat = await statCrossPostMedia(db, bucket, input.storagePath);
    if (!stat) {
      return Response.json(
        { error: 'Media file not found. Upload it again before saving the draft.' },
        { status: 400 }
      );
    }
    mediaPath = input.storagePath;
    mediaSizeBytes = stat.sizeBytes;
    try {
      mediaUrl = input.postKind === 'image' ? crossPostImagePublicUrl(input.storagePath) : crossPostPublicUrl(input.storagePath);
    } catch {
      return Response.json({ error: 'Media storage is not configured.' }, { status: 500 });
    }
  }

  let workspaceId: string | null = null;
  if (readWorkspaceFlags(process.env).workspaceRuntimeEnabled) {
    const resolved = await resolveWorkspaceIdForRequest(db, user.id, request);
    if (!resolved.ok) return resolved.response;
    workspaceId = resolved.workspaceId;
  }

  const { data: draft, error: draftError } = await db
    .from('cross_post_drafts')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      title: input.title,
      storage_path: mediaPath,
      video_url: mediaUrl,
      file_size_bytes: mediaSizeBytes,
      duration_sec: null,
      width: null,
      height: null,
      post_kind: input.postKind,
      global_caption: input.globalCaption || null,
      scheduled_at: null,
      status: 'draft',
    })
    .select('*')
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draft) {
    logger.error({ err: draftError, userId: user.id }, 'Failed to save cross-post draft');
    return Response.json({ error: 'Failed to save draft' }, { status: 500 });
  }
  return Response.json({ draft }, { status: 201 });
}

/**
 * Multi-target path (P1+): one draft, one target row per selected
 * platform, one job each. Every account is re-resolved through its
 * ownership lookup before anything is written; a bad entry fails
 * the whole request before any row is created.
 */
async function createMultiTargetPost(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  input: {
    title: string;
    storagePath: string | null;
    videoUrl: string | null;
    fileSizeBytes: number;
    durationSec: number | null;
    width: number | null;
    height: number | null;
    targetInputs: PublishTargetInput[];
    postKind: 'video' | 'image' | 'text';
    globalCaption: string;
    scheduledAt: Date | null;
  }
): Promise<Response> {
  // Resolve + validate every target before writing anything.
  type ResolvedTarget = {
    platform: CrossPostPlatform;
    socialAccountId: string;
    fields: Record<string, unknown>;
    workspaceId: string | null;
  };
  const resolved: ResolvedTarget[] = [];
  const seenPlatforms = new Set<string>();
  for (const entry of input.targetInputs) {
    if (seenPlatforms.has(entry.platform)) {
      return Response.json({ error: `Duplicate platform: ${entry.platform}.` }, { status: 400 });
    }
    seenPlatforms.add(entry.platform);

    // Cross-posting module: unavailable platforms fail with the
    // registry's honest reason (X is paid-only, Google Business
    // Profile has no publisher yet), and a platform that cannot take
    // this post kind fails plainly (e.g. Bluesky video, Pinterest text).
    if (!isPublishablePlatform(entry.platform)) {
      const def = platformDef(entry.platform);
      return Response.json(
        { error: def?.reason ?? `Platform '${entry.platform}' is not available yet.` },
        { status: 400 }
      );
    }
    if (!platformAcceptsMedia(entry.platform, input.postKind)) {
      const def = platformDef(entry.platform);
      return Response.json(
        { error: `${def?.name ?? entry.platform} does not support ${input.postKind} posts.` },
        { status: 400 }
      );
    }

    if (entry.platform === 'facebook') {
      const fbTitle = asNonEmptyString(entry.fields['title']);
      const fbDescription = typeof entry.fields['description'] === 'string' ? entry.fields['description'] : '';
      const fbHashtags = normalizeHashtags(
        Array.isArray(entry.fields['hashtags'])
          ? (entry.fields['hashtags'] as unknown[]).join(' ')
          : typeof entry.fields['hashtags'] === 'string'
            ? entry.fields['hashtags']
            : ''
      );
      if (!fbTitle) return Response.json({ error: 'Facebook title is required.' }, { status: 400 });
      if (fbDescription.length > MAX_FACEBOOK_DESCRIPTION_CHARS) {
        return Response.json({ error: 'Facebook description is too long.' }, { status: 400 });
      }
      const fieldErrors = validateFacebookFields({ title: fbTitle, description: fbDescription, hashtags: fbHashtags });
      if (fieldErrors.title) return Response.json({ error: fieldErrors.title }, { status: 400 });
      if (fieldErrors.description) return Response.json({ error: fieldErrors.description }, { status: 400 });
      const pageLookup = await getFacebookPageForRequest(db, user, request, entry.accountId);
      if (!pageLookup.ok) return pageLookup.response;
      resolved.push({
        platform: 'facebook',
        socialAccountId: pageLookup.page.id,
        fields: { title: fbTitle, description: fbDescription, hashtags: fbHashtags },
        workspaceId: pageLookup.workspaceId ?? pageLookup.page.workspace_id ?? null,
      });
      continue;
    }

    if (entry.platform === 'instagram') {
      const caption = typeof entry.fields['caption'] === 'string' ? entry.fields['caption'] : '';
      const igHashtags = normalizeHashtags(
        Array.isArray(entry.fields['hashtags'])
          ? (entry.fields['hashtags'] as unknown[]).join(' ')
          : typeof entry.fields['hashtags'] === 'string'
            ? entry.fields['hashtags']
            : ''
      );
      const fieldErrors = validateInstagramFields({ caption, hashtags: igHashtags });
      if (fieldErrors.caption) return Response.json({ error: fieldErrors.caption }, { status: 400 });
      if (fieldErrors.hashtags) return Response.json({ error: fieldErrors.hashtags }, { status: 400 });
      const accountLookup = await getInstagramAccountForRequest(db, user, request, entry.accountId);
      if (!accountLookup.ok) return accountLookup.response;
      resolved.push({
        platform: 'instagram',
        socialAccountId: accountLookup.account.id,
        fields: { caption, hashtags: igHashtags },
        workspaceId: accountLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'youtube') {
      const ytTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const ytDescription = typeof entry.fields['description'] === 'string' ? entry.fields['description'] : '';
      const ytTags = normalizeHashtags(
        Array.isArray(entry.fields['tags'])
          ? (entry.fields['tags'] as unknown[]).join(' ')
          : typeof entry.fields['tags'] === 'string'
            ? entry.fields['tags']
            : ''
      );
      const ytCategoryId =
        typeof entry.fields['categoryId'] === 'string' && entry.fields['categoryId'].trim()
          ? entry.fields['categoryId'].trim()
          : DEFAULT_YOUTUBE_CATEGORY_ID;
      const ytPrivacy =
        typeof entry.fields['privacy'] === 'string' ? entry.fields['privacy'] : 'public';
      const ytFieldErrors = validateYouTubeFields({
        title: ytTitle,
        description: ytDescription,
        tags: ytTags,
        categoryId: ytCategoryId,
        privacy: ytPrivacy,
      });
      if (ytFieldErrors.title) return Response.json({ error: ytFieldErrors.title }, { status: 400 });
      if (ytFieldErrors.description) return Response.json({ error: ytFieldErrors.description }, { status: 400 });
      if (ytFieldErrors.tags) return Response.json({ error: ytFieldErrors.tags }, { status: 400 });
      if (ytFieldErrors.categoryId) return Response.json({ error: ytFieldErrors.categoryId }, { status: 400 });
      if (ytFieldErrors.privacy) return Response.json({ error: ytFieldErrors.privacy }, { status: 400 });
      // Daily cap (shared 100/day app bucket): refuse before writing
      // anything; the processor re-checks before the upload starts.
      const ytUsedToday = await countYouTubeUploadsToday(db, user.id);
      if (ytUsedToday >= YOUTUBE_DAILY_UPLOADS_PER_USER) {
        return Response.json(
          { error: `YouTube daily limit reached (${YOUTUBE_DAILY_UPLOADS_PER_USER} uploads/day per user). Try again tomorrow.` },
          { status: 429 }
        );
      }
      const ytLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'youtube');
      if (!ytLookup.ok) return ytLookup.response;
      resolved.push({
        platform: 'youtube',
        socialAccountId: ytLookup.account.id,
        fields: {
          title: ytTitle,
          description: ytDescription,
          tags: ytTags,
          categoryId: ytCategoryId,
          privacy: ytPrivacy as 'public' | 'unlisted' | 'private',
        },
        workspaceId: ytLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'linkedin') {
      const liTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const liCommentary = typeof entry.fields['commentary'] === 'string' ? entry.fields['commentary'] : '';
      const liHashtags = normalizeHashtags(
        Array.isArray(entry.fields['hashtags'])
          ? (entry.fields['hashtags'] as unknown[]).join(' ')
          : typeof entry.fields['hashtags'] === 'string'
            ? entry.fields['hashtags']
            : ''
      );
      const liVisibility =
        typeof entry.fields['visibility'] === 'string' ? entry.fields['visibility'] : 'PUBLIC';
      const liFieldErrors = validateLinkedInFields({
        title: liTitle,
        commentary: liCommentary,
        hashtags: liHashtags,
        visibility: liVisibility,
      });
      if (liFieldErrors.title) return Response.json({ error: liFieldErrors.title }, { status: 400 });
      if (liFieldErrors.commentary) return Response.json({ error: liFieldErrors.commentary }, { status: 400 });
      if (liFieldErrors.hashtags) return Response.json({ error: liFieldErrors.hashtags }, { status: 400 });
      if (liFieldErrors.visibility) return Response.json({ error: liFieldErrors.visibility }, { status: 400 });
      const liLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'linkedin');
      if (!liLookup.ok) return liLookup.response;
      resolved.push({
        platform: 'linkedin',
        socialAccountId: liLookup.account.id,
        fields: {
          title: liTitle,
          commentary: liCommentary,
          hashtags: liHashtags,
          visibility: liVisibility as 'PUBLIC' | 'CONNECTIONS',
        },
        workspaceId: liLookup.workspaceId,
      });
      continue;
    }

    // ── Cross-posting module: new platforms ──────────────────────────
    if (entry.platform === 'telegram') {
      const tgText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const tgChatId = typeof entry.fields['chatId'] === 'string' ? entry.fields['chatId'] : undefined;
      const tgErrors = validateTelegramFields({ text: tgText, hasMedia: input.postKind !== 'text' });
      if (tgErrors.text) return Response.json({ error: tgErrors.text }, { status: 400 });
      const tgLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'telegram');
      if (!tgLookup.ok) return tgLookup.response;
      resolved.push({
        platform: 'telegram',
        socialAccountId: tgLookup.account.id,
        fields: tgChatId ? { text: tgText, chatId: tgChatId } : { text: tgText },
        workspaceId: tgLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'bluesky') {
      const bsText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const bsErrors = validateBlueskyFields({ text: bsText });
      if (bsErrors.text) return Response.json({ error: bsErrors.text }, { status: 400 });
      const bsLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'bluesky');
      if (!bsLookup.ok) return bsLookup.response;
      resolved.push({
        platform: 'bluesky',
        socialAccountId: bsLookup.account.id,
        fields: { text: bsText },
        workspaceId: bsLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'mastodon') {
      const mdText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const mdVisibility = typeof entry.fields['visibility'] === 'string' ? entry.fields['visibility'] : 'public';
      const mdSpoiler = typeof entry.fields['spoilerText'] === 'string' ? entry.fields['spoilerText'] : '';
      const mdErrors = validateMastodonFields({ text: mdText, visibility: mdVisibility, spoilerText: mdSpoiler });
      if (mdErrors.text) return Response.json({ error: mdErrors.text }, { status: 400 });
      if (mdErrors.visibility) return Response.json({ error: mdErrors.visibility }, { status: 400 });
      if (mdErrors.spoilerText) return Response.json({ error: mdErrors.spoilerText }, { status: 400 });
      const mdLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'mastodon');
      if (!mdLookup.ok) return mdLookup.response;
      resolved.push({
        platform: 'mastodon',
        socialAccountId: mdLookup.account.id,
        fields: {
          text: mdText,
          visibility: mdVisibility as 'public' | 'unlisted' | 'private' | 'direct',
          spoilerText: mdSpoiler,
        },
        workspaceId: mdLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'discord') {
      const dcText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const dcErrors = validateDiscordFields({ text: dcText });
      if (dcErrors.text) return Response.json({ error: dcErrors.text }, { status: 400 });
      const dcLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'discord');
      if (!dcLookup.ok) return dcLookup.response;
      resolved.push({
        platform: 'discord',
        socialAccountId: dcLookup.account.id,
        fields: { text: dcText },
        workspaceId: dcLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'wordpress') {
      const wpTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const wpContent = typeof entry.fields['content'] === 'string' ? entry.fields['content'] : input.globalCaption;
      const wpStatus = typeof entry.fields['status'] === 'string' ? entry.fields['status'] : 'publish';
      const wpCategories = Array.isArray(entry.fields['categories'])
        ? (entry.fields['categories'] as unknown[]).filter((c): c is number => typeof c === 'number')
        : [];
      const wpTags = normalizeHashtags(
        Array.isArray(entry.fields['tags'])
          ? (entry.fields['tags'] as unknown[]).join(' ')
          : typeof entry.fields['tags'] === 'string'
            ? entry.fields['tags']
            : ''
      );
      const wpErrors = validateWordPressFields({ title: wpTitle, content: wpContent, status: wpStatus });
      if (wpErrors.title) return Response.json({ error: wpErrors.title }, { status: 400 });
      if (wpErrors.content) return Response.json({ error: wpErrors.content }, { status: 400 });
      if (wpErrors.status) return Response.json({ error: wpErrors.status }, { status: 400 });
      const wpLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'wordpress');
      if (!wpLookup.ok) return wpLookup.response;
      resolved.push({
        platform: 'wordpress',
        socialAccountId: wpLookup.account.id,
        fields: {
          title: wpTitle,
          content: wpContent,
          status: wpStatus as 'publish' | 'draft',
          categories: wpCategories,
          tags: wpTags,
        },
        workspaceId: wpLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'tiktok') {
      const ttTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const ttPrivacy = typeof entry.fields['privacyLevel'] === 'string' ? entry.fields['privacyLevel'] : 'PUBLIC_TO_EVERYONE';
      const ttErrors = validateTikTokFields({ title: ttTitle, privacyLevel: ttPrivacy });
      if (ttErrors.title) return Response.json({ error: ttErrors.title }, { status: 400 });
      if (ttErrors.privacyLevel) return Response.json({ error: ttErrors.privacyLevel }, { status: 400 });
      const ttLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'tiktok');
      if (!ttLookup.ok) return ttLookup.response;
      resolved.push({
        platform: 'tiktok',
        socialAccountId: ttLookup.account.id,
        fields: {
          title: ttTitle,
          privacyLevel: ttPrivacy as 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY',
          disableDuet: entry.fields['disableDuet'] === true,
          disableStitch: entry.fields['disableStitch'] === true,
          disableComment: entry.fields['disableComment'] === true,
        },
        workspaceId: ttLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'threads') {
      const thText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const thErrors = validateThreadsFields({ text: thText });
      if (thErrors.text) return Response.json({ error: thErrors.text }, { status: 400 });
      const thLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'threads');
      if (!thLookup.ok) return thLookup.response;
      resolved.push({
        platform: 'threads',
        socialAccountId: thLookup.account.id,
        fields: { text: thText },
        workspaceId: thLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'pinterest') {
      const pinTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const pinDescription = typeof entry.fields['description'] === 'string' ? entry.fields['description'] : input.globalCaption;
      const pinBoardId = typeof entry.fields['boardId'] === 'string' ? entry.fields['boardId'] : '';
      const pinLink = typeof entry.fields['link'] === 'string' ? entry.fields['link'] : '';
      const pinAltText = typeof entry.fields['altText'] === 'string' ? entry.fields['altText'] : '';
      const pinErrors = validatePinterestFields({
        title: pinTitle,
        description: pinDescription,
        boardId: pinBoardId,
        link: pinLink,
      });
      if (pinErrors.title) return Response.json({ error: pinErrors.title }, { status: 400 });
      if (pinErrors.description) return Response.json({ error: pinErrors.description }, { status: 400 });
      if (pinErrors.boardId) return Response.json({ error: pinErrors.boardId }, { status: 400 });
      if (pinErrors.link) return Response.json({ error: pinErrors.link }, { status: 400 });
      const pinLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'pinterest');
      if (!pinLookup.ok) return pinLookup.response;
      resolved.push({
        platform: 'pinterest',
        socialAccountId: pinLookup.account.id,
        fields: {
          title: pinTitle,
          description: pinDescription,
          boardId: pinBoardId,
          link: pinLink,
          altText: pinAltText,
        },
        workspaceId: pinLookup.workspaceId,
      });
      continue;
    }

    if (entry.platform === 'reddit') {
      const rdTitle = asNonEmptyString(entry.fields['title']) ?? input.title;
      const rdSubreddit = typeof entry.fields['subreddit'] === 'string' ? entry.fields['subreddit'].replace(/^r\//i, '') : '';
      const rdKind =
        typeof entry.fields['kind'] === 'string'
          ? entry.fields['kind']
          : input.postKind === 'text'
            ? 'self'
            : input.postKind === 'image'
              ? 'image'
              : 'video';
      const rdText = typeof entry.fields['text'] === 'string' ? entry.fields['text'] : input.globalCaption;
      const rdUrl = typeof entry.fields['url'] === 'string' ? entry.fields['url'] : '';
      const rdFlairId = typeof entry.fields['flairId'] === 'string' ? entry.fields['flairId'] : '';
      const rdFlairText = typeof entry.fields['flairText'] === 'string' ? entry.fields['flairText'] : '';
      const rdErrors = validateRedditFields({
        title: rdTitle,
        subreddit: rdSubreddit,
        kind: rdKind,
        text: rdText,
        url: rdUrl,
      });
      if (rdErrors.title) return Response.json({ error: rdErrors.title }, { status: 400 });
      if (rdErrors.subreddit) return Response.json({ error: rdErrors.subreddit }, { status: 400 });
      if (rdErrors.kind) return Response.json({ error: rdErrors.kind }, { status: 400 });
      if (rdErrors.text) return Response.json({ error: rdErrors.text }, { status: 400 });
      if (rdErrors.url) return Response.json({ error: rdErrors.url }, { status: 400 });
      const rdLookup = await getSocialAccountForRequest(db, user, request, entry.accountId, 'reddit');
      if (!rdLookup.ok) return rdLookup.response;
      resolved.push({
        platform: 'reddit',
        socialAccountId: rdLookup.account.id,
        fields: {
          title: rdTitle,
          subreddit: rdSubreddit,
          kind: rdKind as 'self' | 'link' | 'image' | 'video',
          text: rdText,
          url: rdUrl,
          flairId: rdFlairId,
          flairText: rdFlairText,
          nsfw: entry.fields['nsfw'] === true,
          spoiler: entry.fields['spoiler'] === true,
        },
        workspaceId: rdLookup.workspaceId,
      });
      continue;
    }

    return Response.json({ error: `Platform '${entry.platform}' is not available yet.` }, { status: 400 });
  }

  // The draft's workspace is the first resolved account's (all targets
  // of one draft belong to the same owner; workspace mode resolves one
  // workspace per request, so they agree).
  const workspaceId = resolved[0]?.workspaceId ?? null;

  const { data: draft, error: draftError } = await db
    .from('cross_post_drafts')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      title: input.title,
      storage_path: input.storagePath,
      video_url: input.videoUrl,
      file_size_bytes: input.fileSizeBytes,
      duration_sec: input.durationSec,
      width: input.width,
      height: input.height,
      post_kind: input.postKind,
      global_caption: input.globalCaption || null,
      scheduled_at: input.scheduledAt ? input.scheduledAt.toISOString() : null,
      status: input.scheduledAt ? 'scheduled' : 'publishing',
    })
    .select('*')
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draft) {
    logger.error({ err: draftError, userId: user.id }, 'Failed to create cross-post draft');
    return Response.json({ error: 'Failed to create post' }, { status: 500 });
  }

  const createdTargets: CrossPostTargetRow[] = [];
  for (const target of resolved) {
    const { data: targetRow, error: targetError } = await db
      .from('cross_post_targets')
      .insert({
        draft_id: draft.id,
        platform: target.platform,
        social_account_id: target.socialAccountId,
        status: 'pending',
        fields: target.fields,
      })
      .select('*')
      .maybeSingle<CrossPostTargetRow>();
    if (targetError || !targetRow) {
      logger.error({ err: targetError, userId: user.id, draftId: draft.id }, 'Failed to create cross-post target');
      await db.from('cross_post_drafts').delete().eq('id', draft.id);
      return Response.json({ error: 'Failed to create post' }, { status: 500 });
    }
    createdTargets.push(targetRow);
  }

  // Enqueue every target. If one fails to queue, the draft is rolled
  // back; any job already enqueued fails closed ("target not found")
  // because its row is gone — it can never publish anything.
  // Scheduled drafts wait in the queue: run_after = scheduledAt, so the
  // drain only claims them once their time arrives.
  const jobIds: (string | null)[] = [];
  for (const targetRow of createdTargets) {
    jobIds.push(await enqueueCrossPostTarget(db, targetRow, workspaceId, input.scheduledAt));
  }
  if (jobIds.some((id) => id === null)) {
    logger.error({ userId: user.id, draftId: draft.id }, 'Failed to enqueue a cross-post job - rolling back draft');
    await db.from('cross_post_drafts').delete().eq('id', draft.id);
    return Response.json({ error: 'Failed to queue the publish job. Try again.' }, { status: 500 });
  }

  logger.info({ userId: user.id, draftId: draft.id, jobIds }, 'Cross-post draft created and queued');
  return Response.json({ draft, targets: createdTargets, jobIds }, { status: 201 });
}

/**
 * Legacy P0 path: a single Facebook target (facebookPageId + flat
 * title/description/hashtags). Kept byte-for-byte so the P0 client
 * and its tests keep working.
 */
async function createLegacyFacebookPost(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  input: {
    title: string;
    body: CreatePublishBody;
    storagePath: string;
    videoUrl: string;
    fileSizeBytes: number;
    durationSec: number | null;
    width: number | null;
    height: number | null;
    scheduledAt: Date | null;
    postKind: 'video' | 'image' | 'text';
    globalCaption: string;
  }
): Promise<Response> {
  const description = typeof input.body.description === 'string' ? input.body.description : '';
  const hashtags = normalizeHashtags(
    Array.isArray(input.body.hashtags) ? input.body.hashtags.join(' ') : typeof input.body.hashtags === 'string' ? input.body.hashtags : ''
  );
  const facebookPageId = asNonEmptyString(input.body.facebookPageId);

  // ── Field validation ──────────────────────────────────────────────────
  if (!facebookPageId) return Response.json({ error: 'Facebook Page is required.' }, { status: 400 });
  if (description.length > MAX_FACEBOOK_DESCRIPTION_CHARS) {
    return Response.json({ error: 'Description is too long.' }, { status: 400 });
  }
  const fieldErrors = validateFacebookFields({ title: input.title, description, hashtags });
  if (fieldErrors.title) return Response.json({ error: fieldErrors.title }, { status: 400 });
  if (fieldErrors.description) return Response.json({ error: fieldErrors.description }, { status: 400 });

  // ── Page ownership (legacy: user_id; workspace mode: resolved ctx) ───
  const pageLookup = await getFacebookPageForRequest(db, user, request, facebookPageId);
  if (!pageLookup.ok) return pageLookup.response;
  const page = pageLookup.page;

  const workspaceId = pageLookup.workspaceId ?? page.workspace_id ?? null;

  // ── Insert draft + target, then enqueue ──────────────────────────────
  const { data: draft, error: draftError } = await db
    .from('cross_post_drafts')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      title: input.title,
      storage_path: input.storagePath,
      video_url: input.videoUrl,
      file_size_bytes: input.fileSizeBytes,
      duration_sec: input.durationSec,
      width: input.width,
      height: input.height,
      post_kind: input.postKind,
      global_caption: input.globalCaption || null,
      scheduled_at: input.scheduledAt ? input.scheduledAt.toISOString() : null,
      status: input.scheduledAt ? 'scheduled' : 'publishing',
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
      fields: { title: input.title, description, hashtags },
    })
    .select('*')
    .maybeSingle<CrossPostTargetRow>();
  if (targetError || !target) {
    logger.error({ err: targetError, userId: user.id, draftId: draft.id }, 'Failed to create cross-post target');
    await db.from('cross_post_drafts').delete().eq('id', draft.id);
    return Response.json({ error: 'Failed to create post' }, { status: 500 });
  }

  const jobId = await enqueueCrossPostTarget(db, target, workspaceId, input.scheduledAt);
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
