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
import { AccountOnPause } from '@/lib/automation/processJob';
import { AccountPausedMetaError, NonRetryableMetaError } from '@/lib/instagram/errors';
import { pauseFacebookPage } from '@/lib/automation/processFacebookJob';
import { facebookVideoUrl, getFacebookVideoStatus, uploadFacebookVideo } from '@/lib/facebook/publish';
import { buildFacebookDescription, crossPostPublicUrl } from '@/lib/publish/fields';
import type {
  CrossPostDraftRow,
  CrossPostFacebookFields,
  CrossPostJobPayload,
  CrossPostTargetRow,
  FacebookPageRow,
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

  // P0 only publishes to Facebook. A later platform reusing this
  // processor would branch here; an unknown platform fails closed.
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
