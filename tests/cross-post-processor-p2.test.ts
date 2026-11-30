/**
 * P2 cross-post processor tests: the YouTube target.
 * The Supabase client, token crypto, env, OAuth refresh and the
 * resumable upload are mocked — this file pins the processor's
 * decisions: Shorts detection, token refresh, the daily cap,
 * idempotency, and failure handling.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  uploadFacebookVideo: vi.fn(),
  getFacebookVideoStatus: vi.fn(),
  pauseFacebookPage: vi.fn(),
  pauseAccount: vi.fn(),
  createInstagramReelContainer: vi.fn(),
  getInstagramContainerStatus: vi.fn(),
  publishInstagramContainer: vi.fn(),
  getInstagramMediaPermalink: vi.fn(),
  uploadYouTubeVideo: vi.fn(),
  assertYouTubeDailyCap: vi.fn(),
  refreshYouTubeAccessToken: vi.fn(),
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  decrypt: (enc: string) => (enc === 'enc-refresh' ? 'yt-refresh' : 'yt-token'),
  encrypt: (plain: string) => `enc-new-${plain}`,
}));
vi.mock('../src/lib/env', () => ({
  getEnv: () => ({
    TOKEN_ENCRYPTION_KEY: 'test-key',
    GOOGLE_CLIENT_ID: 'google-id',
    GOOGLE_CLIENT_SECRET: 'google-secret',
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
  pauseAccount: mocks.pauseAccount,
}));
vi.mock('../src/lib/instagram/publish', () => ({
  createInstagramReelContainer: mocks.createInstagramReelContainer,
  getInstagramContainerStatus: mocks.getInstagramContainerStatus,
  publishInstagramContainer: mocks.publishInstagramContainer,
  getInstagramMediaPermalink: mocks.getInstagramMediaPermalink,
}));
vi.mock('../src/lib/youtube/publish', () => ({
  uploadYouTubeVideo: mocks.uploadYouTubeVideo,
  assertYouTubeDailyCap: mocks.assertYouTubeDailyCap,
}));
vi.mock('../src/lib/youtube/oauth', () => ({
  refreshYouTubeAccessToken: mocks.refreshYouTubeAccessToken,
}));

import { processCrossPostJob } from '../src/lib/publish/processCrossPostJob';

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

  select(..._args: unknown[]): this { return this; }
  eq(..._args: unknown[]): this { return this; }
  in(..._args: unknown[]): this { return this; }
  gte(..._args: unknown[]): this { return this; }
  order(..._args: unknown[]): this { return this; }
  limit(..._args: unknown[]): this { return this; }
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

const TARGET_ID = 'target-yt-1';
const DRAFT_ID = 'draft-1';
const ACCOUNT_ID = 'yt-account-1';
const VIDEO_URL =
  'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4';

function baseTarget(overrides: Row = {}): Row {
  return {
    id: TARGET_ID,
    draft_id: DRAFT_ID,
    platform: 'youtube',
    social_account_id: ACCOUNT_ID,
    status: 'pending',
    attempts: 0,
    fields: {
      title: 'How to automate your DMs',
      description: 'A quick guide.',
      tags: ['tech'],
      categoryId: '28',
      privacy: 'public',
    },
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
    title: 'How to automate your DMs',
    storage_path: 'user-1/draft-1/clip.mp4',
    video_url: VIDEO_URL,
    file_size_bytes: 12345,
    duration_sec: 45,
    width: 1080,
    height: 1920,
    status: 'publishing',
    delete_after: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

function baseAccount(overrides: Row = {}): Row {
  return {
    id: ACCOUNT_ID,
    user_id: 'user-1',
    platform: 'youtube',
    platform_user_id: 'UC123',
    display_name: 'Tech Hacks AI',
    is_active: true,
    access_token_encrypted: 'enc-access',
    refresh_token_encrypted: 'enc-refresh',
    token_expires_at: new Date(Date.now() + 3600_000).toISOString(),
    workspace_id: null,
    ...overrides,
  };
}

function setupDb(target: Row, draft: Row, account: Row | null, targetList: Row[] = [{ status: 'published' }]): FakeDb {
  const db = new FakeDb();
  db.singles['cross_post_targets'] = { data: target, error: null };
  db.singles['cross_post_drafts'] = { data: draft, error: null };
  db.singles['social_accounts'] = { data: account, error: null };
  db.lists['cross_post_targets'] = { data: targetList, error: null };
  mocks.fakeDb = db as unknown as FakeDb;
  return db;
}

function updatesFor(db: FakeDb, table: string): Row[] {
  return db.calls.filter((c) => c.table === table && c.op === 'update').map((c) => c.payload as Row);
}

describe('processCrossPostJob — YouTube', () => {
  beforeEach(() => {
    mocks.uploadYouTubeVideo.mockReset();
    mocks.assertYouTubeDailyCap.mockReset();
    mocks.refreshYouTubeAccessToken.mockReset();
    mocks.assertYouTubeDailyCap.mockResolvedValue(undefined);
    mocks.uploadYouTubeVideo.mockResolvedValue({
      videoId: 'yt-123',
      videoUrl: 'https://www.youtube.com/watch?v=yt-123',
    });
  });

  it('publishes a Short end-to-end, appending #Shorts to the description', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.assertYouTubeDailyCap).toHaveBeenCalledTimes(1);
    expect(mocks.refreshYouTubeAccessToken).not.toHaveBeenCalled();
    expect(mocks.uploadYouTubeVideo).toHaveBeenCalledTimes(1);
    expect(mocks.uploadYouTubeVideo).toHaveBeenCalledWith({
      accessToken: 'yt-token',
      videoUrl: VIDEO_URL,
      fileSizeBytes: 12345,
      mimeType: 'video/mp4',
      title: 'How to automate your DMs',
      description: 'A quick guide.\n\n#Shorts',
      tags: ['tech'],
      categoryId: '28',
      privacy: 'public',
    });
    const targetUpdates = updatesFor(db, 'cross_post_targets');
    expect(targetUpdates).toContainEqual({ status: 'processing' });
    expect(targetUpdates).toContainEqual(
      expect.objectContaining({
        status: 'published',
        platform_post_id: 'yt-123',
        platform_post_url: 'https://www.youtube.com/watch?v=yt-123',
        error_message: null,
      })
    );
    expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: 'published' });
  });

  it('publishes a long-form video without #Shorts', async () => {
    setupDb(
      baseTarget(),
      baseDraft({ duration_sec: 300, width: 1920, height: 1080 }),
      baseAccount()
    );

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'A quick guide.' })
    );
  });

  it('skips the upload when the video id is already stored (idempotent retry)', async () => {
    const db = setupDb(
      baseTarget({ status: 'processing', platform_post_id: 'yt-123' }),
      baseDraft(),
      baseAccount()
    );

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({
        status: 'published',
        platform_post_url: 'https://www.youtube.com/watch?v=yt-123',
      })
    );
  });

  it('fails the target when the channel is disconnected', async () => {
    const db = setupDb(baseTarget(), baseDraft(), null, [{ status: 'failed' }]);

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('no longer connected') })
    );
  });

  it('fails the target on a tenant mismatch', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount({ user_id: 'user-2' }), [{ status: 'failed' }]);

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('does not belong') })
    );
  });

  it('refreshes an expired access token and persists the new one', async () => {
    const db = setupDb(
      baseTarget(),
      baseDraft(),
      baseAccount({ token_expires_at: new Date(Date.now() - 1000).toISOString() })
    );
    mocks.refreshYouTubeAccessToken.mockResolvedValue({ accessToken: 'yt-token-2', expiresIn: 3600 });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.refreshYouTubeAccessToken).toHaveBeenCalledWith('yt-refresh', 'google-id', 'google-secret');
    expect(updatesFor(db, 'social_accounts')).toContainEqual(
      expect.objectContaining({ access_token_encrypted: 'enc-new-yt-token-2' })
    );
    expect(mocks.uploadYouTubeVideo).toHaveBeenCalledWith(expect.objectContaining({ accessToken: 'yt-token-2' }));
  });

  it('fails terminally when the refresh token is revoked', async () => {
    const db = setupDb(
      baseTarget(),
      baseDraft(),
      baseAccount({ token_expires_at: new Date(Date.now() - 1000).toISOString() }),
      [{ status: 'failed' }]
    );
    mocks.refreshYouTubeAccessToken.mockRejectedValue(new Error('YouTube token refresh failed: 400 invalid_grant'));

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('revoked') })
    );
  });

  it('fails terminally when the daily cap is hit', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount(), [{ status: 'failed' }]);
    mocks.assertYouTubeDailyCap.mockRejectedValue(new Error('YouTube daily limit reached (2 uploads/day per user).'));

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.uploadYouTubeVideo).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('daily limit') })
    );
  });

  it('fails terminally on a 403 upload error (quota / bad metadata)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount(), [{ status: 'failed' }]);
    mocks.uploadYouTubeVideo.mockRejectedValue(new Error('YouTube upload failed: 403 quotaExceeded'));

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('403') })
    );
  });

  it('rethrows a transient upload error so the engine retries', async () => {
    setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.uploadYouTubeVideo.mockRejectedValue(new Error('YouTube upload failed: 500 backendError'));

    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toThrow('500');
  });
});
