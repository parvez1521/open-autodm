/**
 * POST /api/publish/[draftId]/publish-now — publish a scheduled
 * draft immediately instead of waiting for its scheduled time.
 *
 * Scheduled drafts already have their jobs in job_queue with
 * run_after = scheduled_at. Publish-now moves those jobs' run_after
 * to now (the next per-minute drain claims them) and flips the draft
 * to 'publishing' — no new jobs are created, so nothing can publish
 * twice. Targets that already published or failed are left alone
 * (failed ones use the retry endpoint).
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import type { CrossPostDraftRow, CrossPostTargetRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-publish-now');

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
  if (draft.status !== 'scheduled') {
    return Response.json({ error: `Only a scheduled post can be published now (this one is ${draft.status}).` }, { status: 400 });
  }

  const { data: targets, error: targetsError } = await db
    .from('cross_post_targets')
    .select('*')
    .eq('draft_id', draft.id)
    .eq('status', 'pending');
  if (targetsError) {
    logger.error({ err: targetsError, userId: user.id, draftId: draft.id }, 'Failed to list queued targets');
    return Response.json({ error: 'Failed to publish now' }, { status: 500 });
  }
  // Targets are 'pending' until the drain claims them — there is no
  // 'queued' target status (that is the job_queue row's status).
  const queued = (targets ?? []) as CrossPostTargetRow[];
  if (queued.length === 0) {
    return Response.json({ error: 'Nothing waiting to publish — no platform is still queued.' }, { status: 400 });
  }

  // Move this draft's queued jobs to now. The payload filter scopes
  // the update to this draft's jobs only (job_queue payload carries
  // draftId); the next drain claims them within a minute.
  const { data: moved, error: moveError } = await db
    .from('job_queue')
    .update({ run_after: new Date().toISOString() })
    .eq('job_type', 'cross_post')
    .eq('status', 'queued')
    .eq('payload->>draftId', draft.id)
    .select('id');
  if (moveError) {
    logger.error({ err: moveError, userId: user.id, draftId: draft.id }, 'Failed to move scheduled jobs to now');
    return Response.json({ error: 'Failed to publish now' }, { status: 500 });
  }

  const { error: draftUpdateError } = await db
    .from('cross_post_drafts')
    .update({ status: 'publishing', scheduled_at: null, updated_at: new Date().toISOString() })
    .eq('id', draft.id);
  if (draftUpdateError) {
    logger.error({ err: draftUpdateError, userId: user.id, draftId: draft.id }, 'Failed to flip scheduled draft to publishing');
    return Response.json({ error: 'Failed to publish now' }, { status: 500 });
  }

  return Response.json({
    publishedNow: true,
    queuedTargets: queued.length,
    jobsMoved: (moved ?? []).length,
  });
}
