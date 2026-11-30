/**
 * P1 cross-post processor tests: the Instagram Reel target.
 * The Supabase client, token decryption, env and the Instagram
 * publish calls are mocked — this file pins the processor's
 * decisions: container reuse, status transitions, the permission
 * gate, and failure handling.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AccountPausedMetaError, NonRetryableMetaError } from '../src/lib/instagram/errors';

// The ../src/lib/instagram/publish module is mocked below, so the
// gate message is spelled out here instead of imported from it.
const GATE_MESSAGE =
  'Instagram publishing needs the instagram_business_content_publish permission. It is waiting on Meta App Review — once approved, reconnect this Instagram account in Settings and retry.';

const mocks = vi.hoisted(() => ({
  uploadFacebookVideo: vi.fn(),
  getFacebookVideoStatus: vi.fn(),
  pauseFacebookPage: vi.fn(),
  pauseAccount: vi.fn(),
  createInstagramReelContainer: vi.fn(),
  getInstagramContainerStatus: vi.fn(),
  publishInstagramContainer: vi.fn(),
  getInstagramMediaPermalink: vi.fn(),
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  decrypt: () => 'ig-token',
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
  pauseAccount: mocks.pauseAccount,
}));
vi.mock('../src/lib/instagram/publish', () => ({
  createInstagramReelContainer: mocks.createInstagramReelContainer,
  getInstagramContainerStatus: mocks.getInstagramContainerStatus,
  publishInstagramContainer: mocks.publishInstagramContainer,
  getInstagramMediaPermalink: mocks.getInstagramMediaPermalink,
}));

import { CrossPostStillProcessing, processCrossPostJob } from '../src/lib/publish/processCrossPostJob';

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

const TARGET_ID = 'target-ig-1';
const DRAFT_ID = 'draft-1';
const ACCOUNT_ID = 'ig-account-1';
const IG_USER_ID = '17841400008460056';

function baseTarget(overrides: Row = {}): Row {
  return {
    id: TARGET_ID,
    draft_id: DRAFT_ID,
    platform: 'instagram',
    social_account_id: ACCOUNT_ID,
    status: 'pending',
    attempts: 0,
    fields: { caption: 'My reel', hashtags: ['travel'] },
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

function baseAccount(overrides: Row = {}): Row {
  return {
    id: ACCOUNT_ID,
    user_id: 'user-1',
    instagram_user_id: IG_USER_ID,
    username: 'test.creator',
    is_active: true,
    access_token_encrypted: 'enc',
    paused_until: null,
    workspace_id: null,
    ...overrides,
  };
}

function setupDb(target: Row, draft: Row, account: Row | null, targetList: Row[] = [{ status: 'published' }]): FakeDb {
  const db = new FakeDb();
  db.singles['cross_post_targets'] = { data: target, error: null };
  db.singles['cross_post_drafts'] = { data: draft, error: null };
  db.singles['instagram_accounts'] = { data: account, error: null };
  db.lists['cross_post_targets'] = { data: targetList, error: null };
  mocks.fakeDb = db as unknown as FakeDb;
  return db;
}

function updatesFor(db: FakeDb, table: string): Row[] {
  return db.calls.filter((c) => c.table === table && c.op === 'update').map((c) => c.payload as Row);
}

describe('processCrossPostJob — Instagram', () => {
  beforeEach(() => {
    mocks.createInstagramReelContainer.mockReset();
    mocks.getInstagramContainerStatus.mockReset();
    mocks.publishInstagramContainer.mockReset();
    mocks.getInstagramMediaPermalink.mockReset();
    mocks.pauseAccount.mockReset();
  });

  it('publishes end-to-end: container, FINISHED, publish, permalink, target published', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'FINISHED' });
    mocks.publishInstagramContainer.mockResolvedValue({ mediaId: 'media-1' });
    mocks.getInstagramMediaPermalink.mockResolvedValue({ permalinkUrl: 'https://www.instagram.com/reel/ABC/' });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.createInstagramReelContainer).toHaveBeenCalledTimes(1);
    expect(mocks.createInstagramReelContainer).toHaveBeenCalledWith(IG_USER_ID, 'ig-token', {
      videoUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4',
      caption: 'My reel\n\n#travel',
    });
    expect(mocks.publishInstagramContainer).toHaveBeenCalledWith(IG_USER_ID, 'ig-token', 'container-1');
    const targetUpdates = updatesFor(db, 'cross_post_targets');
    expect(targetUpdates).toContainEqual({ status: 'processing' });
    expect(targetUpdates).toContainEqual(
      expect.objectContaining({ fields: expect.objectContaining({ _containerId: 'container-1' }) })
    );
    expect(targetUpdates).toContainEqual(
      expect.objectContaining({
        status: 'published',
        platform_post_id: 'media-1',
        platform_post_url: 'https://www.instagram.com/reel/ABC/',
        error_message: null,
      })
    );
    expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: 'published' });
  });

  it('reuses the container id on retry instead of creating a second container', async () => {
    setupDb(
      baseTarget({ status: 'processing', fields: { caption: 'My reel', hashtags: ['travel'], _containerId: 'container-1' } }),
      baseDraft(),
      baseAccount()
    );
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'FINISHED' });
    mocks.publishInstagramContainer.mockResolvedValue({ mediaId: 'media-1' });
    mocks.getInstagramMediaPermalink.mockResolvedValue({ permalinkUrl: null });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.createInstagramReelContainer).not.toHaveBeenCalled();
    expect(mocks.publishInstagramContainer).toHaveBeenCalledWith(IG_USER_ID, 'ig-token', 'container-1');
  });

  it('throws CrossPostStillProcessing while the container is IN_PROGRESS', async () => {
    setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'IN_PROGRESS' });

    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toBeInstanceOf(CrossPostStillProcessing);
    expect(mocks.publishInstagramContainer).not.toHaveBeenCalled();
  });

  it('fails the target with the gate message when the permission is missing', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount(), [{ status: 'failed' }]);
    mocks.createInstagramReelContainer.mockRejectedValue(
      new NonRetryableMetaError(GATE_MESSAGE, 200, undefined)
    );

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.pauseAccount).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('App Review') })
    );
    expect(updatesFor(db, 'cross_post_drafts')).toContainEqual({ status: 'failed' });
  });

  it('pauses the IG account and fails the target on a policy block (code 368)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockRejectedValue(
      new AccountPausedMetaError('Temporarily blocked', 368, undefined)
    );

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.pauseAccount).toHaveBeenCalledWith(ACCOUNT_ID, expect.stringContaining('368'));
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed' })
    );
  });

  it('fails the target terminally when the account is missing or inactive', async () => {
    const db = setupDb(baseTarget(), baseDraft(), null, [{ status: 'failed' }]);
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.createInstagramReelContainer).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed' })
    );
  });

  it('fails the target terminally on a tenant mismatch (account belongs to another user)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount({ user_id: 'user-2' }));
    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });
    expect(mocks.createInstagramReelContainer).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('does not belong') })
    );
  });

  it('fails the target when the container reports ERROR', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'ERROR' });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.publishInstagramContainer).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('could not process') })
    );
  });

  it('fails the target when the container EXPIRED', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'EXPIRED' });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('expired') })
    );
  });

  it('marks published without a link when the container is already PUBLISHED', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'PUBLISHED' });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.publishInstagramContainer).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'published', error_message: null })
    );
  });

  it('skips the container + publish when a media id already exists (publish response was lost)', async () => {
    const db = setupDb(baseTarget({ status: 'processing', platform_post_id: 'media-1' }), baseDraft(), baseAccount());
    mocks.getInstagramMediaPermalink.mockResolvedValue({ permalinkUrl: 'https://www.instagram.com/reel/ABC/' });

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(mocks.createInstagramReelContainer).not.toHaveBeenCalled();
    expect(mocks.publishInstagramContainer).not.toHaveBeenCalled();
    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'published', platform_post_url: 'https://www.instagram.com/reel/ABC/' })
    );
  });

  it('throws AccountOnPause when the account is paused (engine reschedules, no attempt)', async () => {
    setupDb(baseTarget(), baseDraft(), baseAccount({ paused_until: new Date(Date.now() + 60_000).toISOString() }));
    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toMatchObject({ name: 'AccountOnPause' });
    expect(mocks.createInstagramReelContainer).not.toHaveBeenCalled();
  });

  it('rethrows transient container errors so the engine retries with backoff', async () => {
    setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockRejectedValue(new Error('socket hang up'));
    await expect(
      processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID })
    ).rejects.toThrow('socket hang up');
  });

  it('still marks published when the permalink fetch fails (best effort)', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());
    mocks.createInstagramReelContainer.mockResolvedValue({ containerId: 'container-1' });
    mocks.getInstagramContainerStatus.mockResolvedValue({ status: 'FINISHED' });
    mocks.publishInstagramContainer.mockResolvedValue({ mediaId: 'media-1' });
    mocks.getInstagramMediaPermalink.mockRejectedValue(new Error('boom'));

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'published', platform_post_id: 'media-1', platform_post_url: null })
    );
  });
});
