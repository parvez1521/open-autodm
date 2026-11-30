/**
 * PATCH /api/publish/[draftId] — edit a scheduled (or draft) post:
 * title / shared caption, and/or reschedule scheduled_at (pending
 * jobs' run_after moves with it).
 * DELETE /api/publish/[draftId] — cancel a scheduled (or draft) post:
 * removes the draft, deletes its pending jobs, deletes its targets.
 *
 * Only drafts in 'scheduled' or 'draft' status can be edited or
 * cancelled — once a post is publishing/published its targets are
 * already live or in flight. (P0-7 fix 2026-12-01.)
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CrossPostDraftRow, CrossPostTargetRow, JobQueueRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-draft');
const MAX_SCHEDULE_AHEAD_MS = 30 * 24 * 60 * 60 * 1000;

const EDITABLE_STATUSES: CrossPostDraftRow['status'][] = ['scheduled', 'draft'];

async function loadOwnedDraft(
  db: SupabaseClient,
  userId: string,
  draftId: string
): Promise<CrossPostDraftRow | null> {
  const { data, error } = await db
    .from('cross_post_drafts')
    .select('*')
    .eq('id', draftId)
    .eq('user_id', userId)
    .maybeSingle<CrossPostDraftRow>();
  if (error || !data) return null;
  return data;
}

/** Pending cross-post jobs belonging to this draft (run_after moves on reschedule). */
async function loadPendingJobsForDraft(
  db: SupabaseClient,
  draftId: string
): Promise<JobQueueRow[]> {
  const { data, error } = await db
    .from('job_queue')
    .select('*')
    .eq('job_type', 'cross_post')
    .eq('status', 'pending');
  if (error || !data) return [];
  return (data as JobQueueRow[]).filter(
    (job) =>
      job.payload &&
      typeof job.payload === 'object' &&
      (job.payload as { draftId?: unknown }).draftId === draftId
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ draftId: string }> }
): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { draftId } = await params;
  const db = createServiceClient();

  const draft = await loadOwnedDraft(db, user.id, draftId);
  if (!draft) return Response.json({ error: 'Post not found' }, { status: 404 });
  if (!EDITABLE_STATUSES.includes(draft.status)) {
    return Response.json(
      { error: `Only scheduled or draft posts can be edited (this one is ${draft.status}).` },
      { status: 409 }
    );
  }

  let body: { title?: unknown; globalCaption?: unknown; scheduledAt?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.title === 'string' && body.title.trim() !== '') {
    updates['title'] = body.title.trim();
  }
  if (typeof body.globalCaption === 'string') {
    updates['global_caption'] = body.globalCaption;
  }
  let newScheduledAt: Date | null = null;
  let rescheduling = false;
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
    newScheduledAt = parsed;
    rescheduling = true;
    updates['scheduled_at'] = parsed.toISOString();
    updates['status'] = 'scheduled';
  }
  if (Object.keys(updates).length === 0) {
    return Response.json({ error: 'Nothing to update.' }, { status: 400 });
  }
  updates['updated_at'] = new Date().toISOString();

  const { data: updated, error: updateError } = await db
    .from('cross_post_drafts')
    .update(updates)
    .eq('id', draft.id)
    .select('*')
    .maybeSingle<CrossPostDraftRow>();
  if (updateError || !updated) {
    logger.error({ err: updateError, userId: user.id, draftId: draft.id }, 'Failed to update cross-post draft');
    return Response.json({ error: 'Failed to update post' }, { status: 500 });
  }

  // Reschedule: move every pending job's run_after to the new time so
  // the drain only claims the targets once the new time arrives.
  let jobsMoved = 0;
  if (rescheduling && newScheduledAt) {
    const jobs = await loadPendingJobsForDraft(db, draft.id);
    for (const job of jobs) {
      const { error: jobError } = await db
        .from('job_queue')
        .update({ run_after: newScheduledAt.toISOString() })
        .eq('id', job.id);
      if (!jobError) jobsMoved += 1;
    }
    if (jobsMoved !== jobs.length) {
      logger.error(
        { userId: user.id, draftId: draft.id, moved: jobsMoved, total: jobs.length },
        'Some pending jobs could not be rescheduled'
      );
    }
  }

  return Response.json({ draft: updated, jobsMoved });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ draftId: string }> }
): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { draftId } = await params;
  const db = createServiceClient();

  const draft = await loadOwnedDraft(db, user.id, draftId);
  if (!draft) return Response.json({ error: 'Post not found' }, { status: 404 });
  if (!EDITABLE_STATUSES.includes(draft.status)) {
    return Response.json(
      { error: `Only scheduled or draft posts can be cancelled (this one is ${draft.status}).` },
      { status: 409 }
    );
  }

  // Refuse while anything is in flight — a claimed job could publish
  // after the rows are gone. Scheduled/draft posts should have only
  // pending targets, but check rather than assume.
  const { data: targets, error: targetsError } = await db
    .from('cross_post_targets')
    .select('*')
    .eq('draft_id', draft.id);
  if (targetsError) {
    logger.error({ err: targetsError, userId: user.id, draftId: draft.id }, 'Failed to list cross-post targets');
    return Response.json({ error: 'Failed to cancel post' }, { status: 500 });
  }
  const targetRows = (targets ?? []) as CrossPostTargetRow[];
  if (targetRows.some((t) => t.status === 'processing')) {
    return Response.json({ error: 'This post is publishing right now and cannot be cancelled.' }, { status: 409 });
  }

  const jobs = await loadPendingJobsForDraft(db, draft.id);
  for (const job of jobs) {
    await db.from('job_queue').delete().eq('id', job.id);
  }
  const { error: deleteTargetsError } = await db
    .from('cross_post_targets')
    .delete()
    .eq('draft_id', draft.id);
  if (deleteTargetsError) {
    logger.error({ err: deleteTargetsError, userId: user.id, draftId: draft.id }, 'Failed to delete cross-post targets');
    return Response.json({ error: 'Failed to cancel post' }, { status: 500 });
  }
  const { error: deleteDraftError } = await db
    .from('cross_post_drafts')
    .delete()
    .eq('id', draft.id);
  if (deleteDraftError) {
    logger.error({ err: deleteDraftError, userId: user.id, draftId: draft.id }, 'Failed to delete cross-post draft');
    return Response.json({ error: 'Failed to cancel post' }, { status: 500 });
  }

  logger.info({ userId: user.id, draftId: draft.id, jobsCancelled: jobs.length }, 'Cross-post draft cancelled');
  return Response.json({ cancelled: true, jobsCancelled: jobs.length });
}
