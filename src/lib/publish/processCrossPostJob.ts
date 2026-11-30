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
import { decrypt } from '@/lib/crypto';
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
import { buildFacebookDescription, buildInstagramCaption, crossPostPublicUrl } from '@/lib/publish/fields';
import type {
  CrossPostDraftRow,
  CrossPostFacebookFields,
  CrossPostInstagramFields,
  CrossPostJobPayload,
  CrossPostTargetRow,
  FacebookPageRow,
  InstagramAccountRow,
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
