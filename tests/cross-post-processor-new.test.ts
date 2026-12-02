/**
 * Cross-posting module processor tests: the kept platform branches.
 * The Supabase client, token crypto, env and every publisher are
 * mocked — this file pins the processor's decisions: which account
 * fields each branch reads, idempotency, terminal vs transient
 * failures, and the honest failure for platforms with no publisher.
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
  publishLinkedInVideo: vi.fn(),
  linkedinPersonUrn: vi.fn(),
  refreshTikTokAccessToken: vi.fn(),
  initTikTokVideoPublish: vi.fn(),
  getTikTokPublishStatus: vi.fn(),
  refreshThreadsAccessToken: vi.fn(),
  createThreadsContainer: vi.fn(),
  getThreadsContainerStatus: vi.fn(),
  publishThreadsContainer: vi.fn(),
  refreshPinterestAccessToken: vi.fn(),
  publishPinterestPin: vi.fn(),
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  decrypt: (enc: string) => String(enc).replace(/^enc-/, ''),
  encrypt: (plain: string) => `enc-new-${plain}`,
}));
vi.mock('../src/lib/env', () => ({
  getEnv: () => ({
    TOKEN_ENCRYPTION_KEY: 'test-key',
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    // The gated branches fail closed without their OAuth app vars —
    // the tests configure them so the publish path is exercised.
    TIKTOK_CLIENT_KEY: 'tt-key',
    TIKTOK_CLIENT_SECRET: 'tt-secret',
    THREADS_CLIENT_ID: 'th-id',
    THREADS_CLIENT_SECRET: 'th-secret',
    PINTEREST_CLIENT_ID: 'pin-id',
    PINTEREST_CLIENT_SECRET: 'pin-secret',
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
vi.mock('../src/lib/linkedin/publish', () => ({
  publishLinkedInVideo: mocks.publishLinkedInVideo,
}));
vi.mock('../src/lib/linkedin/oauth', () => ({
  linkedinPersonUrn: mocks.linkedinPersonUrn,
}));
vi.mock('../src/lib/tiktok/oauth', () => ({
  refreshTikTokAccessToken: mocks.refreshTikTokAccessToken,
}));
vi.mock('../src/lib/tiktok/publish', () => ({
  initTikTokVideoPublish: mocks.initTikTokVideoPublish,
  getTikTokPublishStatus: mocks.getTikTokPublishStatus,
}));
vi.mock('../src/lib/threads/oauth', () => ({
  refreshThreadsAccessToken: mocks.refreshThreadsAccessToken,
}));
vi.mock('../src/lib/threads/publish', () => ({
  createThreadsContainer: mocks.createThreadsContainer,
  getThreadsContainerStatus: mocks.getThreadsContainerStatus,
  publishThreadsContainer: mocks.publishThreadsContainer,
}));
vi.mock('../src/lib/pinterest/oauth', () => ({
  refreshPinterestAccessToken: mocks.refreshPinterestAccessToken,
}));
vi.mock('../src/lib/pinterest/publish', () => ({
  publishPinterestPin: mocks.publishPinterestPin,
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

const TARGET_ID = 'target-new-1';
const DRAFT_ID = 'draft-1';
const ACCOUNT_ID = 'account-1';
const MEDIA_URL =
  'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4';
const IMAGE_URL =
  'https://example.supabase.co/storage/v1/object/public/cross-post-images/user-1/draft-1/pic.jpg';

function baseTarget(overrides: Row = {}): Row {
  return {
    id: TARGET_ID,
    draft_id: DRAFT_ID,
    platform: 'tiktok',
    social_account_id: ACCOUNT_ID,
    status: 'pending',
    attempts: 0,
    fields: { text: 'Hello world' },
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
    title: 'Hello world',
    post_kind: 'text',
    global_caption: 'Hello world',
    storage_path: null,
    video_url: null,
    file_size_bytes: 0,
    duration_sec: null,
    width: null,
    height: null,
    status: 'publishing',
    delete_after: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

function baseAccount(overrides: Row = {}): Row {
  return {
    id: ACCOUNT_ID,
    user_id: 'user-1',
    platform: 'tiktok',
    platform_user_id: 'open-1',
    display_name: '@open-1',
    is_active: true,
    access_token_encrypted: 'enc-tt-token',
    refresh_token_encrypted: null,
    token_expires_at: new Date(Date.now() + 3600_000).toISOString(),
    workspace_id: null,
    metadata: {},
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

function insertsFor(db: FakeDb, table: string): Row[] {
  return db.calls.filter((c) => c.table === table && c.op === 'insert').map((c) => c.payload as Row);
}

beforeEach(() => {
  for (const key of Object.keys(mocks)) {
    const value = (mocks as unknown as Record<string, unknown>)[key];
    if (value && typeof (value as { mockReset?: unknown }).mockReset === 'function') {
      (value as { mockReset: () => void }).mockReset();
    }
  }
  mocks.initTikTokVideoPublish.mockResolvedValue({ publishId: 'pub-1' });
  mocks.getTikTokPublishStatus.mockResolvedValue({ status: 'PUBLISH_COMPLETE' });
  mocks.createThreadsContainer.mockResolvedValue({ containerId: 'cont-1' });
  mocks.getThreadsContainerStatus.mockResolvedValue({ status: 'FINISHED' });
  mocks.publishThreadsContainer.mockResolvedValue({ mediaId: 'media-1' });
  mocks.publishPinterestPin.mockResolvedValue({ pinId: 'pin-1', postUrl: 'https://www.pinterest.com/pin/pin-1/' });
});




describe('processCrossPostJob — TikTok / Threads / Pinterest', () => {
  function videoDraft(): Row {
    return baseDraft({ post_kind: 'video', storage_path: 'user-1/draft-1/clip.mp4', video_url: MEDIA_URL, file_size_bytes: 12345 });
  }

  it('publishes a TikTok video: init then status poll', async () => {
    const db = setupDb(
      baseTarget({ platform: 'tiktok', fields: { title: 'My clip', privacyLevel: 'PUBLIC_TO_EVERYONE' } }),
      videoDraft(),
      baseAccount({ platform: 'tiktok', platform_user_id: 'open-1', access_token_encrypted: 'enc-tt-token', refresh_token_encrypted: 'enc-tt-refresh' })
    );
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.initTikTokVideoPublish).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'tt-token', videoUrl: MEDIA_URL, title: 'My clip' })
    );
    expect(mocks.getTikTokPublishStatus).toHaveBeenCalledWith('pub-1', 'tt-token');
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(expect.objectContaining({ status: 'published' }));
  });

  it('publishes a Threads post: container, status, publish', async () => {
    const db = setupDb(
      baseTarget({ platform: 'threads', fields: { text: 'Hello Threads' } }),
      baseDraft(),
      baseAccount({ platform: 'threads', platform_user_id: 'threads-user-1', access_token_encrypted: 'enc-th-token' })
    );
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.createThreadsContainer).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'th-token', text: 'Hello Threads' })
    );
    expect(mocks.publishThreadsContainer).toHaveBeenCalledWith('threads-user-1', 'th-token', 'cont-1');
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(expect.objectContaining({ status: 'published' }));
  });

  it('publishes a Pinterest pin to the chosen board', async () => {
    const db = setupDb(
      baseTarget({ platform: 'pinterest', fields: { title: 'Pin', description: 'Desc', boardId: 'board-1' } }),
      baseDraft({ post_kind: 'image', storage_path: 'user-1/draft-1/pic.jpg', video_url: IMAGE_URL, file_size_bytes: 5000 }),
      baseAccount({ platform: 'pinterest', platform_user_id: 'alice', access_token_encrypted: 'enc-pin-token' })
    );
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.publishPinterestPin).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'pin-token', boardId: 'board-1', mediaUrl: IMAGE_URL, title: 'Pin' })
    );
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(expect.objectContaining({ status: 'published' }));
  });

});

describe('processCrossPostJob — idempotency and unknown platforms', () => {
  it('does not re-post when platform_post_id is already set', async () => {
    const db = setupDb(
    baseTarget({ platform_post_id: '42', platform_post_url: 'https://www.tiktok.com/@open-1/video/42' }),
      baseDraft(),
      baseAccount()
    );
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.initTikTokVideoPublish).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'published', platform_post_id: '42' })
    );
  });

  it('fails an X target terminally with the paid-only reason', async () => {
    const db = setupDb(baseTarget({ platform: 'x' }), baseDraft(), baseAccount());
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.initTikTokVideoPublish).not.toHaveBeenCalled();
    const failed = updatesFor(db, 'cross_post_targets').find((u) => u.status === 'failed');
    expect(String(failed?.error_message)).toMatch(/paid/i);
  });

  it('fails terminally when the account is disconnected', async () => {
    const db = setupDb(
      baseTarget(),
      baseDraft(),
      baseAccount({ is_active: false })
    );
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.initTikTokVideoPublish).not.toHaveBeenCalled();
    const failed = updatesFor(db, 'cross_post_targets').find((u) => u.status === 'failed');
    expect(String(failed?.error_message)).toMatch(/no longer connected/);
  });
});
