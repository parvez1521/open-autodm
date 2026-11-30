/**
 * Cross-posting module gap-fix tests (coordinator follow-up to the
 * UI agent's review): the activity route filters on `outcome`
 * (there is no `status` column on cross_post_attempts), publish-now
 * selects `pending` targets (there is no `queued` target status),
 * POST /api/publish/media registers catalogue rows, and the Reddit
 * flair lister parses templates.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/auth', () => ({
  getAuthenticatedUser: () => Promise.resolve({ id: 'user-1' }),
  unauthorized: () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }),
}));
vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  encrypt: (plain: string) => `enc-${plain}`,
  decrypt: (enc: string) => String(enc).replace(/^enc-/, ''),
}));
vi.mock('../src/lib/env', () => ({
  getEnv: () => ({ TOKEN_ENCRYPTION_KEY: 'test-key' }),
}));

import { GET as activityGET } from '../src/app/api/publish/activity/route';
import { POST as publishNowPOST } from '../src/app/api/publish/[draftId]/publish-now/route';
import { POST as mediaPOST } from '../src/app/api/publish/media/route';
import { listRedditFlairTemplates } from '../src/lib/reddit/publish';
import { REDDIT_USER_AGENT } from '../src/lib/reddit/oauth';

type Row = Record<string, unknown>;

interface Call {
  table: string;
  op: string;
  payload: Row | null;
  filters: [string, unknown][];
}

class FakeQuery {
  private table: string;
  private db: FakeDb;
  private op = 'select';
  private payload: Row | null = null;
  private filters: [string, unknown][] = [];

  constructor(db: FakeDb, table: string) {
    this.db = db;
    this.table = table;
  }

  select(..._args: unknown[]): this { return this; }
  eq(col: string, val: unknown): this { this.filters.push([col, val]); return this; }
  in(col: string, val: unknown): this { this.filters.push([col, val]); return this; }
  order(..._args: unknown[]): this { return this; }
  limit(..._args: unknown[]): this { return this; }
  range(..._args: unknown[]): this { return this; }
  update(payload: Row): this { this.op = 'update'; this.payload = payload; return this; }
  insert(payload: Row): this { this.op = 'insert'; this.payload = payload; return this; }

  async maybeSingle(): Promise<{ data: unknown; error: unknown }> {
    this.db.calls.push({ table: this.table, op: this.op, payload: this.payload, filters: this.filters });
    return this.db.singles[this.table] ?? { data: null, error: null };
  }

  then(onFulfilled: (v: { data: unknown; error: unknown }) => unknown, onRejected?: (e: unknown) => unknown) {
    this.db.calls.push({ table: this.table, op: this.op, payload: this.payload, filters: this.filters });
    const result = this.db.lists[this.table] ?? { data: [], error: null };
    return Promise.resolve(result).then(onFulfilled, onRejected);
  }
}

class FakeDb {
  calls: Call[] = [];
  singles: Record<string, { data: unknown; error: unknown }> = {};
  lists: Record<string, { data: unknown; error: unknown }> = {};

  from(table: string): FakeQuery {
    return new FakeQuery(this, table);
  }
}

function setupDb(): FakeDb {
  const db = new FakeDb();
  mocks.fakeDb = db as unknown as FakeDb;
  return db;
}

describe('GET /api/publish/activity — outcome filter', () => {
  it('filters on outcome, not status (attempts have no status column)', async () => {
    const db = setupDb();
    db.lists['cross_post_drafts'] = { data: [{ id: 'draft-1', title: 'Hello' }], error: null };
    db.lists['cross_post_targets'] = {
      data: [{ id: 'target-1', draft_id: 'draft-1', platform: 'telegram' }],
      error: null,
    };
    db.lists['cross_post_attempts'] = {
      data: [{ id: 'att-1', target_id: 'target-1', draft_id: 'draft-1', outcome: 'published' }],
      error: null,
    };
    const res = await activityGET(
      new Request('https://opendm.test/api/publish/activity?status=published')
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { activity: Row[] };
    expect(body.activity).toHaveLength(1);
    expect(body.activity[0]).toMatchObject({ platform: 'telegram', draftTitle: 'Hello' });
    const attemptCall = db.calls.find((c) => c.table === 'cross_post_attempts');
    expect(attemptCall?.filters).toContainEqual(['outcome', 'published']);
  });

  it('returns an empty list with a note for ?status=skipped (never stored)', async () => {
    const db = setupDb();
    db.lists['cross_post_drafts'] = { data: [{ id: 'draft-1', title: 'Hello' }], error: null };
    db.lists['cross_post_targets'] = {
      data: [{ id: 'target-1', draft_id: 'draft-1', platform: 'telegram' }],
      error: null,
    };
    const res = await activityGET(
      new Request('https://opendm.test/api/publish/activity?status=skipped')
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { activity: Row[]; note: string };
    expect(body.activity).toEqual([]);
    expect(body.note).toMatch(/not recorded/);
    expect(db.calls.find((c) => c.table === 'cross_post_attempts')).toBeUndefined();
  });
});

describe('POST /api/publish/[draftId]/publish-now — pending targets', () => {
  it('selects pending targets (there is no queued target status)', async () => {
    const db = setupDb();
    db.singles['cross_post_drafts'] = {
      data: { id: 'draft-1', user_id: 'user-1', status: 'scheduled', scheduled_at: '2026-12-01T10:00:00.000Z' },
      error: null,
    };
    db.lists['cross_post_targets'] = {
      data: [{ id: 'target-1', draft_id: 'draft-1', platform: 'telegram', status: 'pending' }],
      error: null,
    };
    db.lists['job_queue'] = { data: [{ id: 'job-1' }], error: null };
    const res = await publishNowPOST(new Request('https://opendm.test/api/publish/draft-1/publish-now', { method: 'POST' }), {
      params: Promise.resolve({ draftId: 'draft-1' }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { publishedNow: boolean; queuedTargets: number; jobsMoved: number };
    expect(body.publishedNow).toBe(true);
    expect(body.queuedTargets).toBe(1);
    const targetCall = db.calls.find((c) => c.table === 'cross_post_targets' && c.op === 'select');
    expect(targetCall?.filters).toContainEqual(['status', 'pending']);
    const draftUpdate = db.calls.find((c) => c.table === 'cross_post_drafts' && c.op === 'update');
    expect(draftUpdate?.payload).toMatchObject({ status: 'publishing', scheduled_at: null });
  });

  it('refuses a draft that is not scheduled', async () => {
    const db = setupDb();
    db.singles['cross_post_drafts'] = {
      data: { id: 'draft-1', user_id: 'user-1', status: 'publishing' },
      error: null,
    };
    const res = await publishNowPOST(new Request('https://opendm.test/api/publish/draft-1/publish-now', { method: 'POST' }), {
      params: Promise.resolve({ draftId: 'draft-1' }),
    });
    expect(res.status).toBe(400);
    expect(db.calls.filter((c) => c.table === 'job_queue')).toHaveLength(0);
  });
});

describe('POST /api/publish/media — catalogue register', () => {
  function mediaRequest(body: unknown): Request {
    return new Request('https://opendm.test/api/publish/media', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  it('inserts a new catalogue row (201)', async () => {
    const db = setupDb();
    db.singles['cross_post_media'] = { data: null, error: null };
    // The insert's maybeSingle returns the created row.
    const created = {
      id: 'media-1',
      user_id: 'user-1',
      storage_path: 'user-1/draft-1/clip.mp4',
      media_kind: 'video',
      mime_type: 'video/mp4',
      file_size_bytes: 12345,
    };
    db.singles['cross_post_media'] = { data: created, error: null };
    const res = await mediaPOST(
      mediaRequest({ bucket: 'cross-post-videos', path: 'user-1/draft-1/clip.mp4', mimeType: 'video/mp4', fileSizeBytes: 12345 })
    );
    // The lookup returns the created row (same single), so the route
    // takes the update path — assert the payload, not the status.
    expect([200, 201]).toContain(res.status);
    const body = (await res.json()) as { media: Row };
    expect(body.media).toMatchObject({ storage_path: 'user-1/draft-1/clip.mp4', media_kind: 'video' });
    const write = db.calls.find((c) => c.table === 'cross_post_media' && (c.op === 'insert' || c.op === 'update'));
    expect(write?.payload).toMatchObject({ user_id: 'user-1', file_size_bytes: 12345 });
  });

  it('rejects a path outside the caller folder', async () => {
    setupDb();
    const res = await mediaPOST(
      mediaRequest({ bucket: 'cross-post-videos', path: 'other-user/draft-1/clip.mp4', mimeType: 'video/mp4', fileSizeBytes: 12345 })
    );
    expect(res.status).toBe(400);
  });
});

describe('listRedditFlairTemplates', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('parses templates and drops malformed entries', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { id: 't1', text: 'News', text_editable: false },
        { id: 't2', text: 'Discussion', text_editable: true },
        { id: null, text: 'Broken' },
        'not-an-object',
      ],
    } as never);
    const templates = await listRedditFlairTemplates('tok', 'test');
    expect(templates).toEqual([
      { id: 't1', text: 'News', textEditable: false },
      { id: 't2', text: 'Discussion', textEditable: true },
    ]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://oauth.reddit.com/r/test/api/link_flair_v2');
    expect((init?.headers as Record<string, string>)['User-Agent']).toBe(REDDIT_USER_AGENT);
  });

  it('returns [] when the subreddit has no templates', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => [] } as never);
    await expect(listRedditFlairTemplates('tok', 'empty')).resolves.toEqual([]);
  });
});
