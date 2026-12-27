import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { processWebhookPayload } from '@/lib/automation/processWebhook';
import { enqueueJob, enqueueJobs } from '@/lib/automation/queue';
import type { AutomationType, MetaWebhookBody, MetaWebhookChange, MetaWebhookMessaging } from '@/lib/types';

interface MockAccount {
  id: string;
  instagram_user_id: string;
  is_active: boolean;
}

interface MockAutomation {
  id: string;
  instagram_account_id: string;
  type: AutomationType;
  post_id: string | null;
  keywords: string[] | null;
  is_active: boolean;
}

interface MockSession {
  id: string;
  automation_id: string;
  completed: boolean;
  expires_at: string;
}

interface StoredJobRow {
  id: string;
  job_type: 'auto_dm' | 'follow_up';
  payload: unknown;
  dedupe_key: string;
}

interface MockDbOptions {
  accounts?: MockAccount[];
  automations?: MockAutomation[];
  sessions?: MockSession[];
  existingJobs?: StoredJobRow[];
  failAutomationsQuery?: boolean;
  failSessionQuery?: boolean;
  failJobUpsertOnCall?: number;
}

interface QueryCounts {
  instagram_accounts: number;
  automations: number;
  automation_sessions: number;
  job_queue_upsert: number;
  job_queue_insert: number;
}

function createMockSupabase(options: MockDbOptions = {}) {
  const accounts = options.accounts ?? [];
  const automations = options.automations ?? [];
  const sessions = options.sessions ?? [];
  const jobStore = new Map<string, StoredJobRow>();
  for (const existing of options.existingJobs ?? []) {
    jobStore.set(existing.dedupe_key, existing);
  }

  let jobSeq = 1;
  const counts: QueryCounts = {
    instagram_accounts: 0,
    automations: 0,
    automation_sessions: 0,
    job_queue_upsert: 0,
    job_queue_insert: 0,
  };
  const upsertBatches: Array<{
    rows: Array<{ job_type: string; payload: unknown; dedupe_key: string }>;
    opts?: { onConflict?: string; ignoreDuplicates?: boolean };
  }> = [];

  const client = {
    from(table: string) {
      if (table === 'instagram_accounts') {
        const filters: Record<string, unknown> = {};
        const builder = {
          select() {
            return builder;
          },
          eq(col: string, val: unknown) {
            filters[col] = val;
            return builder;
          },
          async single() {
            counts.instagram_accounts += 1;
            const match = accounts.find(
              (a) =>
                a.instagram_user_id === filters.instagram_user_id &&
                a.is_active === filters.is_active
            );
            if (!match) {
              return { data: null, error: { message: 'Not found' } };
            }
            return { data: { id: match.id, instagram_user_id: match.instagram_user_id }, error: null };
          },
        };
        return builder;
      }

      if (table === 'automations') {
        const filters: Record<string, unknown> = {};
        const execute = async () => {
          counts.automations += 1;
          if (options.failAutomationsQuery) {
            return { data: null, error: { message: 'automations DB error' } };
          }
          const matched = automations.filter((a) => {
            if (filters.instagram_account_id !== undefined && a.instagram_account_id !== filters.instagram_account_id) {
              return false;
            }
            if (filters.is_active !== undefined && a.is_active !== filters.is_active) {
              return false;
            }
            if (filters.type !== undefined && a.type !== filters.type) {
              return false;
            }
            return true;
          });
          return { data: matched, error: null };
        };

        const builder = {
          select() {
            return builder;
          },
          eq(col: string, val: unknown) {
            filters[col] = val;
            return builder;
          },
          then(
            onFulfilled?: (value: unknown) => unknown,
            onRejected?: (reason: unknown) => unknown
          ) {
            return execute().then(onFulfilled, onRejected);
          },
        };
        return builder;
      }

      if (table === 'automation_sessions') {
        const filters: Record<string, unknown> = {};
        const builder = {
          select() {
            return builder;
          },
          eq(col: string, val: unknown) {
            filters[col] = val;
            return builder;
          },
          async maybeSingle() {
            counts.automation_sessions += 1;
            if (options.failSessionQuery) {
              return { data: null, error: { message: 'session DB error' } };
            }
            const match = sessions.find((s) => s.id === filters.id) ?? null;
            return { data: match, error: null };
          },
        };
        return builder;
      }

      if (table === 'job_queue') {
        return {
          insert() {
            counts.job_queue_insert += 1;
            throw new Error('Unexpected single-row job_queue.insert() call; expected batch upsert()');
          },
          upsert(
            rows: Array<{ job_type: 'auto_dm' | 'follow_up'; payload: unknown; dedupe_key: string }>,
            opts?: { onConflict?: string; ignoreDuplicates?: boolean }
          ) {
            return {
              async select() {
                counts.job_queue_upsert += 1;
                upsertBatches.push({ rows, opts });

                if (options.failJobUpsertOnCall === counts.job_queue_upsert) {
                  return { data: null, error: { message: 'job_queue write failed' } };
                }

                const inserted: Array<{ id: string; dedupe_key: string }> = [];
                for (const row of rows) {
                  if (opts?.ignoreDuplicates && jobStore.has(row.dedupe_key)) {
                    continue;
                  }
                  const stored: StoredJobRow = {
                    id: `job-${jobSeq++}`,
                    job_type: row.job_type,
                    payload: row.payload,
                    dedupe_key: row.dedupe_key,
                  };
                  jobStore.set(row.dedupe_key, stored);
                  inserted.push({ id: stored.id, dedupe_key: stored.dedupe_key });
                }
                return { data: inserted, error: null };
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table queried in mock: ${table}`);
    },
  };

  return {
    db: client as unknown as SupabaseClient,
    counts,
    jobStore,
    upsertBatches,
  };
}

const noopDebugLog = () => {};

describe('processWebhookPayload batching and hoisting', () => {
  it('executes 1 account query, 1 automations query, and 1 job_queue batch upsert for 25 comments matching 2 automations each', async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-1', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: 'post-1', keywords: ['link'], is_active: true },
        { id: 'auto-2', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['*ANY*'], is_active: true },
        { id: 'auto-3', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: 'other-post', keywords: ['link'], is_active: true },
      ],
    });

    const changes: MetaWebhookChange[] = Array.from({ length: 25 }, (_, i) => ({
      field: 'comments',
      value: {
        id: `comment-${i + 1}`,
        text: 'Send me the link please!',
        from: { id: `user-${i + 1}`, username: `commenter_${i + 1}` },
        media: { id: 'post-1' },
        timestamp: nowSec,
      },
    }));

    const contactCalls: Array<Record<string, unknown>> = [];
    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [{ id: 'ig-100', time: nowSec, changes }],
    };

    const enqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: (params) => {
        contactCalls.push(params);
      },
    });

    assert.equal(enqueued, 50);
    assert.equal(mock.counts.instagram_accounts, 1);
    assert.equal(mock.counts.automations, 1);
    assert.equal(mock.counts.job_queue_upsert, 1);
    assert.equal(mock.counts.job_queue_insert, 0);
    assert.equal(mock.upsertBatches[0]?.rows.length, 50);
    assert.deepEqual(mock.upsertBatches[0]?.opts, {
      onConflict: 'dedupe_key',
      ignoreDuplicates: true,
    });
    assert.equal(mock.jobStore.size, 50);
    assert.equal(contactCalls.length, 25);
    assert.equal(contactCalls[0]?.automationId, 'auto-1');
    assert.equal(contactCalls[0]?.triggerType, 'comment');
  });

  it('fetches automations once for mixed comments, DMs, and story replies and routes strictly by type', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-comment', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['info'], is_active: true },
        { id: 'auto-story', instagram_account_id: 'acc-1', type: 'story_reply', post_id: null, keywords: ['info'], is_active: true },
        { id: 'auto-dm', instagram_account_id: 'acc-1', type: 'dm_reply', post_id: null, keywords: ['info'], is_active: true },
      ],
    });

    const contactCalls: Array<Record<string, unknown>> = [];
    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-100',
          time: nowSec,
          changes: [
            {
              field: 'comments',
              value: {
                id: 'c-1',
                text: 'info please',
                from: { id: 'u-1', username: 'alice' },
                media: { id: 'p-1' },
                timestamp: nowSec,
              },
            },
          ],
          messaging: [
            {
              sender: { id: 'u-2' },
              recipient: { id: 'ig-100' },
              timestamp: nowMs,
              message: {
                mid: 'm-story-1',
                text: 'info on this story',
                reply_to: { story: { id: 'story-99' } },
              },
            },
            {
              sender: { id: 'u-3' },
              recipient: { id: 'ig-100' },
              timestamp: nowMs,
              message: {
                mid: 'm-dm-1',
                text: 'info in dm',
              },
            },
          ],
        },
      ],
    };

    const enqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: (params) => {
        contactCalls.push(params);
      },
    });

    assert.equal(enqueued, 3);
    assert.equal(mock.counts.instagram_accounts, 1);
    assert.equal(mock.counts.automations, 1);
    assert.equal(mock.counts.job_queue_upsert, 1);
    assert.ok(mock.jobStore.has('event_auto-comment_c-1'));
    assert.ok(mock.jobStore.has('event_auto-story_m-story-1'));
    assert.ok(mock.jobStore.has('event_auto-dm_m-dm-1'));
    assert.equal(mock.jobStore.size, 3);
    assert.deepEqual(
      contactCalls.map((c) => c.triggerType),
      ['comment', 'story_reply', 'dm']
    );
  });

  it('skips automations query when all events are filtered out by in-memory guards', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const staleSec = nowSec - 30 * 60 * 60;
    const staleMs = nowMs - 30 * 60 * 60 * 1000;

    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-1', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['*ANY*'], is_active: true },
      ],
    });

    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-100',
          time: nowSec,
          changes: [
            // Reply comment
            {
              field: 'comments',
              value: { id: 'c-reply', parent_id: 'c-parent', text: 'hi', from: { id: 'u-1' }, media: { id: 'p-1' }, timestamp: nowSec },
            },
            // Self-authored comment
            {
              field: 'comments',
              value: { id: 'c-self', text: 'hi', from: { id: 'ig-100' }, media: { id: 'p-1' }, timestamp: nowSec },
            },
            // Stale comment (> 25h)
            {
              field: 'comments',
              value: { id: 'c-old', text: 'hi', from: { id: 'u-2' }, media: { id: 'p-1' }, timestamp: staleSec },
            },
          ],
          messaging: [
            // Echo
            { sender: { id: 'ig-100' }, recipient: { id: 'u-1' }, timestamp: nowMs, message: { mid: 'm-1', text: 'hi', is_echo: true } },
            // Read receipt
            { sender: { id: 'u-1' }, recipient: { id: 'ig-100' }, timestamp: nowMs, read: { watermark: nowMs } },
            // Delivery receipt
            { sender: { id: 'u-1' }, recipient: { id: 'ig-100' }, timestamp: nowMs, delivery: { watermark: nowMs } },
            // Self DM
            { sender: { id: 'ig-100' }, recipient: { id: 'ig-100' }, timestamp: nowMs, message: { mid: 'm-2', text: 'hi' } },
            // Stale DM
            { sender: { id: 'u-1' }, recipient: { id: 'ig-100' }, timestamp: staleMs, message: { mid: 'm-3', text: 'hi' } },
            // Attachment-only DM (no text)
            { sender: { id: 'u-1' }, recipient: { id: 'ig-100' }, timestamp: nowMs, message: { mid: 'm-4' } },
          ],
        },
      ],
    };

    const enqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: () => {
        throw new Error('Should not record contacts for filtered events');
      },
    });

    assert.equal(enqueued, 0);
    assert.equal(mock.counts.instagram_accounts, 1);
    assert.equal(mock.counts.automations, 0);
    assert.equal(mock.counts.job_queue_upsert, 0);
  });

  it('preserves session button-tap routing without running automations query', async () => {
    const nowMs = Date.now();
    const sessionId = '11111111-2222-3333-4444-555555555555';
    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-dm', instagram_account_id: 'acc-1', type: 'dm_reply', post_id: null, keywords: ['*ANY*'], is_active: true },
      ],
      sessions: [
        {
          id: sessionId,
          automation_id: 'auto-session-1',
          completed: false,
          expires_at: new Date(nowMs + 60_000).toISOString(),
        },
      ],
    });

    const contactCalls: Array<Record<string, unknown>> = [];
    const messaging: MetaWebhookMessaging[] = [
      {
        sender: { id: 'u-tap' },
        recipient: { id: 'ig-100' },
        timestamp: nowMs,
        message: {
          mid: 'mid-tap-1',
          text: 'Yes, send it!',
          quick_reply: { payload: `SESSION_${sessionId}_STEP_2` },
        },
      },
    ];

    const enqueued = await processWebhookPayload(
      { object: 'instagram', entry: [{ id: 'ig-100', time: Math.floor(nowMs / 1000), messaging }] },
      {
        db: mock.db,
        debugLog: noopDebugLog,
        recordContactInteraction: (params) => {
          contactCalls.push(params);
        },
      }
    );

    assert.equal(enqueued, 1);
    assert.equal(mock.counts.automations, 0);
    assert.equal(mock.counts.automation_sessions, 1);
    assert.equal(mock.counts.job_queue_upsert, 1);
    const stored = mock.jobStore.get(`followup_${sessionId}_2_mid-tap-1`);
    assert.ok(stored);
    assert.equal(stored.job_type, 'follow_up');
    assert.equal(contactCalls.length, 1);
    assert.equal(contactCalls[0]?.triggerType, 'button');
    assert.equal(contactCalls[0]?.automationId, 'auto-session-1');
  });

  it('ignores replayed webhooks without inserting duplicates or recording duplicate contacts', async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-1', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['link'], is_active: true },
      ],
    });

    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-100',
          time: nowSec,
          changes: [
            { field: 'comments', value: { id: 'c-1', text: 'link', from: { id: 'u-1', username: 'u1' }, media: { id: 'p-1' }, timestamp: nowSec } },
            { field: 'comments', value: { id: 'c-2', text: 'link', from: { id: 'u-2', username: 'u2' }, media: { id: 'p-1' }, timestamp: nowSec } },
          ],
        },
      ],
    };

    const firstContacts: Array<Record<string, unknown>> = [];
    const firstEnqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: (params) => firstContacts.push(params),
    });
    assert.equal(firstEnqueued, 2);
    assert.equal(firstContacts.length, 2);

    const replayContacts: Array<Record<string, unknown>> = [];
    const replayEnqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: (params) => replayContacts.push(params),
    });
    assert.equal(replayEnqueued, 0);
    assert.equal(replayContacts.length, 0);
    assert.equal(mock.jobStore.size, 2);
  });

  it('handles partial-duplicate batches and in-batch duplicate events accurately', async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const mock = createMockSupabase({
      accounts: [{ id: 'acc-1', instagram_user_id: 'ig-100', is_active: true }],
      automations: [
        { id: 'auto-1', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['go'], is_active: true },
      ],
      existingJobs: [
        { id: 'existing-1', job_type: 'auto_dm', payload: {}, dedupe_key: 'event_auto-1_c-existing' },
      ],
    });

    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-100',
          time: nowSec,
          changes: [
            // Already exists in DB
            { field: 'comments', value: { id: 'c-existing', text: 'go', from: { id: 'u-old' }, media: { id: 'p-1' }, timestamp: nowSec } },
            // New event (duplicated twice in the same payload)
            { field: 'comments', value: { id: 'c-new', text: 'go', from: { id: 'u-new' }, media: { id: 'p-1' }, timestamp: nowSec } },
            { field: 'comments', value: { id: 'c-new', text: 'go', from: { id: 'u-new' }, media: { id: 'p-1' }, timestamp: nowSec } },
          ],
        },
      ],
    };

    const contactCalls: Array<Record<string, unknown>> = [];
    const enqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: noopDebugLog,
      recordContactInteraction: (params) => contactCalls.push(params),
    });

    assert.equal(enqueued, 1);
    // In-memory deduplication ensures only 2 unique dedupe keys were sent to upsert
    assert.equal(mock.upsertBatches[0]?.rows.length, 2);
    assert.equal(contactCalls.length, 1);
    assert.equal(contactCalls[0]?.audienceIgUserId, 'u-new');
  });

  it('logs batch insert errors and continues processing subsequent entries without throwing', async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const mock = createMockSupabase({
      accounts: [
        { id: 'acc-1', instagram_user_id: 'ig-100', is_active: true },
        { id: 'acc-2', instagram_user_id: 'ig-200', is_active: true },
      ],
      automations: [
        { id: 'auto-1', instagram_account_id: 'acc-1', type: 'comment_dm', post_id: null, keywords: ['hi'], is_active: true },
        { id: 'auto-2', instagram_account_id: 'acc-2', type: 'comment_dm', post_id: null, keywords: ['hi'], is_active: true },
      ],
      failJobUpsertOnCall: 1,
    });

    const debugEvents: Array<{ eventType: string; status: string }> = [];
    const payload: MetaWebhookBody = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-100',
          time: nowSec,
          changes: [{ field: 'comments', value: { id: 'c-1', text: 'hi', from: { id: 'u-1' }, media: { id: 'p-1' }, timestamp: nowSec } }],
        },
        {
          id: 'ig-200',
          time: nowSec,
          changes: [{ field: 'comments', value: { id: 'c-2', text: 'hi', from: { id: 'u-2' }, media: { id: 'p-2' }, timestamp: nowSec } }],
        },
      ],
    };

    const enqueued = await processWebhookPayload(payload, {
      db: mock.db,
      debugLog: (_svc, _lvl, eventType, status) => {
        debugEvents.push({ eventType, status });
      },
      recordContactInteraction: () => {},
    });

    assert.equal(enqueued, 1);
    assert.ok(debugEvents.some((e) => e.eventType === 'job_enqueue_error' && e.status === 'error'));
    assert.ok(mock.jobStore.has('event_auto-2_c-2'));
  });
});

describe('queue helpers', () => {
  it('enqueueJobs returns empty array without DB calls for empty input', async () => {
    const mock = createMockSupabase();
    const res = await enqueueJobs([], { db: mock.db, debugLog: noopDebugLog });
    assert.deepEqual(res, []);
    assert.equal(mock.counts.job_queue_upsert, 0);
  });

  it('enqueueJob preserves single-row contract on top of enqueueJobs', async () => {
    const mock = createMockSupabase();
    const payload = {
      automationId: 'auto-1',
      instagramAccountId: 'acc-1',
      igAccountIgsid: 'ig-100',
      triggerType: 'comment' as const,
      triggerUserId: 'u-1',
      triggerEventId: 'c-1',
      triggerTimestamp: Date.now(),
      postId: 'p-1',
      commentText: 'hello',
      messageText: null,
    };

    const firstId = await enqueueJob('auto_dm', payload, 'event_auto-1_c-1', {
      db: mock.db,
      debugLog: noopDebugLog,
    });
    assert.ok(firstId);

    const duplicateId = await enqueueJob('auto_dm', payload, 'event_auto-1_c-1', {
      db: mock.db,
      debugLog: noopDebugLog,
    });
    assert.equal(duplicateId, null);
  });
});
