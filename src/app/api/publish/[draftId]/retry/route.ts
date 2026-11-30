/**
 * POST /api/publish/[draftId]/retry — re-enqueue the draft's failed
 * targets. Only failed targets are retried; published ones are never
 * re-posted (a retry must not duplicate a live video). Each retry
 * bumps the target's attempts first, so the new job gets a fresh
 * dedupe key (cross-post:{targetId}:{attempts}).
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import { enqueueCrossPostTarget } from '@/lib/publish/queue';
import type { CrossPostDraftRow, CrossPostTargetRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-retry');

export async function POST(
  request: Request,
  { params }: { params: Promise<{ draftId: string }> }
): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { draftId } = await params;
  const db = createServiceClient();

  const { data: draft, error: draftError } = await db
    .from('cross_post_drafts')
    .select('*')
    .eq('id', draftId)
    .eq('user_id', user.id)
    .maybeSingle<CrossPostDraftRow>();
  if (draftError || !draft) {
    return Response.json({ error: 'Post not found' }, { status: 404 });
  }

  const { data: failedTargets, error: targetsError } = await db
    .from('cross_post_targets')
    .select('*')
    .eq('draft_id', draft.id)
    .eq('status', 'failed');
  if (targetsError) {
    logger.error({ err: targetsError, userId: user.id, draftId: draft.id }, 'Failed to list failed targets');
    return Response.json({ error: 'Failed to retry' }, { status: 500 });
  }
  const targets = (failedTargets ?? []) as CrossPostTargetRow[];
  if (targets.length === 0) {
    return Response.json({ error: 'Nothing to retry — no failed platform.' }, { status: 400 });
  }

  // The video may have been cleaned up (7-day auto-delete) — a retry
  // without the file can never succeed, so refuse it plainly instead
  // of queueing a job that fails on the missing file. Text posts carry
  // no file, so the check does not apply to them.
  if (draft.post_kind !== 'text' && new Date(draft.delete_after).getTime() <= Date.now()) {
    return Response.json(
      { error: 'This video was deleted after 7 days. Upload it again to publish.' },
      { status: 410 }
    );
  }

  let retried = 0;
  const failures: string[] = [];
  for (const target of targets) {
    const attempts = target.attempts + 1;
    const { error: resetError } = await db
      .from('cross_post_targets')
      .update({ status: 'pending', error_message: null, attempts })
      .eq('id', target.id);
    if (resetError) {
      failures.push(target.platform);
      continue;
    }
    const jobId = await enqueueCrossPostTarget(
      db,
      { ...target, attempts },
      draft.workspace_id
    );
    if (!jobId) {
      failures.push(target.platform);
      await db
        .from('cross_post_targets')
        .update({ status: 'failed', attempts: target.attempts })
        .eq('id', target.id);
      continue;
    }
    retried += 1;
  }

  if (retried > 0) {
    await db.from('cross_post_drafts').update({ status: 'publishing' }).eq('id', draft.id);
  }
  if (retried === 0) {
    logger.error({ userId: user.id, draftId: draft.id }, 'Cross-post retry failed to enqueue any job');
    return Response.json({ error: 'Failed to queue the retry. Try again.' }, { status: 500 });
  }
  return Response.json({ retried, failedToQueue: failures });
}
