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
  DEFAULT_YOUTUBE_CATEGORY_ID,
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_VIDEO_BYTES,
  YOUTUBE_DAILY_UPLOADS_PER_USER,
  buildFacebookDescription,
  crossPostPublicUrl,
  normalizeHashtags,
  validateFacebookFields,
  validateInstagramFields,
  validateLinkedInFields,
  validateYouTubeFields,
} from '@/lib/publish/fields';
import { countYouTubeUploadsToday } from '@/lib/youtube/publish';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CrossPostDraftRow, CrossPostPlatform, CrossPostTargetRow, InstagramAccountRow, SocialAccountRow } from '@/lib/types';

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
  /** Multi-target shape (P1+): one entry per selected platform. When
   * present and non-empty, the legacy facebookPageId path is skipped. */
  targets?: unknown;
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
 * Loads one YouTube / LinkedIn account (social_accounts, P2/P3) for
 * the caller — same scoping as the Instagram helper (legacy
 * user_id, or the resolved workspace in workspace mode). A caller
 * supplied id is never trusted on its own. social_accounts rows
 * created by the OAuth callbacks carry workspace_id NULL (user
 * scoped); they match only in legacy mode, or when the resolved
 * workspace is the caller's default one — the processor still
 * enforces user ownership before any upload.
 */
async function getSocialAccountForRequest(
  db: SupabaseClient,
  user: { id: string },
  request: Request,
  accountId: string,
  platform: 'youtube' | 'linkedin'
): Promise<SocialAccountLookup> {
  const label = platform === 'youtube' ? 'YouTube channel' : 'LinkedIn account';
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
  const fileSizeBytes = asNumber(body.fileSizeBytes);
  const durationSec = asNumber(body.durationSec);
  const width = asNumber(body.width);
  const height = asNumber(body.height);
  const targetInputs = parseTargetInputs(body.targets);

  // ── Shared validation (both paths) ──────────────────────────────────
  if (!title) return Response.json({ error: 'Title is required.' }, { status: 400 });
  if (!storagePath) return Response.json({ error: 'Video storage path is required.' }, { status: 400 });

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

  // The video must still exist: the 7-day cleanup deletes it once the
  // draft is terminal, so a draft is never reused — every publish
  // creates a fresh draft from a fresh upload.
  let videoUrl: string;
  try {
    videoUrl = crossPostPublicUrl(storagePath);
  } catch {
    return Response.json({ error: 'Video storage is not configured.' }, { status: 500 });
  }

  if (targetInputs) {
    return createMultiTargetPost(db, user, request, {
      title,
      storagePath,
      videoUrl,
      fileSizeBytes,
      durationSec,
      width,
      height,
      targetInputs,
    });
  }

  return createLegacyFacebookPost(db, user, request, {
    title,
    body,
    storagePath,
    videoUrl,
    fileSizeBytes,
    durationSec,
    width,
    height,
  });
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
    storagePath: string;
    videoUrl: string;
    fileSizeBytes: number;
    durationSec: number | null;
    width: number | null;
    height: number | null;
    targetInputs: PublishTargetInput[];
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
      status: 'publishing',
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
  const jobIds: (string | null)[] = [];
  for (const targetRow of createdTargets) {
    jobIds.push(await enqueueCrossPostTarget(db, targetRow, workspaceId));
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
      fields: { title: input.title, description, hashtags },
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
