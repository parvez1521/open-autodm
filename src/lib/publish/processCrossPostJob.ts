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
import { publishTelegramPost } from '@/lib/telegram/publish';
import { publishBlueskyPost } from '@/lib/bluesky/publish';
import { publishMastodonPost } from '@/lib/mastodon/publish';
import { publishDiscordPost } from '@/lib/discord/publish';
import { publishWordPressPost } from '@/lib/wordpress/publish';
import { refreshTikTokAccessToken } from '@/lib/tiktok/oauth';
import { initTikTokVideoPublish, getTikTokPublishStatus } from '@/lib/tiktok/publish';
import { refreshThreadsAccessToken } from '@/lib/threads/oauth';
import { createThreadsContainer, getThreadsContainerStatus, publishThreadsContainer } from '@/lib/threads/publish';
import { refreshPinterestAccessToken } from '@/lib/pinterest/oauth';
import { publishPinterestPin } from '@/lib/pinterest/publish';
import { refreshRedditAccessToken } from '@/lib/reddit/oauth';
import { publishRedditPost } from '@/lib/reddit/publish';
import {
  buildFacebookDescription,
  buildInstagramCaption,
  buildLinkedInCommentary,
  buildYouTubeDescription,
  crossPostImagePublicUrl,
  crossPostPublicUrl,
  isShortsVideo,
  mimeTypeForVideoPath,
} from '@/lib/publish/fields';
import { platformDef } from '@/lib/publish/platforms';
import type {
  CrossPostBlueskyFields,
  CrossPostDiscordFields,
  CrossPostDraftRow,
  CrossPostFacebookFields,
  CrossPostInstagramFields,
  CrossPostJobPayload,
  CrossPostLinkedInFields,
  CrossPostMastodonFields,
  CrossPostPinterestFields,
  CrossPostPlatform,
  CrossPostRedditFields,
  CrossPostTargetRow,
  CrossPostTelegramFields,
  CrossPostThreadsFields,
  CrossPostTikTokFields,
  CrossPostWordPressFields,
  CrossPostYouTubeFields,
  FacebookPageRow,
  InstagramAccountRow,
  SocialAccountRow,
} from '@/lib/types';

const logger = createLogger('cross-post');

export class CrossPostStillProcessing extends Error {}

/**
 * Records one publishing attempt (cross-posting module, table
 * cross_post_attempts). Best-effort: a logging failure (e.g. the
 * migration not applied yet) must never fail a publish, so every
 * error is swallowed. Only safe, small data is stored — ids, status
 * and short messages, never tokens or full API bodies.
 */
async function logCrossPostAttempt(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  outcome: 'published' | 'failed',
  detail: {
    httpStatus?: number | null;
    apiResponse?: Record<string, unknown> | null;
    errorMessage?: string | null;
    postUrl?: string | null;
  }
): Promise<void> {
  try {
    await db.from('cross_post_attempts').insert({
      target_id: targetRow.id,
      draft_id: draftRow.id,
      user_id: draftRow.user_id,
      attempt_no: targetRow.attempts,
      outcome,
      http_status: detail.httpStatus ?? null,
      api_response: detail.apiResponse ?? null,
      error_message: detail.errorMessage ? detail.errorMessage.slice(0, 2000) : null,
      platform_post_url: detail.postUrl ?? null,
    });
  } catch {
    // Best-effort logging only.
  }
}

async function markTargetFailed(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  message: string
): Promise<void> {
  await db
    .from('cross_post_targets')
    .update({ status: 'failed', error_message: message.slice(0, 2000) })
    .eq('id', targetRow.id);
  debugLog('facebook', 'error', 'cross_post_failed', 'error', `Cross-post target failed: ${message}`, {
    targetId: targetRow.id,
    draftId: draftRow.id,
  });
  await logCrossPostAttempt(db, targetRow, draftRow, 'failed', { errorMessage: message });
  await rollupDraftStatus(db, draftRow.id);
}

/**
 * Exhaustion recovery (P0-3 fix 2026-12-01): when the job engine
 * exhausts max_attempts, the job row is marked failed but nothing
 * used to touch the target — it stayed 'processing' forever, no
 * error, no attempt logged, Retry never appeared. The engine calls
 * this (cross-post jobs only) before the job is marked failed: the
 * target becomes 'failed' with the job's last error, the attempt is
 * logged, and the draft status rolls up. Already-terminal targets
 * are left alone (the processor usually failed them itself).
 */
export async function failCrossPostTargetOnExhaustion(
  db: SupabaseClient,
  payload: CrossPostJobPayload,
  errorMessage: string
): Promise<void> {
  const { data: targetRow, error: targetError } = await db
    .from('cross_post_targets')
    .select('*')
    .eq('id', payload.targetId)
    .maybeSingle<CrossPostTargetRow>();
  if (targetError || !targetRow) return;
  if (targetRow.status === 'published' || targetRow.status === 'failed') return;
  const { data: draftRow, error: draftError } = await db
    .from('cross_post_drafts')
    .select('*')
    .eq('id', payload.draftId)
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draftRow) return;
  await markTargetFailed(
    db,
    targetRow,
    draftRow,
    `Publish failed after all retries: ${errorMessage}`
  );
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
  // Cross-posting module adds Telegram, Bluesky, Mastodon, Discord,
  // WordPress, TikTok, Threads, Pinterest, Reddit. 'x' and
  // 'google_business' have no publisher — they fail closed with the
  // registry's honest reason.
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
  if (targetRow.platform === 'telegram') {
    await processTelegramTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'bluesky') {
    await processBlueskyTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'mastodon') {
    await processMastodonTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'discord') {
    await processDiscordTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'wordpress') {
    await processWordPressTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'tiktok') {
    await processTikTokTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'threads') {
    await processThreadsTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'pinterest') {
    await processPinterestTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform === 'reddit') {
    await processRedditTarget(db, targetRow, draftRow);
    return;
  }
  if (targetRow.platform !== 'facebook') {
    const def = platformDef(targetRow.platform);
    await markTargetFailed(
      db,
      targetRow,
      draftRow,
      def?.reason ?? `Platform '${targetRow.platform}' is not available yet.`
    );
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
    await markTargetFailed(db, targetRow, draftRow, 'Facebook Page is no longer connected. Reconnect it in Settings and try again.');
    return;
  }
  // Tenant check (P18 rule): the Page must belong to the draft's owner
  // and, when both are bound, to the same workspace.
  if (pageRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow, draftRow, 'Facebook Page does not belong to this post.');
    return;
  }
  if (payload.workspaceId && pageRow.workspace_id && payload.workspaceId !== pageRow.workspace_id) {
    await markTargetFailed(db, targetRow, draftRow, 'Tenant context mismatch: Page workspace does not match the post.');
    return;
  }
  if (draftRow.workspace_id && pageRow.workspace_id && draftRow.workspace_id !== pageRow.workspace_id) {
    await markTargetFailed(db, targetRow, draftRow, 'Tenant context mismatch: Page workspace does not match the post.');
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
    await markTargetFailed(db, targetRow, draftRow, 'Could not read the Facebook Page token. Reconnect the Page in Settings and try again.');
    return;
  }

  const fields = targetRow.fields as CrossPostFacebookFields;
  const description = buildFacebookDescription(fields.description ?? '', fields.hashtags ?? []);
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path ?? '');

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
        await markTargetFailed(db, targetRow, draftRow, err.message);
        return;
      }
      if (err instanceof NonRetryableMetaError) {
        await markTargetFailed(db, targetRow, draftRow, err.message);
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
      await markTargetFailed(db, targetRow, draftRow, err.message);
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
    await logCrossPostAttempt(db, targetRow, draftRow, 'published', { postUrl: videoStatus.permalinkUrl ?? facebookVideoUrl(videoId), apiResponse: { platform_post_id: videoId } });
    await rollupDraftStatus(db, draftRow.id);
    return;
  }
  if (videoStatus.status === 'error') {
    await markTargetFailed(db, targetRow, draftRow, 'Facebook could not process this video. Try a different export (MP4, H.264 video + AAC audio).'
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
    await markTargetFailed(db, targetRow, draftRow, 'Instagram account is no longer connected. Reconnect it in Settings and try again.');
    return;
  }
  // Tenant check (P18 rule), same as the Facebook branch: the account
  // must belong to the draft's owner and, when both are bound, to the
  // same workspace. instagram_accounts carries workspace_id in the DB
  // (workspace mode); the row type does not, so read it via a cast.
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow, draftRow, 'Instagram account does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as InstagramAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (payload.workspaceId && accountWorkspaceId && payload.workspaceId !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow, draftRow, 'Tenant context mismatch: Instagram workspace does not match the post.');
    return;
  }
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow, draftRow, 'Tenant context mismatch: Instagram workspace does not match the post.');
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
    await markTargetFailed(db, targetRow, draftRow, 'Could not read the Instagram token. Reconnect the account in Settings and try again.');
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
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path ?? '');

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
        await markTargetFailed(db, targetRow, draftRow, err.message);
        return;
      }
      if (err instanceof NonRetryableMetaError) {
        await markTargetFailed(db, targetRow, draftRow, err.message);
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
      await markTargetFailed(db, targetRow, draftRow, err.message);
      return;
    }
    throw err;
  }

  if (containerStatus.status === 'IN_PROGRESS' || containerStatus.status === 'unknown') {
    throw new CrossPostStillProcessing(`Instagram Reel container ${containerId} is still processing`);
  }
  if (containerStatus.status === 'ERROR') {
    await markTargetFailed(db, targetRow, draftRow, 'Instagram could not process this video. Try a different export (MP4, H.264 video + AAC audio).'
    );
    return;
  }
  if (containerStatus.status === 'EXPIRED') {
    await markTargetFailed(db, targetRow, draftRow, 'The Instagram upload expired before it finished. Retry to create a fresh upload.'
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
    await logCrossPostAttempt(db, targetRow, draftRow, 'published', { apiResponse: { container_id: containerId } });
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
      await markTargetFailed(db, targetRow, draftRow, err.message);
      return;
    }
    if (err instanceof NonRetryableMetaError) {
      await markTargetFailed(db, targetRow, draftRow, err.message);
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
  await logCrossPostAttempt(db, targetRow, draftRow, 'published', { postUrl: permalinkUrl, apiResponse: { platform_post_id: mediaId } });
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
    await markTargetFailed(db, targetRow, draftRow, 'YouTube channel is no longer connected. Reconnect it on the Cross Posting page and try again.');
    return;
  }
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow, draftRow, 'YouTube channel does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as SocialAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow, draftRow, 'YouTube channel belongs to a different workspace.');
    return;
  }

  // Daily cap (shared 100/day app bucket): re-checked here so a
  // queued job cannot silently eat the bucket.
  try {
    await assertYouTubeDailyCap(db, draftRow.user_id);
  } catch (err) {
    await markTargetFailed(db, targetRow, draftRow, err instanceof Error ? err.message : 'YouTube daily limit reached.');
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
      await markTargetFailed(db, targetRow, draftRow, 'YouTube access expired and no refresh token is stored. Reconnect the channel on the Cross Posting page and try again.');
      return;
    }
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      await markTargetFailed(db, targetRow, draftRow, 'YouTube is not configured yet — GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are missing.');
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
        await markTargetFailed(db, targetRow, draftRow, 'YouTube access was revoked. Reconnect the channel on the Cross Posting page and try again.');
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
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path ?? '');

  let result;
  try {
    result = await uploadYouTubeVideo({
      accessToken,
      videoUrl,
      fileSizeBytes: draftRow.file_size_bytes,
      mimeType: mimeTypeForVideoPath(draftRow.storage_path ?? ''),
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
      await markTargetFailed(db, targetRow, draftRow, message);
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
  await logCrossPostAttempt(db, targetRow, draftRow, 'published', { postUrl: result.videoUrl, apiResponse: { platform_post_id: result.videoId } });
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
    await markTargetFailed(db, targetRow, draftRow, 'LinkedIn account is no longer connected. Reconnect it on the Cross Posting page and try again.');
    return;
  }
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow, draftRow, 'LinkedIn account does not belong to this post.');
    return;
  }
  const accountWorkspaceId = (accountRow as SocialAccountRow & { workspace_id?: string | null }).workspace_id ?? null;
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow, draftRow, 'LinkedIn account belongs to a different workspace.');
    return;
  }

  // No refresh token exists for LinkedIn member tokens — expiry is
  // terminal, with a reconnect prompt.
  const tokenExpired = accountRow.token_expires_at
    ? new Date(accountRow.token_expires_at).getTime() <= Date.now()
    : true;
  if (tokenExpired) {
    await markTargetFailed(db, targetRow, draftRow, 'LinkedIn access expired (member tokens last 60 days). Reconnect the account on the Cross Posting page and try again.');
    return;
  }

  const accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const fields = targetRow.fields as CrossPostLinkedInFields;
  const videoUrl = draftRow.video_url ?? crossPostPublicUrl(draftRow.storage_path ?? '');

  let result;
  try {
    result = await publishLinkedInVideo({
      accessToken,
      personUrn: linkedinPersonUrn(accountRow.platform_user_id),
      videoUrl,
      fileSizeBytes: draftRow.file_size_bytes,
      mimeType: mimeTypeForVideoPath(draftRow.storage_path ?? ''),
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
      await markTargetFailed(db, targetRow, draftRow, 'LinkedIn access was revoked or expired. Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    if (/LinkedIn (video upload|post creation|upload registration) failed: (400|403)/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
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
  await logCrossPostAttempt(db, targetRow, draftRow, 'published', { postUrl: result.postUrl, apiResponse: { platform_post_id: result.shareUrn } });
  await rollupDraftStatus(db, draftRow.id);
}

/* ── Cross-posting module: new platforms (2026-11-30) ────────────────────
 * One branch per new platform, same pattern as YouTube/LinkedIn above:
 * tenant checks → token decrypt (refresh when the provider issues a
 * refresh token) → idempotency via platform_post_id → call the lib →
 * terminal (4xx) vs transient (5xx/network) classification → rollup.
 * A terminal outcome is recorded on the target row AND in
 * cross_post_attempts (via markTargetFailed / markTargetPublished).
 */

/** Public URL of the draft's media (video or image). */
function draftMediaUrl(draftRow: CrossPostDraftRow): string | null {
  if (draftRow.video_url) return draftRow.video_url;
  if (!draftRow.storage_path) return null;
  return draftRow.post_kind === 'image'
    ? crossPostImagePublicUrl(draftRow.storage_path)
    : crossPostPublicUrl(draftRow.storage_path ?? '');
}

/** Shared social_accounts lookup + tenant checks for the new platforms.
 * Returns the row, or null after marking the target failed. */
async function resolveSocialAccount(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  platform: CrossPostPlatform,
  label: string
): Promise<SocialAccountRow | null> {
  const { data: accountRow, error: accountError } = await db
    .from('social_accounts')
    .select('*')
    .eq('id', targetRow.social_account_id)
    .maybeSingle<SocialAccountRow>();
  if (accountError || !accountRow || !accountRow.is_active || accountRow.platform !== platform) {
    await markTargetFailed(
      db,
      targetRow,
      draftRow,
      `${label} account is no longer connected. Reconnect it on the Cross Posting page and try again.`
    );
    return null;
  }
  if (accountRow.user_id !== draftRow.user_id) {
    await markTargetFailed(db, targetRow, draftRow, `${label} account does not belong to this post.`);
    return null;
  }
  const accountWorkspaceId = accountRow.workspace_id ?? null;
  if (draftRow.workspace_id && accountWorkspaceId && draftRow.workspace_id !== accountWorkspaceId) {
    await markTargetFailed(db, targetRow, draftRow, `${label} account belongs to a different workspace.`);
    return null;
  }
  return accountRow;
}

/** Shared tail: mark the target published + log the attempt + rollup. */
async function markTargetPublished(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  postId: string,
  postUrl: string | null,
  apiResponse?: Record<string, unknown>
): Promise<void> {
  await db
    .from('cross_post_targets')
    .update({
      status: 'published',
      platform_post_id: postId,
      platform_post_url: postUrl,
      published_at: new Date().toISOString(),
      error_message: null,
    })
    .eq('id', targetRow.id);
  await logCrossPostAttempt(db, targetRow, draftRow, 'published', {
    postUrl,
    apiResponse: apiResponse ?? { platform_post_id: postId },
  });
  await rollupDraftStatus(db, draftRow.id);
}

/** Terminal when the platform error carries a 4xx status
 * ("<Platform> <step> failed: <status> ..."). */
function isTerminalPlatformError(message: string): boolean {
  return /failed: (400|401|403|404|422)/.test(message);
}

/**
 * Refreshes an OAuth access token when expired (TikTok / Pinterest /
 * Reddit — the providers that issue a refresh token). Returns the
 * access token, or null after marking the target failed. A revoked
 * refresh token fails terminally with a reconnect prompt; a transient
 * refresh failure throws so the engine retries.
 */
async function refreshAccessTokenIfExpired(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow,
  accountRow: SocialAccountRow,
  env: ReturnType<typeof getEnv>,
  refresh: () => Promise<{ accessToken: string; refreshToken?: string | null; expiresIn: number }>,
  label: string
): Promise<string | null> {
  const expired = accountRow.token_expires_at
    ? new Date(accountRow.token_expires_at).getTime() <= Date.now()
    : true;
  if (!expired) {
    return decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  }
  const refreshToken = accountRow.refresh_token_encrypted
    ? decrypt(accountRow.refresh_token_encrypted, env.TOKEN_ENCRYPTION_KEY)
    : null;
  if (!refreshToken) {
    await markTargetFailed(
      db,
      targetRow,
      draftRow,
      `${label} access expired and no refresh token is stored. Reconnect the account on the Cross Posting page and try again.`
    );
    return null;
  }
  try {
    const refreshed = await refresh();
    const update: Record<string, unknown> = {
      access_token_encrypted: encrypt(refreshed.accessToken, env.TOKEN_ENCRYPTION_KEY),
      token_expires_at: new Date(Date.now() + refreshed.expiresIn * 1000).toISOString(),
    };
    if (refreshed.refreshToken) {
      update.refresh_token_encrypted = encrypt(refreshed.refreshToken, env.TOKEN_ENCRYPTION_KEY);
    }
    await db.from('social_accounts').update(update).eq('id', accountRow.id);
    return refreshed.accessToken;
  } catch (err) {
    const message = err instanceof Error ? err.message : `${label} token refresh failed`;
    if (/invalid_grant|revoked|deleted/i.test(message) || /failed: (400|401)/.test(message)) {
      await markTargetFailed(
        db,
        targetRow,
        draftRow,
        `${label} access was revoked. Reconnect the account on the Cross Posting page and try again.`
      );
      return null;
    }
    throw err;
  }
}

/** Reads a string from a social_accounts metadata object. */
function metadataString(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key];
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/**
 * Telegram target (cross-posting module): Bot API. No OAuth — the bot
 * token is the credential, the chat id is the target. Text, photo or
 * video. Idempotency: a stored message id means the message was sent.
 */
async function processTelegramTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'telegram', 'Telegram');
  if (!accountRow) return;
  const botToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  // Destination chat: per-post override first, then the chat set at
  // connect time (metadata.chatId — a channel @name or numeric chat
  // id), then the legacy fallback (platform_user_id). A bot cannot
  // post to its own username, so the account default must be a real
  // chat — the accounts route requires it at connect time.
  const fields = targetRow.fields as CrossPostTelegramFields;
  const chatId =
    fields.chatId ?? metadataString(accountRow.metadata ?? {}, 'chatId') ?? accountRow.platform_user_id;
  const text = fields.text ?? draftRow.global_caption ?? draftRow.title;
  const mediaUrl = draftRow.post_kind === 'text' ? null : draftMediaUrl(draftRow);
  const mediaKind = draftRow.post_kind === 'text' ? null : draftRow.post_kind === 'image' ? 'image' : 'video';
  try {
    const result = await publishTelegramPost({ botToken, chatId, text, mediaUrl, mediaKind });
    await markTargetPublished(db, targetRow, draftRow, String(result.messageId), result.postUrl, {
      platform_post_id: String(result.messageId),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Telegram send failed';
    if (/failed: 401|failed: 403/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Telegram bot access was revoked or the bot was removed from the chat. Reconnect it on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message) || /Telegram (caption|text) exceeds/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * Bluesky target (cross-posting module): AT Protocol with an app
 * password. Text + up to 4 images. Video is NOT supported in v1 (it
 * needs the separate video.bsky.app processing service) — a video
 * target fails terminally with a plain message.
 */
async function processBlueskyTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'bluesky', 'Bluesky');
  if (!accountRow) return;
  if (draftRow.post_kind === 'video') {
    await markTargetFailed(db, targetRow, draftRow, 'Bluesky video upload is not supported yet — post text or images.');
    return;
  }
  const appPassword = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const handle = metadataString(accountRow.metadata ?? {}, 'handle');
  const serviceUrl = metadataString(accountRow.metadata ?? {}, 'serviceUrl') ?? undefined;
  if (!handle) {
    await markTargetFailed(db, targetRow, draftRow, 'Bluesky handle is missing. Reconnect the account on the Cross Posting page and try again.');
    return;
  }
  const fields = targetRow.fields as CrossPostBlueskyFields;
  const text = fields.text ?? draftRow.global_caption ?? draftRow.title;
  const imageUrls = draftRow.post_kind === 'image' && draftMediaUrl(draftRow) ? [draftMediaUrl(draftRow)!] : [];
  try {
    const result = await publishBlueskyPost({ handle, appPassword, text, imageUrls, serviceUrl });
    await markTargetPublished(db, targetRow, draftRow, result.uri, result.postUrl, { platform_post_id: result.uri });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bluesky post failed';
    if (/failed: 401|failed: 403/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Bluesky access was revoked (bad app password). Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message) || /Bluesky text exceeds/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * Mastodon target (cross-posting module): per-instance REST API.
 * Text + media (up to 4 attachments). The instance URL lives in the
 * account metadata — it is a variable, not a constant.
 */
async function processMastodonTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'mastodon', 'Mastodon');
  if (!accountRow) return;
  const accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const instanceUrl = metadataString(accountRow.metadata ?? {}, 'instanceUrl');
  if (!instanceUrl) {
    await markTargetFailed(db, targetRow, draftRow, 'Mastodon instance URL is missing. Reconnect the account on the Cross Posting page and try again.');
    return;
  }
  const fields = targetRow.fields as CrossPostMastodonFields;
  const text = fields.text ?? draftRow.global_caption ?? draftRow.title;
  const mediaUrls = draftRow.post_kind === 'text' || !draftMediaUrl(draftRow) ? [] : [draftMediaUrl(draftRow)!];
  try {
    const result = await publishMastodonPost({
      instanceUrl,
      accessToken,
      text,
      mediaUrls,
      visibility: fields.visibility ?? 'public',
      spoilerText: fields.spoilerText,
    });
    await markTargetPublished(db, targetRow, draftRow, result.statusId, result.postUrl, { platform_post_id: result.statusId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Mastodon post failed';
    if (/failed: 401/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Mastodon access was revoked. Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * Discord target (cross-posting module): incoming webhook. Text +
 * media to one channel. The webhook URL is the credential (stored
 * encrypted, like a password).
 */
async function processDiscordTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'discord', 'Discord');
  if (!accountRow) return;
  const webhookUrl = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const fields = targetRow.fields as CrossPostDiscordFields;
  const text = fields.text ?? draftRow.global_caption ?? draftRow.title;
  const mediaUrl = draftRow.post_kind === 'text' ? null : draftMediaUrl(draftRow);
  const mediaKind = draftRow.post_kind === 'text' ? null : draftRow.post_kind === 'image' ? 'image' : 'video';
  try {
    const result = await publishDiscordPost({ webhookUrl, text, mediaUrl, mediaKind });
    await markTargetPublished(db, targetRow, draftRow, result.messageId, result.postUrl, {
      platform_post_id: result.messageId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Discord post failed';
    if (/failed: 401|failed: 404/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Discord webhook was deleted or revoked. Reconnect it on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * WordPress target (cross-posting module): REST API with an application
 * password. Text + image posts. Video is NOT supported in v1 (the
 * media upload is image-oriented) — a video target fails terminally.
 */
async function processWordPressTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'wordpress', 'WordPress');
  if (!accountRow) return;
  if (draftRow.post_kind === 'video') {
    await markTargetFailed(db, targetRow, draftRow, 'WordPress video posts are not supported yet — post text or images.');
    return;
  }
  const appPassword = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  // The site URL lives in metadata (platform_user_id is
  // "<site>::<userId>" so one WordPress user per site is unique).
  // Fall back to platform_user_id for rows created before metadata
  // carried it.
  const siteUrl = metadataString(accountRow.metadata ?? {}, 'siteUrl') ?? accountRow.platform_user_id;
  const username = metadataString(accountRow.metadata ?? {}, 'username');
  if (!username) {
    await markTargetFailed(db, targetRow, draftRow, 'WordPress username is missing. Reconnect the site on the Cross Posting page and try again.');
    return;
  }
  const fields = targetRow.fields as CrossPostWordPressFields;
  const title = fields.title ?? draftRow.title;
  const content = fields.content ?? draftRow.global_caption ?? '';
  const mediaUrl = draftRow.post_kind === 'image' ? draftMediaUrl(draftRow) : null;
  try {
    const result = await publishWordPressPost({
      siteUrl,
      username,
      appPassword,
      title,
      content,
      status: fields.status ?? 'publish',
      mediaUrl,
      categories: fields.categories,
      tags: fields.tags,
    });
    await markTargetPublished(db, targetRow, draftRow, String(result.postId), result.postUrl, {
      platform_post_id: String(result.postId),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'WordPress post failed';
    if (/failed: 401|failed: 403/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'WordPress access was revoked (bad application password). Reconnect the site on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message) || /WordPress post failed: (missing|title exceeds)/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * TikTok target (cross-posting module, gated): Content Posting API,
 * Direct Post. Two steps — init returns a publish id, then the status
 * is polled (same shape as the Instagram container flow). The publish
 * id is stored in fields._publishId so a retry polls the same publish
 * instead of starting a second one.
 *
 * Gate: app review for the video.publish scope + a Content Posting API
 * audit. Without the audit TikTok forces Direct Posts private and caps
 * the app at 5 creators a day — that is a TikTok-side rule, not an
 * error this code can detect. The access token lasts 24 h and is
 * refreshed from the stored refresh token.
 */
async function processTikTokTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'tiktok', 'TikTok');
  if (!accountRow) return;
  if (draftRow.post_kind !== 'video') {
    await markTargetFailed(db, targetRow, draftRow, 'TikTok only accepts video posts.');
    return;
  }
  if (!env.TIKTOK_CLIENT_KEY || !env.TIKTOK_CLIENT_SECRET) {
    await markTargetFailed(db, targetRow, draftRow, 'TikTok is not configured yet — TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET are missing.');
    return;
  }
  const accessToken = await refreshAccessTokenIfExpired(
    db,
    targetRow,
    draftRow,
    accountRow,
    env,
    async () => {
      const refreshToken = decrypt(accountRow.refresh_token_encrypted!, env.TOKEN_ENCRYPTION_KEY);
      const refreshed = await refreshTikTokAccessToken(refreshToken, env.TIKTOK_CLIENT_KEY!, env.TIKTOK_CLIENT_SECRET!);
      return { accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token ?? null, expiresIn: refreshed.expires_in };
    },
    'TikTok'
  );
  if (!accessToken) return;
  const fields = targetRow.fields as CrossPostTikTokFields;
  const videoUrl = draftMediaUrl(draftRow);
  if (!videoUrl) {
    await markTargetFailed(db, targetRow, draftRow, 'TikTok video is missing.');
    return;
  }
  let publishId = fields._publishId ?? null;
  if (!publishId) {
    try {
      const initiated = await initTikTokVideoPublish({
        accessToken,
        videoUrl,
        title: fields.title ?? draftRow.title,
        privacyLevel: fields.privacyLevel,
        disableDuet: fields.disableDuet ?? false,
        disableStitch: fields.disableStitch ?? false,
        disableComment: fields.disableComment ?? false,
      });
      publishId = initiated.publishId;
      await db
        .from('cross_post_targets')
        .update({ fields: { ...fields, _publishId: publishId } })
        .eq('id', targetRow.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TikTok publish failed';
      if (/failed: 401/.test(message)) {
        await markTargetFailed(db, targetRow, draftRow, 'TikTok access was revoked. Reconnect the account on the Cross Posting page and try again.');
        return;
      }
      if (isTerminalPlatformError(message)) {
        await markTargetFailed(db, targetRow, draftRow, message);
        return;
      }
      throw err;
    }
  }
  let status;
  try {
    status = await getTikTokPublishStatus(publishId, accessToken);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TikTok status check failed';
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
  if (status.status === 'PROCESSING') {
    throw new CrossPostStillProcessing(`TikTok publish ${publishId} is still processing`);
  }
  if (status.status === 'FAILED') {
    await markTargetFailed(
      db,
      targetRow,
      draftRow,
      status.failReason ? `TikTok could not publish this video: ${status.failReason}` : 'TikTok could not publish this video.'
    );
    return;
  }
  // PUBLISH_COMPLETE — TikTok returns no public URL from the status API;
  // the video is live on the creator's profile.
  await markTargetPublished(db, targetRow, draftRow, publishId, null, { platform_post_id: publishId });
}

/**
 * Threads target (cross-posting module, gated): container flow
 * (create → poll → publish), same shape as Instagram. Text, image or
 * video. The API returns no permalink, so the target is marked
 * published without a link.
 *
 * Gate: threads_content_publish needs Meta App Review for Advanced
 * Access. The long-lived token lasts 60 days and is refreshed here.
 */
async function processThreadsTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'threads', 'Threads');
  if (!accountRow) return;
  if (!env.THREADS_CLIENT_ID || !env.THREADS_CLIENT_SECRET) {
    await markTargetFailed(db, targetRow, draftRow, 'Threads is not configured yet — THREADS_CLIENT_ID / THREADS_CLIENT_SECRET are missing.');
    return;
  }
  let accessToken = decrypt(accountRow.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  const tokenExpired = accountRow.token_expires_at
    ? new Date(accountRow.token_expires_at).getTime() <= Date.now()
    : true;
  if (tokenExpired) {
    try {
      const refreshed = await refreshThreadsAccessToken(accessToken);
      accessToken = refreshed.access_token;
      await db
        .from('social_accounts')
        .update({
          access_token_encrypted: encrypt(accessToken, env.TOKEN_ENCRYPTION_KEY),
          token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        })
        .eq('id', accountRow.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Threads token refresh failed';
      if (/failed: (400|401)/.test(message)) {
        await markTargetFailed(db, targetRow, draftRow, 'Threads access was revoked. Reconnect the account on the Cross Posting page and try again.');
        return;
      }
      throw err;
    }
  }
  const fields = targetRow.fields as CrossPostThreadsFields;
  const text = fields.text ?? draftRow.global_caption ?? draftRow.title;
  const mediaUrl = draftRow.post_kind === 'text' ? null : draftMediaUrl(draftRow);
  const mediaKind = draftRow.post_kind === 'text' ? null : draftRow.post_kind === 'image' ? 'image' : 'video';
  let containerId = fields._containerId ?? null;
  if (!containerId) {
    try {
      const created = await createThreadsContainer({
        accessToken,
        userId: accountRow.platform_user_id,
        text,
        mediaUrl,
        mediaKind,
      });
      containerId = created.containerId;
      await db
        .from('cross_post_targets')
        .update({ fields: { ...fields, _containerId: containerId } })
        .eq('id', targetRow.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Threads post failed';
      if (/failed: 401/.test(message)) {
        await markTargetFailed(db, targetRow, draftRow, 'Threads access was revoked. Reconnect the account on the Cross Posting page and try again.');
        return;
      }
      if (isTerminalPlatformError(message)) {
        await markTargetFailed(db, targetRow, draftRow, message);
        return;
      }
      throw err;
    }
  }
  let containerStatus;
  try {
    containerStatus = await getThreadsContainerStatus(containerId, accessToken);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Threads status check failed';
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
  if (containerStatus.status === 'IN_PROGRESS') {
    throw new CrossPostStillProcessing(`Threads container ${containerId} is still processing`);
  }
  if (containerStatus.status === 'ERROR' || containerStatus.status === 'EXPIRED') {
    await markTargetFailed(db, targetRow, draftRow, 'Threads could not process this post. Try again.');
    return;
  }
  if (containerStatus.status === 'PUBLISHED') {
    await markTargetPublished(db, targetRow, draftRow, containerId, null, { platform_post_id: containerId });
    return;
  }
  // FINISHED → publish the container.
  try {
    const published = await publishThreadsContainer(accountRow.platform_user_id, accessToken, containerId);
    await markTargetPublished(db, targetRow, draftRow, published.mediaId, null, { platform_post_id: published.mediaId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Threads publish failed';
    if (/failed: 401/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Threads access was revoked. Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * Pinterest target (cross-posting module, gated): one POST creates the
 * pin. Image or video; a text-only draft fails terminally (a pin
 * needs media). Access token 30 days, rotating refresh token 60 days.
 *
 * Gate: Trial access pins are visible only to their creator — Standard
 * access (demo video) is needed before pins go public.
 */
async function processPinterestTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'pinterest', 'Pinterest');
  if (!accountRow) return;
  if (draftRow.post_kind === 'text') {
    await markTargetFailed(db, targetRow, draftRow, 'Pinterest pins need an image or video.');
    return;
  }
  if (!env.PINTEREST_CLIENT_ID || !env.PINTEREST_CLIENT_SECRET) {
    await markTargetFailed(db, targetRow, draftRow, 'Pinterest is not configured yet — PINTEREST_CLIENT_ID / PINTEREST_CLIENT_SECRET are missing.');
    return;
  }
  const accessToken = await refreshAccessTokenIfExpired(
    db,
    targetRow,
    draftRow,
    accountRow,
    env,
    async () => {
      const refreshToken = decrypt(accountRow.refresh_token_encrypted!, env.TOKEN_ENCRYPTION_KEY);
      const refreshed = await refreshPinterestAccessToken(refreshToken, env.PINTEREST_CLIENT_ID!, env.PINTEREST_CLIENT_SECRET!);
      return { accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token ?? null, expiresIn: refreshed.expires_in };
    },
    'Pinterest'
  );
  if (!accessToken) return;
  const fields = targetRow.fields as CrossPostPinterestFields;
  const mediaUrl = draftMediaUrl(draftRow);
  if (!mediaUrl) {
    await markTargetFailed(db, targetRow, draftRow, 'Pinterest media is missing.');
    return;
  }
  try {
    const result = await publishPinterestPin({
      accessToken,
      boardId: fields.boardId,
      mediaUrl,
      mediaKind: draftRow.post_kind === 'image' ? 'image' : 'video',
      title: fields.title ?? draftRow.title,
      description: fields.description ?? draftRow.global_caption ?? '',
      link: fields.link ?? null,
      altText: fields.altText,
    });
    await markTargetPublished(db, targetRow, draftRow, result.pinId, result.postUrl, { platform_post_id: result.pinId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pinterest pin failed';
    if (/failed: 401/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Pinterest access was revoked. Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    if (isTerminalPlatformError(message)) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}

/**
 * Reddit target (cross-posting module, gated): one POST submits the
 * post. Text, link, image or video. The access token lasts 1 h and is
 * refreshed from the stored refresh token at publish time.
 *
 * Gate: commercial use of the Reddit Data API needs a negotiated
 * contract with Reddit — the free tier is non-commercial only. Reddit
 * also treats identical content across subreddits as spam, so each
 * target names one subreddit and carries its own title.
 */
async function processRedditTarget(
  db: SupabaseClient,
  targetRow: CrossPostTargetRow,
  draftRow: CrossPostDraftRow
): Promise<void> {
  const env = getEnv();
  if (targetRow.status === 'pending') {
    await db.from('cross_post_targets').update({ status: 'processing' }).eq('id', targetRow.id);
  }
  if (targetRow.platform_post_id) {
    await markTargetPublished(db, targetRow, draftRow, targetRow.platform_post_id, targetRow.platform_post_url);
    return;
  }
  const accountRow = await resolveSocialAccount(db, targetRow, draftRow, 'reddit', 'Reddit');
  if (!accountRow) return;
  if (!env.REDDIT_CLIENT_ID || !env.REDDIT_CLIENT_SECRET) {
    await markTargetFailed(db, targetRow, draftRow, 'Reddit is not configured yet — REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET are missing.');
    return;
  }
  const accessToken = await refreshAccessTokenIfExpired(
    db,
    targetRow,
    draftRow,
    accountRow,
    env,
    async () => {
      const refreshToken = decrypt(accountRow.refresh_token_encrypted!, env.TOKEN_ENCRYPTION_KEY);
      const refreshed = await refreshRedditAccessToken(refreshToken, env.REDDIT_CLIENT_ID!, env.REDDIT_CLIENT_SECRET!);
      return { accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token ?? null, expiresIn: refreshed.expires_in };
    },
    'Reddit'
  );
  if (!accessToken) return;
  const fields = targetRow.fields as CrossPostRedditFields;
  const kind = fields.kind ?? (draftRow.post_kind === 'text' ? 'self' : draftRow.post_kind === 'image' ? 'image' : 'video');
  const url = kind === 'self' ? undefined : fields.url ?? draftMediaUrl(draftRow) ?? undefined;
  const text = kind === 'self' ? fields.text ?? draftRow.global_caption ?? '' : undefined;
  try {
    const result = await publishRedditPost({
      accessToken,
      subreddit: fields.subreddit,
      title: fields.title ?? draftRow.title,
      kind,
      text,
      url,
      flairId: fields.flairId ?? null,
      flairText: fields.flairText ?? null,
      nsfw: fields.nsfw ?? false,
      spoiler: fields.spoiler ?? false,
    });
    await markTargetPublished(db, targetRow, draftRow, result.postId, result.postUrl, { platform_post_id: result.postId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Reddit submit failed';
    if (/failed: 401/.test(message)) {
      await markTargetFailed(db, targetRow, draftRow, 'Reddit access was revoked. Reconnect the account on the Cross Posting page and try again.');
      return;
    }
    // Reddit API rejections (json.errors) carry no HTTP status — any
    // submit failure that is not a rate limit or a server error is
    // terminal (bad subreddit, bad flair, spam filter, ...).
    if (isTerminalPlatformError(message) || (/Reddit submit failed:/.test(message) && !/429|500|502|503|504/.test(message))) {
      await markTargetFailed(db, targetRow, draftRow, message);
      return;
    }
    throw err;
  }
}
