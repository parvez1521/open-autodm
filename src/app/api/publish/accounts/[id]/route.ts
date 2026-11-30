/**
 * DELETE /api/publish/accounts/[id] — disconnect a social account.
 *
 * Soft-disconnect: the row is kept (is_active = false) and its tokens
 * stay encrypted in place, so reconnecting the same account restores
 * it instead of creating a duplicate. The processor refuses to
 * publish through an inactive account, and queued jobs for it fail
 * closed with a "reconnect" message — nothing is ever posted through
 * a disconnected account. The row is never hard-deleted, so the
 * publishing history (attempts, published URLs) keeps its reference.
 *
 * P1-8: disconnecting with scheduled/pending drafts used to leave
 * their jobs queued to fail days later, silently. Now the first
 * DELETE only lists the affected drafts (409 has_scheduled_posts,
 * nothing is disconnected); the caller confirms with
 * ?confirm=true (disconnect anyway, jobs fail closed at publish time)
 * or ?confirm=true&cancelScheduled=true (cancel the affected drafts
 * first, then disconnect).
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';
import type { CrossPostDraftRow, CrossPostTargetRow, JobQueueRow, SocialAccountRow } from '@/lib/types';
import type { SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-accounts-disconnect');

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  // P1-6: disconnecting an account needs owner/admin in workspace mode.
  const gate = await requirePublishAccountRole(request, user.id);
  if (gate) return gate;
  const { id } = await params;
  const db = createServiceClient();

  const { data: account, error: lookupError } = await db
    .from('social_accounts')
    .select('id, platform, display_name, is_active')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle<Pick<SocialAccountRow, 'id' | 'platform' | 'display_name' | 'is_active'>>();
  if (lookupError || !account) {
    return Response.json({ error: 'Account not found' }, { status: 404 });
  }
  if (!account.is_active) {
    return Response.json({ disconnected: true, alreadyDisconnected: true });
  }

  // P1-8: find scheduled/pending drafts that would strand on this
  // account — pending/processing targets on a scheduled, publishing
  // or draft post. Without ?confirm=true this only reports them
  // (409); nothing is disconnected yet.
  const url = new URL(request.url);
  const confirm = url.searchParams.get('confirm') === 'true';
  const cancelScheduled = url.searchParams.get('cancelScheduled') === 'true';
  const affected = await findAffectedDrafts(db, account.id);
  if (affected.length > 0 && !confirm) {
    return Response.json(
      {
        error: 'has_scheduled_posts',
        message: `${affected.length} scheduled post${affected.length === 1 ? '' : 's'} use${affected.length === 1 ? 's' : ''} this account and would fail when their time comes. Disconnect anyway, or cancel them first.`,
        affectedDrafts: affected,
      },
      { status: 409 }
    );
  }
  let cancelledDrafts: string[] = [];
  if (confirm && cancelScheduled && affected.length > 0) {
    cancelledDrafts = await cancelAffectedDrafts(db, account.id, affected);
  }

  const { error } = await db
    .from('social_accounts')
    .update({ is_active: false, last_error: null, updated_at: new Date().toISOString() })
    .eq('id', account.id);
  if (error) {
    logger.error({ err: error, userId: user.id, accountId: account.id }, 'Failed to disconnect social account');
    return Response.json({ error: 'Failed to disconnect this account.' }, { status: 500 });
  }
  return Response.json({
    disconnected: true,
    platform: account.platform,
    displayName: account.display_name,
    affectedDrafts: affected,
    cancelledDrafts,
  });
}

interface AffectedDraft {
  draftId: string;
  title: string;
  status: string;
  scheduledAt: string | null;
}

/** Drafts with a pending/processing target on this account that are still waiting to publish. */
async function findAffectedDrafts(db: SupabaseClient, accountId: string): Promise<AffectedDraft[]> {
  const { data: targets, error } = await db
    .from('cross_post_targets')
    .select('draft_id')
    .eq('social_account_id', accountId)
    .in('status', ['pending', 'processing']);
  if (error || !targets) return [];
  const draftIds = [...new Set((targets as { draft_id: string }[]).map((t) => t.draft_id))];
  if (draftIds.length === 0) return [];
  const { data: drafts, error: draftError } = await db
    .from('cross_post_drafts')
    .select('id, title, status, scheduled_at')
    .in('id', draftIds)
    .in('status', ['scheduled', 'publishing', 'draft']);
  if (draftError || !drafts) return [];
  return (drafts as CrossPostDraftRow[]).map((d) => ({
    draftId: d.id,
    title: d.title,
    status: d.status,
    scheduledAt: d.scheduled_at,
  }));
}

/**
 * Cancels the affected drafts. A draft whose every target belongs to
 * this account is removed entirely (draft + targets + pending jobs);
 * a mixed draft only loses this account's targets and their jobs,
 * so the other platforms still publish.
 */
async function cancelAffectedDrafts(
  db: SupabaseClient,
  accountId: string,
  affected: AffectedDraft[]
): Promise<string[]> {
  const cancelled: string[] = [];
  for (const draft of affected) {
    const { data: targets } = await db
      .from('cross_post_targets')
      .select('*')
      .eq('draft_id', draft.draftId);
    const rows = (targets ?? []) as CrossPostTargetRow[];
    const ownTargets = rows.filter((t) => t.social_account_id === accountId);
    const ownIds = new Set(ownTargets.map((t) => t.id));
    // Delete this account's pending jobs for its targets.
    const { data: jobs } = await db
      .from('job_queue')
      .select('*')
      .eq('job_type', 'cross_post')
      .eq('status', 'pending');
    const ownJobs = ((jobs ?? []) as JobQueueRow[]).filter(
      (j) =>
        j.payload &&
        typeof j.payload === 'object' &&
        ownIds.has((j.payload as { targetId?: unknown }).targetId as string)
    );
    for (const job of ownJobs) {
      await db.from('job_queue').delete().eq('id', job.id);
    }
    if (rows.length > 0 && rows.every((t) => t.social_account_id === accountId)) {
      for (const t of rows) {
        await db.from('cross_post_targets').delete().eq('id', t.id);
      }
      await db.from('cross_post_drafts').delete().eq('id', draft.draftId);
      cancelled.push(draft.draftId);
    } else {
      for (const t of ownTargets) {
        await db.from('cross_post_targets').delete().eq('id', t.id);
      }
    }
  }
  return cancelled;
}
