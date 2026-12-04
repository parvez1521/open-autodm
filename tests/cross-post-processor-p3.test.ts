/**
 * LinkedIn removal tests (platform removed 2026-12-05, owner
 * order): a stored LinkedIn target now fails terminally with the
 * registry's not-available reason — no LinkedIn branch runs at all.
 * The Supabase client, token crypto and env are mocked.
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
  fakeDb: null as unknown as FakeDb,
}));

vi.mock('../src/lib/supabase/service', () => ({
  createServiceClient: () => mocks.fakeDb,
}));
vi.mock('../src/lib/crypto', () => ({
  decrypt: () => 'li-token',
  encrypt: (plain: string) => `enc-new-${plain}`,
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
vi.mock('../src/lib/youtube/publish', () => ({
  uploadYouTubeVideo: mocks.uploadYouTubeVideo,
  assertYouTubeDailyCap: mocks.assertYouTubeDailyCap,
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

const TARGET_ID = 'target-li-1';
const DRAFT_ID = 'draft-1';
const ACCOUNT_ID = 'li-account-1';
const VIDEO_URL =
  'https://example.supabase.co/storage/v1/object/public/cross-post-videos/user-1/draft-1/clip.mp4';

function baseTarget(overrides: Row = {}): Row {
  return {
    id: TARGET_ID,
    draft_id: DRAFT_ID,
    platform: 'linkedin',
    social_account_id: ACCOUNT_ID,
    status: 'pending',
    attempts: 0,
    fields: {
      title: 'How to automate your DMs',
      commentary: 'A quick guide.',
      hashtags: ['tech'],
      visibility: 'PUBLIC',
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
    platform: 'linkedin',
    platform_user_id: 'person-123',
    display_name: 'Parvez Siddiqui',
    is_active: true,
    access_token_encrypted: 'enc-access',
    refresh_token_encrypted: null,
    token_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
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

describe('processCrossPostJob — LinkedIn removed (2026-12-05)', () => {
  it('fails a stored LinkedIn target terminally with the not-available reason', async () => {
    const db = setupDb(baseTarget(), baseDraft(), baseAccount());

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    const failed = updatesFor(db, 'cross_post_targets').find((u) => u.status === 'failed');
    expect(String(failed?.error_message)).toBe("Platform 'linkedin' is not available yet.");
  });

  it('fails the target even when the account is connected and the token is fresh', async () => {
    // The removal is at the registry level: no LinkedIn branch runs at
    // all, so account state no longer matters.
    const db = setupDb(baseTarget(), baseDraft(), baseAccount(), [{ status: 'failed' }]);

    await processCrossPostJob({ kind: 'cross_post', targetId: TARGET_ID, draftId: DRAFT_ID });

    expect(updatesFor(db, 'cross_post_targets')).toContainEqual(
      expect.objectContaining({ status: 'failed', error_message: expect.stringContaining('not available') })
    );
  });
});
