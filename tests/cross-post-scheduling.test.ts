/**
 * Cross-posting module scheduling tests: a scheduled post's jobs
 * wait in job_queue until their time arrives. The claim RPC only
 * picks run_after <= NOW(), so the enqueue side is what this file
 * pins: run_after is set exactly when a scheduled time is given,
 * and never for an immediate publish.
 */

import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { crossPostDedupeKey, enqueueCrossPostTarget } from '../src/lib/publish/queue';

function capturingInsertDb(): { db: SupabaseClient; inserts: Record<string, unknown>[] } {
  const inserts: Record<string, unknown>[] = [];
  const db = {
    from: () => ({
      insert: (payload: Record<string, unknown>) => {
        inserts.push(payload);
        return {
          select: () => ({ maybeSingle: async () => ({ data: { id: 'job-1' }, error: null }) }),
        };
      },
    }),
  } as unknown as SupabaseClient;
  return { db, inserts };
}

describe('enqueueCrossPostTarget — scheduling', () => {
  it('sets run_after when a scheduled time is given', async () => {
    const { db, inserts } = capturingInsertDb();
    const runAfter = new Date('2026-12-01T10:00:00.000Z');
    const jobId = await enqueueCrossPostTarget(
      db,
      { id: 'target-1', draft_id: 'draft-1', attempts: 0 },
      null,
      runAfter
    );
    expect(jobId).toBe('job-1');
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toMatchObject({
      job_type: 'cross_post',
      dedupe_key: crossPostDedupeKey('target-1', 0),
      run_after: '2026-12-01T10:00:00.000Z',
    });
    expect(inserts[0]?.payload).toMatchObject({ kind: 'cross_post', targetId: 'target-1', draftId: 'draft-1' });
  });

  it('omits run_after for an immediate publish', async () => {
    const { db, inserts } = capturingInsertDb();
    await enqueueCrossPostTarget(db, { id: 'target-1', draft_id: 'draft-1', attempts: 0 }, null);
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).not.toHaveProperty('run_after');
  });

  it('omits run_after when runAfter is null', async () => {
    const { db, inserts } = capturingInsertDb();
    await enqueueCrossPostTarget(db, { id: 'target-1', draft_id: 'draft-1', attempts: 0 }, null, null);
    expect(inserts[0]).not.toHaveProperty('run_after');
  });

  it('a retry gets a fresh dedupe key per attempt', () => {
    expect(crossPostDedupeKey('target-1', 0)).toBe('cross-post:target-1:0');
    expect(crossPostDedupeKey('target-1', 1)).toBe('cross-post:target-1:1');
    expect(crossPostDedupeKey('target-1', 2)).toBe('cross-post:target-1:2');
  });
});
