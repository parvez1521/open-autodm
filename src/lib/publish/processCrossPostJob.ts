/**
 * Cross-post job processor (Publish, P0 2026-11-30).
 *
 * One job = one platform target. The job is idempotent: if the target
 * already carries a platform_post_id, the upload POST is skipped and
 * only the status check runs, so a retried job can never publish the
 * same video twice.
 *
 * Terminal outcomes are recorded on the TARGET row (not by throwing):
 * a missing/inactive Page, a tenant mismatch, a bad token, or a
 * NonRetryable Meta error all mark the target 'failed' with a plain
 * message and the job completes as done. Only transient failures
 * (network, Meta timeout, Meta rate limit) throw, so the engine
 * retries them with backoff. A video still processing throws
 * CrossPostStillProcessing — the engine re-queues it in 60s without
 * counting an attempt.
 *
 * After every terminal target outcome, the draft status is rolled up
 * from its targets: all published → published; some published + some
 * failed → partial; all failed → failed; otherwise publishing.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import { decrypt, encrypt } from '@/lib/crypto';
import { getEnv } from '@/lib/env';
import { AccountOnPause, pauseAccount } from '@/lib/automation/processJob';
import { AccountPausedMetaError, NonRetryableMetaError } from '@/lib/instagram/errors';
import { pauseFacebookPage } from '@/lib/automation/processFacebookJob';
import { facebookVideoUrl, getFacebookVideoStatus, uploadFacebookVideo } from '@/lib/facebook/publish';
import {
  createInstagramReelContainer,
  getInstagramContainerStatus,
  getInstagramMediaPermalink,
  publishInstagramContainer,
} from '@/lib/instagram/publish';
import { refreshYouTubeAccessToken } from '@/lib/youtube/oauth';
import { uploadYouTubeVideo, assertYouTubeDailyCap } from '@/lib/youtube/publish';
import { publishLinkedInVideo } from '@/lib/linkedin/publish';
import { linkedinPersonUrn } from '@/lib/linkedin/oauth';
import {
  buildFacebookDescription,
  buildInstagramCaption,
  buildLinkedInCommentary,
  buildYouTubeDescription,
  crossPostPublicUrl,
  isShortsVideo,
  mimeTypeForVideoPath,
} from '@/lib/publish/fields';
import type {
  CrossPostDraftRow,
  CrossPostFacebookFields,
  CrossPostInstagramFields,
  CrossPostJobPayload,
  CrossPostLinkedInFields,
  CrossPostTargetRow,
  CrossPostYouTubeFields,
  FacebookPageRow,
  InstagramAccountRow,
  SocialAccountRow,
} from '@/lib/types';

const logger = createLogger('cross-post');

export class CrossPostStillProcessing extends Error {}

async function markTargetFailed(
  db: SupabaseClient,
  targetId: string,
  draftId: string,
  message: string
): Promise<void> {
  await db
    .from('cross_post_targets')
    .update({ status: 'failed', error_message: message.slice(0, 2000) })
    .eq('id', targetId);
  debugLog('facebook', 'error', 'cross_post_failed', 'error', `Cross-post target failed: ${message}`, {
    targetId,
    draftId,
  });
  await rollupDraftStatus(db, draftId);
}

/** Recomputes a draft's status from its targets' terminal states. */
export async function rollupDraftStatus(db: SupabaseClient, draftId: string): Promise<void> {
  const { data: targets, error } = await db
    .from('cross_post_targets')
    .select('status')
    .eq('draft_id', draftId);
  if (error || !targets || targets.length === 0) return;
  const statuses = (targets as { status: string }[]).map((t) => t.status);
  const published = statuses.filter((s) => s === 'published').length;
  const failed = statuses.filter((s) => s === 'failed').length;
  let status: CrossPostDraftRow['status'];
  if (published === statuses.length) status = 'published';
  else if (failed === statuses.length) status = 'failed';
  else if (published > 0 && failed > 0) status = 'partial';
  else status = 'publishing';
  await db.from('cross_post_drafts').update({ status }).eq('id', draftId);
}

export async function processCrossPostJob(payload: CrossPostJobPayload): Promise<void> {
  const db = createServiceClient();
  const env = getEnv();

  const { data: targetRow, error: targetError } = await db
    .from('cross_post_targets')
    .select('*')
    .eq('id', payload.targetId)
    .maybeSingle<CrossPostTargetRow>();
  if (targetError || !targetRow) {
    throw new Error(`Cross-post target ${payload.targetId} not found`);
  }
  // Idempotent: already terminal — nothing to do.
  if (targetRow.status === 'published' || targetRow.status === 'failed') return;

  const { data: draftRow, error: draftError } = await db
    .from('cross_post_drafts')
    .select('*')
    .eq('id', payload.draftId)
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draftRow) {
    throw new Error(`Cross-post draft ${payload.draftId} not found`);
  }

  // P1 adds Instagram; P2/P3 add YouTube/LinkedIn the same way.
  // An unknown platform fails closed.
  if (targetRow.platform === 'instagram') {
    await processInstagramTarget(db, targetRow, draftRow, payload);
    return;
  }
  if (targetRow.platform === 'youtube') {
    await processYouTubeTarget(db, targetRow, draftRow, payload);
    return;
  }
  if (targetRow.platform === 'linkedin') {
    await processLinkedInTarget(db, targetRow, draftRow, payload);
    return;
  }
  if (targetRow.platform !== 'facebook') {
    await markTargetFailed(db, targetRow.id, draftRow.id, `Platform '${targetRow.platform}' is not available yet.`);
    return;
  }

  // Mark processing (only from pending — a retry after a crash resumes here).
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }

  const { data: pageRow, error: pageError } = await db
    .from('facebook_pages')
    .select('*')
    .eq('id', targetRow.social_account_id)
    .maybeSingle<FacebookPageRow>();
  if (pageError || !pageRow || !pageRow.is_active) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Facebook Page is no longer connected. Reconnect it in Settings and try again.');
    return;
  }
  // Tenant check (P18 rule): the Page must belong to the draft's owner
  // and, when both are bound, to the same workspace.
  if (pageRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Facebook Page does not belong to this post.');
    return;
  }
  if (payload.workspaceId && pageRow.workspace_id && payload.workspaceId !== pageRow.workspace_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Tenant context mismatch: Page workspace does not match the post.');
    return;
  }
  if (draftRow.workspace_id && pageRow.workspace_id && draftRow.workspace_id !== pageRow.workspace_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Tenant context mismatch: Page workspace does not match the post.');
    return;
  }
  // Circuit breaker: a paused Page resumes after the pause lifts.
  if (pageRow.paused_until && new Date(pageRow.paused_until).getTime() > Date.now()) {
    throw new AccountOnPause(new Date(pageRow.paused_until).getTime());
  }

  let accessToken: string;
  try {
    accessToken = decrypt(pageRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  } catch {
    logger.error({ pageId: pageRow.id }, 'Cross-post token decryption failed');
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Could not read the Facebook Page token. Reconnect the Page in Settings and try again.');
    return;
  }

  const fields = targetRow.fields as CrossPostFacebookFields;
  const description = buildFacebookDescription(fields.description ?? '', fields.hashtags ?? []);
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path);

  // Upload (skipped on retry when the first attempt already got a video id).
  let videoId = targetRow.platform_post_id;
  if (!videoId) {
    try {
      const uploaded = await uploadFacebookVideo(pageRow.facebook_page_id, accessToken, {
        fileUrl: videoUrl,
        title: fields.title,
        description,
      });
      videoId = uploaded.videoId;
      await db
        .from('cross_post_targets')
        .update({ platform_post_id: videoId })
        .eq('id', targetRow.id);
    } catch (err) {
      if (err instanceof AccountPausedMetaError) {
        // Policy block: open the breaker on the Page (the engine's
        // generic branch cannot — a cross-post payload carries no
        // instagramAccountId), then fail the target terminally.
        await pauseFacebookPage(pageRow.id, `Meta policy block (code ${err.code}): ${err.message}`);
        await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
        return;
      }
      if (err instanceof NonRetryableMetaError) {
        await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
        return;
      }
      throw err; // transient — the engine retries with backoff
    }
  }

  // Status check: ready → published; error → failed; still processing
  // → re-queue in 60s without counting an attempt.
  let videoStatus;
  try {
    videoStatus = await getFacebookVideoStatus(videoId, accessToken);
  } catch (err) {
    if (err instanceof NonRetryableMetaError) {
      await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
      return;
    }
    throw err;
  }

  if (videoStatus.status === 'ready') {
    await db
      .from('cross_post_targets')
      .update({
        status: 'published',
        platform_post_url: videoStatus.permalinkUrl ?? facebookVideoUrl(videoId),
        published_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('id', targetRow.id);
    debugLog('facebook', 'info', 'cross_post_published', 'ok',
      `Cross-post published to Facebook - videoId=${videoId}`, { targetId: targetRow.id, draftId: draftRow.id });
    await rollupDraftStatus(db, draftRow.id);
    return;
  }
  if (videoStatus.status === 'error') {
    await markTargetFailed(
      db,
      targetRow.id,
      draftRow.id,
      'Facebook could not process this video. Try a different export (MP4, H.264 video + AAC audio).'
    );
    return;
  }
  throw new CrossPostStillProcessing(`Facebook video ${videoId} is still processing`);
}

/**
 * Instagram Reel target (P1 2026-11-30). Container flow:
 * create container → poll until FINISHED → publish → permalink.
 *
 * Idempotency has two levels. (1) A retry with a published media id
 * (platform_post_id) skips everything and just finishes the status —
 * the publish call already succeeded. (2) A retry with a container id
 * (fields._containerId) reuses that container instead of creating a
 * second one. A container that reports PUBLISHED means an earlier
 * publish call succeeded but its response was lost — the Reel is
 * live, so the target is marked published without a link (the media
 * id is not recoverable from the container).
 *
 * The content_publish permission gate: when Meta rejects the
 * container create or the publish call for lack of the permission,
 * the IG lib throws a NonRetryable error carrying the plain App
 * Review message, and the target fails terminally with it — no
 * retry loop, no cryptic code.
 */
async function processInstagramTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  payload: CrossPostJobPayload
): Promise<void> {
  const env = getEnv();

  // Mark processing (only from pending — a retry after a crash resumes here).
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }

  const { data: accountRow, error: accountError } = await db
    .from('instagram_accounts')
    .select('*')
    .eq('id', targetRow.social_account_id)
    .maybeSingle<InstagramAccountRow>();
  if (accountError || !accountRow || !accountRow.is_active) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Instagram account is no longer connected. Reconnect it in Settings and try again.');
    return;
  }
  // Tenant check (P18 rule), same as the Facebook branch: the account
  // must belong to the draft's owner and, when both are bound, to the
  // same workspace. instagram_accounts carries workspace_id in the DB
  // (workspace mode); the row type does not, so read it via a cast.
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Instagram account does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as InstagramAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (payload.workspaceId && accountWorkspaceId && payload.workspaceId !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Tenant context mismatch: Instagram workspace does not match the post.');
    return;
  }
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Tenant context mismatch: Instagram workspace does not match the post.');
    return;
  }
  // Circuit breaker: a paused account resumes after the pause lifts.
  if (accountRow.paused_until && new Date(accountRow.paused_until).getTime() > Date.now()) {
    throw new AccountOnPause(new Date(accountRow.paused_until).getTime());
  }

  let accessToken: string;
  try {
    accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  } catch {
    logger.error({ accountId: accountRow.id }, 'Cross-post Instagram token decryption failed');
    await markTargetFailed(db, targetRow.id, draftRow.id, 'Could not read the Instagram token. Reconnect the account in Settings and try again.');
    return;
  }

  // (1) A previous publish already returned a media id — the Reel is
  // live; just fetch its permalink and finish.
  if (targetRow.platform_post_id) {
    let permalinkUrl: string | null = null;
    try {
      permalinkUrl = (await getInstagramMediaPermalink(targetRow.platform_post_id, accessToken)).permalinkUrl;
    } catch {
      logger.warn({ mediaId: targetRow.platform_post_id }, 'Instagram permalink fetch failed after republish — marking published without a link');
    }
    await db
      .from('cross_post_targets')
      .update({
        status: 'published',
        platform_post_url: permalinkUrl,
        published_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('id', targetRow.id);
    await rollupDraftStatus(db, draftRow.id);
    return;
  }

  const fields = targetRow.fields as CrossPostInstagramFields;
  const caption = buildInstagramCaption(fields.caption ?? '', fields.hashtags ?? []);
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path);

  // (2) Container — created once, reused on retry via fields._containerId.
  let containerId = fields._containerId ?? null;
  if (!containerId) {
    try {
      const created = await createInstagramReelContainer(accountRow.instagram_user_id, accessToken, {
        videoUrl,
        caption,
      });
      containerId = created.containerId;
      await db
        .from('cross_post_targets')
        .update({ fields: { ...fields, _containerId: containerId } })
        .eq('id', targetRow.id);
    } catch (err) {
      if (err instanceof AccountPausedMetaError) {
        await pauseAccount(accountRow.id, `Meta policy block (code ${err.code}): ${err.message}`);
        await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
        return;
      }
      if (err instanceof NonRetryableMetaError) {
        await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
        return;
      }
      throw err; // transient — the engine retries with backoff
    }
  }

  // Poll the container, then publish when it is ready.
  let containerStatus;
  try {
    containerStatus = await getInstagramContainerStatus(containerId, accessToken);
  } catch (err) {
    if (err instanceof NonRetryableMetaError) {
      await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
      return;
    }
    throw err;
  }

  if (containerStatus.status === 'IN_PROGRESS' || containerStatus.status === 'unknown') {
    throw new CrossPostStillProcessing(`Instagram Reel container ${containerId} is still processing`);
  }
  if (containerStatus.status === 'ERROR') {
    await markTargetFailed(
      db,
      targetRow.id,
      draftRow.id,
      'Instagram could not process this video. Try a different export (MP4, H.264 video + AAC audio).'
    );
    return;
  }
  if (containerStatus.status === 'EXPIRED') {
    await markTargetFailed(
      db,
      targetRow.id,
      draftRow.id,
      'The Instagram upload expired before it finished. Retry to create a fresh upload.'
    );
    return;
  }
  if (containerStatus.status === 'PUBLISHED') {
    // The Reel is live (an earlier publish call succeeded but its
    // response was lost). The media id is not recoverable from the
    // container, so the target is marked published without a link.
    await db
      .from('cross_post_targets')
      .update({ status: 'published', published_at: new Date().toISOString(), error_message: null })
      .eq('id', targetRow.id);
    debugLog('instagram', 'info', 'cross_post_published', 'ok',
      `Cross-post published to Instagram (container already published) - containerId=${containerId}`,
      { targetId: targetRow.id, draftId: draftRow.id });
    await rollupDraftStatus(db, draftRow.id);
    return;
  }

  // FINISHED → publish the container.
  let mediaId: string;
  try {
    const published = await publishInstagramContainer(accountRow.instagram_user_id, accessToken, containerId);
    mediaId = published.mediaId;
  } catch (err) {
    if (err instanceof AccountPausedMetaError) {
      await pauseAccount(accountRow.id, `Meta policy block (code ${err.code}): ${err.message}`);
      await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
      return;
    }
    if (err instanceof NonRetryableMetaError) {
      await markTargetFailed(db, targetRow.id, draftRow.id, err.message);
      return;
    }
    throw err;
  }

  // Permalink is best effort — a missing link still counts as published.
  let permalinkUrl: string | null = null;
  try {
    permalinkUrl = (await getInstagramMediaPermalink(mediaId, accessToken)).permalinkUrl;
  } catch {
    logger.warn({ mediaId }, 'Instagram permalink fetch failed — marking published without a link');
  }

  await db
    .from('cross_post_targets')
    .update({
      status: 'published',
      platform_post_id: mediaId,
      platform_post_url: permalinkUrl,
      published_at: new Date().toISOString(),
      error_message: null,
    })
    .eq('id', targetRow.id);
  debugLog('instagram', 'info', 'cross_post_published', 'ok',
    `Cross-post published to Instagram - mediaId=${mediaId}`, { targetId: targetRow.id, draftId: draftRow.id });
  await rollupDraftStatus(db, draftRow.id);
}

/**
 * YouTube target (P2, 2026-11-30): resumable upload via the YouTube
 * Data API v3. Shorts are detected from the draft's dimensions +
 * duration (vertical + ≤60s) and get #Shorts appended to the
 * description — YouTube has no separate Shorts endpoint.
 *
 * Idempotency: a platform_post_id already stored means the upload
 * succeeded in an earlier attempt, so the video is marked published
 * without re-uploading (a retry can never publish the same video
 * twice). The 1h access token is refreshed from the stored refresh
 * token when expired; a missing refresh token fails terminally with
 * a reconnect prompt. The per-user daily cap (2/day) is re-checked
 * before the upload starts.
 */
async function processYouTubeTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  _payload: CrossPostJobPayload
): Promise<void> {
  const env = getEnv();

  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }

  // Idempotency level 1: an earlier attempt already uploaded it.
  if (targetRow.platform_post_id) {
    await db
      .from('cross_post_targets')
      .update({
        status: 'published',
        platform_post_url: `https://www.youtube.com/watch?v=${targetRow.platform_post_id}`,
        published_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('id', targetRow.id);
    debugLog('worker', 'info', 'cross_post_published', 'ok',
      `Cross-post already published to YouTube - videoId=${targetRow.platform_post_id}`,
      { targetId: targetRow.id, draftId: draftRow.id });
    await rollupDraftStatus(db, draftRow.id);
    return;
  }

  const { data: accountRow, error: accountError } = await db
    .from('social_accounts')
    .select('*')
    .eq('id', targetRow.social_account_id)
    .maybeSingle<SocialAccountRow>();
  if (accountError || !accountRow || !accountRow.is_active || accountRow.platform !== 'youtube') {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube channel is no longer connected. Reconnect it on the Publish page and try again.');
    return;
  }
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube channel does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as SocialAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube channel belongs to a different workspace.');
    return;
  }

  // Daily cap (shared 100/day app bucket): re-checked here so a
  // queued job cannot silently eat the bucket.
  try {
    await assertYouTubeDailyCap(db, draftRow.user_id);
  } catch (err) {
    await markTargetFailed(db, targetRow.id, draftRow.id, err instanceof Error ? err.message : 'YouTube daily limit reached.');
    return;
  }

  // Access token: refresh from the stored refresh token when expired.
  let accessToken: string;
  const refreshToken = accountRow.refresh_token_encrypted
    ? decrypt(accountRow.refresh_token_encrypted, env.TOKEN_ENCRYPTION_KEY)
    : null;
  const tokenExpired = accountRow.token_expires_at
    ? new Date(accountRow.token_expires_at).getTime() <= Date.now()
    : true;
  if (tokenExpired) {
    if (!refreshToken) {
      await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube access expired and no refresh token is stored. Reconnect the channel on the Publish page and try again.');
      return;
    }
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube is not configured yet — GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are missing.');
      return;
    }
    try {
      const refreshed = await refreshYouTubeAccessToken(refreshToken, env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
      accessToken = refreshed.accessToken;
      await db
        .from('social_accounts')
        .update({
          access_token_encrypted: encrypt(accessToken, env.TOKEN_ENCRYPTION_KEY),
          token_expires_at: new Date(Date.now() + refreshed.expiresIn * 1000).toISOString(),
        })
        .eq('id', accountRow.id);
    } catch (err) {
      // A revoked refresh token (or a Google outage) — the message
      // tells the owner to reconnect; a transient Google 5xx throws
      // and the engine retries.
      const message = err instanceof Error ? err.message : 'YouTube token refresh failed';
      if (/invalid_grant|revoked|deleted/i.test(message)) {
        await markTargetFailed(db, targetRow.id, draftRow.id, 'YouTube access was revoked. Reconnect the channel on the Publish page and try again.');
        return;
      }
      throw err;
    }
  } else {
    accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  }

  const fields = targetRow.fields as CrossPostYouTubeFields;
  const isShorts = isShortsVideo({
    width: draftRow.width,
    height: draftRow.height,
    durationSec: draftRow.duration_sec,
  });
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path);

  let result;
  try {
    result = await uploadYouTubeVideo({
      accessToken,
      videoUrl,
      fileSizeBytes: draftRow.file_size_bytes,
      mimeType: mimeTypeForVideoPath(draftRow.storage_path),
      title: fields.title ?? draftRow.title,
      description: buildYouTubeDescription(fields.description ?? '', isShorts),
      tags: fields.tags ?? [],
      categoryId: fields.categoryId ?? '28',
      privacy: fields.privacy ?? 'public',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'YouTube upload failed';
    // 403 quota / 400 bad metadata are non-retryable; a 5xx or
    // network error is transient and the engine retries it.
    if (/YouTube upload (init )?failed: (400|401|403)/.test(message)) {
      await markTargetFailed(db, targetRow.id, draftRow.id, message);
      return;
    }
    throw err;
  }

  await db
    .from('cross_post_targets')
    .update({
      status: 'published',
      platform_post_id: result.videoId,
      platform_post_url: result.videoUrl,
      published_at: new Date().toISOString(),
      error_message: null,
    })
    .eq('id', targetRow.id);
  debugLog('worker', 'info', 'cross_post_published', 'ok',
    `Cross-post published to YouTube - videoId=${result.videoId}${isShorts ? ' (Short)' : ''}`,
    { targetId: targetRow.id, draftId: draftRow.id });
  await rollupDraftStatus(db, draftRow.id);
}

/**
 * LinkedIn target (P3, 2026-11-30): register upload → stream bytes →
 * create the post on the member's personal profile (/rest/posts).
 *
 * Idempotency: a platform_post_id already stored means the post was
 * created in an earlier attempt, so it is marked published without
 * re-posting. Member tokens last 60 days and LinkedIn issues NO
 * refresh token for them — an expired token fails terminally with a
 * reconnect prompt (no refresh attempt, no retry loop). A 401 from
 * the API means the token was revoked: same terminal outcome.
 */
async function processLinkedInTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  _payload: CrossPostJobPayload
): Promise<void> {
  const env = getEnv();

  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }

  // Idempotency level 1: an earlier attempt already posted it.
  if (targetRow.platform_post_id) {
    await db
      .from('cross_post_targets')
      .update({
        status: 'published',
        platform_post_url: `https://www.linkedin.com/feed/update/${targetRow.platform_post_id}`,
        published_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('id', targetRow.id);
    debugLog('worker', 'info', 'cross_post_published', 'ok',
      `Cross-post already published to LinkedIn - shareUrn=${targetRow.platform_post_id}`,
      { targetId: targetRow.id, draftId: draftRow.id });
    await rollupDraftStatus(db, draftRow.id);
    return;
  }

  const { data: accountRow, error: accountError } = await db
    .from('social_accounts')
    .select('*')
    .eq('id', targetRow.social_account_id)
    .maybeSingle<SocialAccountRow>();
  if (accountError || !accountRow || !accountRow.is_active || accountRow.platform !== 'linkedin') {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'LinkedIn account is no longer connected. Reconnect it on the Publish page and try again.');
    return;
  }
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'LinkedIn account does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as SocialAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'LinkedIn account belongs to a different workspace.');
    return;
  }

  // No refresh token exists for LinkedIn member tokens — expiry is
  // terminal, with a reconnect prompt.
  const tokenExpired = accountRow.token_expires_at
    ? new Date(accountRow.token_expires_at).getTime() <= Date.now()
    : true;
  if (tokenExpired) {
    await markTargetFailed(db, targetRow.id, draftRow.id, 'LinkedIn access expired (member tokens last 60 days). Reconnect the account on the Publish page and try again.');
    return;
  }

  const accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const fields = targetRow.fields as CrossPostLinkedInFields;
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path);

  let result;
  try {
    result = await publishLinkedInVideo({
      accessToken,
      personUrn: linkedinPersonUrn(accountRow.platform_user_id),
      videoUrl,
      fileSizeBytes: draftRow.file_size_bytes,
      mimeType: mimeTypeForVideoPath(draftRow.storage_path),
      title: fields.title ?? draftRow.title,
      commentary: buildLinkedInCommentary(fields.commentary ?? '', fields.hashtags ?? []),
      visibility: fields.visibility ?? 'PUBLIC',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'LinkedIn post failed';
    // 401 = revoked token (reconnect prompt); 400/403 = bad metadata
    // or missing scope — both non-retryable. A 5xx or network error
    // is transient and the engine retries it.
    if (/LinkedIn (video upload|post creation|upload registration) failed: 401/.test(message)) {
      await markTargetFailed(db, targetRow.id, draftRow.id, 'LinkedIn access was revoked or expired. Reconnect the account on the Publish page and try again.');
      return;
    }
    if (/LinkedIn (video upload|post creation|upload registration) failed: (400|403)/.test(message)) {
      await markTargetFailed(db, targetRow.id, draftRow.id, message);
      return;
    }
    throw err;
  }

  await db
    .from('cross_post_targets')
    .update({
      status: 'published',
      platform_post_id: result.shareUrn,
      platform_post_url: result.postUrl,
      published_at: new Date().toISOString(),
      error_message: null,
    })
    .eq('id', targetRow.id);
  debugLog('worker', 'info', 'cross_post_published', 'ok',
    `Cross-post published to LinkedIn - shareUrn=${result.shareUrn}`,
    { targetId: targetRow.id, draftId: draftRow.id });
  await rollupDraftStatus(db, draftRow.id);
}
