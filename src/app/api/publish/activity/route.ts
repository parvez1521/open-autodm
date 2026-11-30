/**
 * GET /api/publish/activity — publishing logs for the Publishing
 * Activity tab: every cross-post attempt (published / failed /
 * skipped), newest first, with the platform, the post title and the
 * stored API response / error. This is the read side of the
 * cross_post_attempts table the processor writes on every publish.
 * Filter with ?status=published|failed|skipped and ?platform=,
 * page with ?limit= (default 50, max 100) and ?offset=.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import type { CrossPostAttemptRow, CrossPostDraftRow, CrossPostTargetRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-activity');

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get('status');
  const platformFilter = url.searchParams.get('platform');
  const limitRaw = Number(url.searchParams.get('limit') ?? '50');
  const offsetRaw = Number(url.searchParams.get('offset') ?? '0');
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 50;
  const offset = Number.isFinite(offsetRaw) ? Math.max(Math.floor(offsetRaw), 0) : 0;

  // Scope to the caller's drafts first — attempts carry no user_id
  // of their own, so the draft set is the ownership boundary.
  const { data: drafts, error: draftsError } = await db
    .from('cross_post_drafts')
    .select('id, title')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200);
  if (draftsError) {
    logger.error({ err: draftsError, userId: user.id }, 'Failed to list drafts for activity');
    return Response.json({ error: 'Failed to load activity' }, { status: 500 });
  }
  const draftRows = (drafts ?? []) as Pick<CrossPostDraftRow, 'id' | 'title'>[];
  if (draftRows.length === 0) return Response.json({ activity: [] });
  const draftIds = draftRows.map((d) => d.id);
  const titleByDraft = new Map(draftRows.map((d) => [d.id, d.title]));

  const { data: targets, error: targetsError } = await db
    .from('cross_post_targets')
    .select('id, draft_id, platform')
    .in('draft_id', draftIds);
  if (targetsError) {
    logger.error({ err: targetsError, userId: user.id }, 'Failed to list targets for activity');
    return Response.json({ error: 'Failed to load activity' }, { status: 500 });
  }
  const targetRows = (targets ?? []) as Pick<CrossPostTargetRow, 'id' | 'draft_id' | 'platform'>[];
  if (targetRows.length === 0) return Response.json({ activity: [] });
  const targetById = new Map(targetRows.map((t) => [t.id, t]));
  const targetIds = targetRows.filter((t) => !platformFilter || t.platform === platformFilter).map((t) => t.id);
  if (targetIds.length === 0) return Response.json({ activity: [] });

  let query = db
    .from('cross_post_attempts')
    .select('*')
    .in('target_id', targetIds)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  // The attempts table records `outcome` ('published' | 'failed') —
  // there is no `status` column and no 'skipped' outcome is ever
  // stored, so a ?status=skipped filter returns an empty list
  // (with a note) instead of erroring on an unknown column.
  if (statusFilter === 'published' || statusFilter === 'failed') {
    query = query.eq('outcome', statusFilter);
  } else if (statusFilter === 'skipped') {
    return Response.json({
      activity: [],
      note: 'Skipped outcomes are not recorded — attempts are only published or failed.',
    });
  }

  const { data: attempts, error } = await query;
  if (error) {
    logger.error({ err: error, userId: user.id }, 'Failed to list cross-post attempts');
    return Response.json({ error: 'Failed to load activity' }, { status: 500 });
  }
  const activity = ((attempts ?? []) as CrossPostAttemptRow[]).map((attempt) => {
    const target = targetById.get(attempt.target_id);
    return {
      ...attempt,
      platform: target?.platform ?? null,
      draftId: target?.draft_id ?? null,
      draftTitle: target ? (titleByDraft.get(target.draft_id) ?? null) : null,
    };
  });
  return Response.json({ activity });
}
