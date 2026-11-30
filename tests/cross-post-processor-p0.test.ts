/**
 * P0 cross-post processor tests: one job = one platform target.
 * The Supabase client, token decryption, env and the Facebook publish
 * calls are mocked — this file pins the processor's decisions:
 * idempotency, status transitions, failure handling, and the
 * still-processing re-queue signal.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AccountPausedMetaError, NonRetryableMetaError } from '../src/lib/instagram/errors';

const mocks = vi.hoisted(() => ({
  uploadFacebookVideo: vi.fn(),
  getFacebookVideoStatus: vi.fn(),
  pauseFacebookPage: vi.fn(),
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  decrypt: () => 'page-token',
}));
vi.mock('../src/lib/env', () => ({
  getEnv: () => ({
    TOKEN_ENCRYPTION_KEY: 'test-key',
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
  }),
}));
vi.mock('../src/lib/facebook/publish', () => ({
  uploadFacebookVideo: mocks.uploadFacebookVideo,
  getFacebookVideoStatus: mocks.getFacebookVideoStatus,
  facebookVideoUrl: (id: string) => `https://www.facebook.com/${id}`,
}));
vi.mock('../src/lib/automation/processFacebookJob', () => ({
  pauseFacebookPage: mocks.pauseFacebookPage,
}));
vi.mock('../src/lib/automation/processJob', () => ({
  AccountOnPause: class AccountOnPause extends Error {
    until: number;
    constructor(until: number) {
      super(`Account paused until ${until}`);
      this.name = 'AccountOnPause';
      this.until = until;
    }
  },
}));

import { CrossPostStillProcessing, processCrossPostJob, rollupDraftStatus } from '../src/lib/publish/processCrossPostJob';

type Row = Record<string, unknown>;

interface Call {
  table: string;
  op: string;
  payload: Row | null;
}

class FakeQuery {
  private table: string;
  private db: FakeDb;
  private op = 'select';
  private payload: Row | null = null;

  constructor(db: FakeDb, table: string) {
    this.db = db;
    this.table = table;
  }

  select(): this { return this; }
  eq(): this { return this; }
  in(): this { return this; }
  order(): this { return this; }
  limit(): this { return this; }
  update(payload: Row): this { this.op = 'update'; this.payload = payload; return this; }
  insert(payload: Row): this { this.op = 'insert'; this.payload = payload; return this; }
  delete(): this { this.op = 'delete'; return this; }

  async maybeSingle(): Promise<{ data: unknown; error: unknown }> {
    this.db.calls.push({ table: this.table, op: this.op, payload: this.payload });
    return this.db.singles[this.table] ?? { data: null, error: null };
  }

  then(onFulfilled: (v: { data: unknown; error: unknown }) => unknown, onRejected?: (e: unknown) => unknown) {
    this.db.calls.push({ table: this.table, op: this.op, payload: this.payload });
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

const TARGET_ID = 'target-1';
const DRAFT_ID = 'draft-1';
const PAGE_ID = 'page-1';

function baseTarget(overrides: Row = {}): Row {
  return {
    id: TARGET_ID,
    draft_id: DRAFT_ID,
    platform: 'facebook',
    social_account_id: PAGE_ID,
    status: 'pending',
    attempts: 0,
    fields: { title: 'My title', description: 'Desc', hashtags: ['travel'] },
    platform_post_id: null,
    platform_post_url: null,
    error_message: null,
    ...overrides,
  };
}

function baseDraft(overrides: Row = {}): Row {
  return {
    id: DRAFT_ID,
    user_id: 'user-1',
    workspace_id: null,
    storage_path: 'user-1/draft-1/clip.mp4',
    video_url: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4',
    status: 'publishing',
    delete_after: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

function basePage(overrides: Row = {}): Row {
  return {
    id: PAGE_ID,
    user_id: 'user-1',
    workspace_id: null,
    facebook_page_id: '999',
    name: 'Test Page',
    is_active: true,
    access_token_encrypted: 'enc',
    paused_until: null,
    ...overrides,
  };
}

function setupDb(target: Row, draft: Row, page: Row | null, targetList: Row[] = [{ status: 'published' }]): FakeDb {
  const db = new FakeDb();
  db.singles['cross_post_targets'] = { data: target, error: null };
  db.singles['cross_post_drafts'] = { data: draft, error: null };
  db.singles['facebook_pages'] = { data: page, error: null };
  db.lists['cross_post_targets'] = { data: targetList, error: null };
  mocks.fakeDb = db as unknown as FakeDb;
  return db;
}

function updatesFor(db: FakeDb, table: string): Row[] {
  return db.calls.filter((c) => c.table === table && c.op === 'update').map((c) => c.payload as Row);
}

describe('processCrossPostJob', () => {
  beforeEach(() => {
    mocks.uploadFacebookVideo.mockReset();
    mocks.getFacebookVideoStatus.mockReset();
    mocks.pauseFacebookPage.mockReset();
  });

  it('publishes end-to-end: upload, status ready, target published with the permalink, draft rolled up', async () => {
    const db = setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockResolvedValue({ videoId: '123' });
    mocks.getFacebookVideoStatus.mockResolvedValue({
      status: 'ready',
      permalinkUrl: 'https://www.facebook.com/999/posts/123',
    });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    // Upload received the public file URL + title + description with hashtags.
    expect(mocks.uploadFacebookVideo).toHaveBeenCalledTimes(1);
    expect(mocks.uploadFacebookVideo).toHaveBeenCalledWith('999', 'page-token', {
      fileUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4',
      title: 'My title',
      description: 'Desc\n\n#travel',
    });
    const targetUpdates = updatesFor(db, 'cross_post_targets');
    expect(targetUpdates).toContainEqual({ status: 'processing' });
    expect(targetUpdates).toContainEqual({ platform_post_id: '123' });
    expect(targetUpdates).toContainEqual(
      expect.objectContaining({
        status: 'published',
        platform_post_url: 'https://www.facebook.com/999/posts/123',
        error_message: null,
      })
    );
    expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: 'published' });
  });

  it('is idempotent: a retry with an existing platform_post_id skips the upload POST', async () => {
    const db = setupDb(
      baseTarget({ status: 'processing', platform_post_id: '123' }),
      baseDraft(),
      basePage()
    );
    mocks.getFacebookVideoStatus.mockResolvedValue({ status: 'ready', permalinkUrl: null });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
    expect(mocks.getFacebookVideoStatus).toHaveBeenCalledWith('123', 'page-token');
    // No permalink → falls back to the video URL.
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'published', platform_post_url: 'https://www.facebook.com/123' })
    );
  });

  it('throws CrossPostStillProcessing while Meta is transcoding (engine re-queues in 60s, no attempt)', async () => {
    setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockResolvedValue({ videoId: '123' });
    mocks.getFacebookVideoStatus.mockResolvedValue({ status: 'processing', permalinkUrl: null });

    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toBeInstanceOf(CrossPostStillProcessing);
  });

  it('throws AccountOnPause when the Page is paused (engine reschedules, no attempt)', async () => {
    setupDb(baseTarget(), baseDraft(), basePage({ paused_until: new Date(Date.now() + 60_000).toISOString() }));
    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toMatchObject({ name: 'AccountOnPause' });
    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
  });

  it('fails the target terminally when the Page is missing or inactive', async () => {
    const db = setupDb(baseTarget(), baseDraft(), null, [{ status: 'failed' }]);
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed' })
    );
    expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: 'failed' });
  });

  it('fails the target terminally on a tenant mismatch (Page belongs to another user)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), basePage({ user_id: 'user-2' }));
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('does not belong') })
    );
  });

  it('fails the target terminally on a NonRetryable Meta error (bad token)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockRejectedValue(new NonRetryableMetaError('Invalid OAuth access token', 190, undefined));
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: 'Invalid OAuth access token' })
    );
  });

  it('pauses the Page and fails the target on a policy block (code 368)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockRejectedValue(new AccountPausedMetaError('Temporarily blocked', 368, undefined));
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.pauseFacebookPage).toHaveBeenCalledWith(PAGE_ID, expect.stringContaining('368'));
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed' })
    );
  });

  it('rethrows transient upload errors so the engine retries with backoff', async () => {
    setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockRejectedValue(new Error('socket hang up'));
    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toThrow('socket hang up');
  });

  it('fails the target when Meta reports a transcode error', async () => {
    const db = setupDb(baseTarget(), baseDraft(), basePage());
    mocks.uploadFacebookVideo.mockResolvedValue({ videoId: '123' });
    mocks.getFacebookVideoStatus.mockResolvedValue({ status: 'error', permalinkUrl: null });
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('could not process') })
    );
  });

  it('returns immediately for an already-published target (no duplicate post)', async () => {
    const db = setupDb(baseTarget({ status: 'published', platform_post_id: '123' }), baseDraft(), basePage());
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
    expect(mocks.getFacebookVideoStatus).not.toHaveBeenCalled();
    expect(db.calls.filter((c) => c.op === 'update')).toHaveLength(0);
  });

  it('fails TikTok closed when its OAuth app is not configured (cross-posting module gate)', async () => {
    const db = setupDb(
      baseTarget({ platform: 'tiktok', social_account_id: 'tt-acc-1' }),
      baseDraft({ post_kind: 'video' }),
      basePage()
    );
    // A connected TikTok account exists — the gate that fails is the
    // missing TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET in env (the P0
    // test's mocked env has no TikTok vars).
    db.singles['social_accounts'] = {
      data: {
        id: 'tt-acc-1',
        user_id: 'user-1',
        platform: 'tiktok',
        platform_user_id: 'open-1',
        is_active: true,
        access_token_encrypted: 'enc-tt',
        refresh_token_encrypted: 'enc-tt-refresh',
        token_expires_at: new Date(Date.now() + 3600_000).toISOString(),
        workspace_id: null,
      },
      error: null,
    };
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.uploadFacebookVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('not configured') })
    );
  });

  it('throws when the target row does not exist', async () => {
    const db = new FakeDb();
    db.singles['cross_post_targets'] = { data: null, error: null };
    mocks.fakeDb = db as unknown as FakeDb;
    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: 'missing', draftId: DRAFT_ID })
    ).rejects.toThrow(/not found/);
  });
});

describe('rollupDraftStatus', () => {
  it('all published → published; all failed → failed; mixed → partial; none terminal → publishing', async () => {
    const cases: { list: string[]; expected: string }[] = [
      { list: ['published', 'published'], expected: 'published' },
      { list: ['failed', 'failed'], expected: 'failed' },
      { list: ['published', 'failed'], expected: 'partial' },
      { list: ['pending', 'processing'], expected: 'publishing' },
      { list: ['published', 'pending'], expected: 'publishing' },
    ];
    for (const { list, expected } of cases) {
      const db = new FakeDb();
      db.lists['cross_post_targets'] = { data: list.map((status) => ({ status })), error: null };
      mocks.fakeDb = db as unknown as FakeDb;
      await rollupDraftStatus(db as never, DRAFT_ID);
      expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: expected });
    }
  });
});
