/**
 * Cross-post job enqueue (Publish, P0 2026-11-30).
 *
 * Deliberately separate from lib/automation/queue.ts enqueueJob: that
 * helper derives the workspace from an automation account row
 * (instagram_accounts / facebook_pages by instagramAccountId), which
 * a cross-post target does not carry. The Publish API route already
 * verified the Page belongs to the caller, so the workspace is passed
 * in explicitly and the processor re-verifies it from the Page
 * binding before any send (same P18 rule, different entry point).
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import type { CrossPostJobPayload } from '@/lib/types';

const logger = createLogger('publish-queue');

/** Dedupe key: one job per target per attempt. Retries bump attempts first. */
export function crossPostDedupeKey(targetId: string, attempts: number): string {
  return `cross-post:${targetId}:${attempts}`;
}

export async function enqueueCrossPostTarget(
  db: SupabaseClient,
  target: { id: string; draft_id: string; attempts: number },
  workspaceId: string | null,
  runAfter?: Date | null
): Promise<string | null> {
  const payload: CrossPostJobPayload = {
    kind: 'cross_post',
    targetId: target.id,
    draftId: target.draft_id,
    ...(workspaceId ? { workspaceId } : {}),
  };
  const insertData: Record<string, unknown> = {
    job_type: 'cross_post',
    payload,
    dedupe_key: crossPostDedupeKey(target.id, target.attempts),
  };
  if (workspaceId) insertData.workspace_id = workspaceId;
  // Scheduling (cross-posting module): a job enqueued with a future
  // run_after is only claimed by the drain once that time arrives
  // (claim_due_jobs picks run_after <= NOW()), so a scheduled post
  // waits in the queue instead of publishing immediately.
  if (runAfter) insertData.run_after = runAfter.toISOString();

  const { data, error } = await db
    .from('job_queue')
    .insert(insertData)
    .select('id')
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      logger.info({ dedupeKey: insertData.dedupe_key }, 'Cross-post job already exists - duplicate ignored');
      return null;
    }
    logger.error({ err: error, targetId: target.id }, 'Failed to enqueue cross-post job');
    debugLog('facebook', 'error', 'cross_post_enqueue_error', 'error',
      `cross_post job enqueue failed: ${error.message}`, { targetId: target.id });
    return null;
  }
  return (data?.id as string) ?? null;
}
