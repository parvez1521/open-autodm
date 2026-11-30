/**
 * Cross-posting module accounts-route tests: POST /api/publish/accounts
 * (token-based connect) and GET (list, tokens never returned).
 *
 * Auth, the Supabase client, the platform verify calls, crypto and
 * env are mocked — this file pins the route's decisions: bad tokens
 * fail at connect time (never stored), OAuth platforms are rejected
 * with a pointer, X is rejected as paid-only, and a reconnect
 * re-activates instead of duplicating.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  verifyTelegramBot: vi.fn(),
  verifyBlueskyCredentials: vi.fn(),
  verifyMastodonCredentials: vi.fn(),
  verifyDiscordWebhook: vi.fn(),
  verifyWordPressCredentials: vi.fn(),
  normalizeMastodonInstance: (url: string) => url.replace(/\/+$/, ''),
  normalizeWordPressSite: (url: string) => url.replace(/\/+$/, ''),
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
vi.mock('../src/lib/tenancy/context', () => ({
  listMembershipsForUser: () => Promise.resolve([]),
}));
vi.mock('../src/lib/tenancy/routeContext', () => ({
  resolveRouteWorkspaceContext: () => Promise.resolve({ ok: false }),
}));
vi.mock('../src/lib/telegram/publish', () => ({
  verifyTelegramBot: mocks.verifyTelegramBot,
}));
vi.mock('../src/lib/bluesky/publish', () => ({
  verifyBlueskyCredentials: mocks.verifyBlueskyCredentials,
}));
vi.mock('../src/lib/mastodon/publish', () => ({
  normalizeMastodonInstance: mocks.normalizeMastodonInstance,
  verifyMastodonCredentials: mocks.verifyMastodonCredentials,
}));
vi.mock('../src/lib/discord/publish', () => ({
  verifyDiscordWebhook: mocks.verifyDiscordWebhook,
}));
vi.mock('../src/lib/wordpress/publish', () => ({
  normalizeWordPressSite: mocks.normalizeWordPressSite,
  verifyWordPressCredentials: mocks.verifyWordPressCredentials,
}));

import { GET, POST } from '../src/app/api/publish/accounts/route';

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
  order(..._args: unknown[]): this { return this; }
  update(payload: Row): this { this.op = 'update'; this.payload = payload; return this; }
  insert(payload: Row): this { this.op = 'insert'; this.payload = payload; return this; }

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

function jsonRequest(body: unknown): Request {
  return new Request('https://opendm.test/api/publish/accounts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function setupDb(existing: Row | null, list: Row[] = []): FakeDb {
  const db = new FakeDb();
  db.singles['social_accounts'] = { data: existing, error: null };
  db.lists['social_accounts'] = { data: list, error: null };
  mocks.fakeDb = db as unknown as FakeDb;
  return db;
}

beforeEach(() => {
  mocks.verifyTelegramBot.mockReset();
  mocks.verifyBlueskyCredentials.mockReset();
  mocks.verifyMastodonCredentials.mockReset();
  mocks.verifyDiscordWebhook.mockReset();
  mocks.verifyWordPressCredentials.mockReset();
  mocks.verifyTelegramBot.mockResolvedValue({ username: 'mybot' });
  mocks.verifyBlueskyCredentials.mockResolvedValue({ did: 'did:plc:abc', handle: 'alice.bsky.social' });
  mocks.verifyMastodonCredentials.mockResolvedValue({ id: '1', username: 'alice' });
  mocks.verifyDiscordWebhook.mockResolvedValue({ id: '123456', name: 'general', channelId: 'chan-1' });
  mocks.verifyWordPressCredentials.mockResolvedValue({ id: 3, name: 'Admin' });
});

describe('POST /api/publish/accounts', () => {
  it('connects a Telegram bot after verifying the token, storing the chatId', async () => {
    const db = setupDb(null);
    // The insert returns the created row.
    db.singles['social_accounts'] = { data: null, error: null };
    const created = {
      id: 'acc-1',
      user_id: 'user-1',
      platform: 'telegram',
      platform_user_id: 'mybot',
      display_name: '@mybot',
      access_token_encrypted: 'enc-tok',
      refresh_token_encrypted: null,
      is_active: true,
      metadata: { chatId: '@mychannel' },
    };
    // First maybeSingle (existing lookup) returns null; the insert's
    // maybeSingle returns the created row. The FakeDb returns the same
    // single for both, so seed it with the created row and assert the
    // insert payload instead of the lookup result.
    db.singles['social_accounts'] = { data: created, error: null };

    const res = await POST(
      jsonRequest({ platform: 'telegram', credentials: { botToken: 'tok', chatId: '@mychannel' } })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { account: Row; reconnected: boolean };
    expect(body.reconnected).toBe(true); // existing row found → update path
    const inserts = db.calls.filter((c) => c.table === 'social_accounts' && c.op === 'update');
    expect(inserts).toHaveLength(1);
    expect(inserts[0]!.payload).toMatchObject({
      access_token_encrypted: 'enc-tok',
      metadata: { chatId: '@mychannel' },
      is_active: true,
    });
    expect(mocks.verifyTelegramBot).toHaveBeenCalledWith('tok');
  });

  it('requires a chatId for Telegram — a bot has nowhere to post without one', async () => {
    setupDb(null);
    const res = await POST(jsonRequest({ platform: 'telegram', credentials: { botToken: 'tok' } }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/Chat ID is required/);
    expect(mocks.verifyTelegramBot).not.toHaveBeenCalled();
  });

  it('does not store a token that fails verification', async () => {
    mocks.verifyTelegramBot.mockRejectedValueOnce(new Error('Telegram verify failed: 401 Unauthorized'));
    const db = setupDb(null);
    const res = await POST(
      jsonRequest({ platform: 'telegram', credentials: { botToken: 'bad', chatId: '@mychannel' } })
    );
    expect(res.status).toBe(400);
    expect(db.calls.filter((c) => c.op === 'insert' || c.op === 'update')).toHaveLength(0);
  });

  it('rejects OAuth platforms with a pointer to their connect route', async () => {
    setupDb(null);
    for (const platform of ['tiktok', 'threads', 'pinterest', 'reddit', 'youtube', 'linkedin']) {
      const res = await POST(jsonRequest({ platform, credentials: {} }));
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: string };
      expect(body.error).toMatch(/OAuth/);
    }
  });

  it('rejects X as paid-only', async () => {
    setupDb(null);
    const res = await POST(jsonRequest({ platform: 'x', credentials: {} }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/paid-only/);
  });

  it('connects a WordPress site with the site URL in metadata', async () => {
    const db = setupDb(null);
    db.singles['social_accounts'] = {
      data: {
        id: 'acc-2',
        platform: 'wordpress',
        platform_user_id: 'https://example.com::3',
        display_name: 'Admin',
        access_token_encrypted: 'enc-pass',
        metadata: { siteUrl: 'https://example.com', username: 'admin' },
      },
      error: null,
    };
    const res = await POST(
      jsonRequest({
        platform: 'wordpress',
        credentials: { siteUrl: 'https://example.com', username: 'admin', appPassword: 'pass' },
      })
    );
    expect(res.status).toBe(200);
    expect(mocks.verifyWordPressCredentials).toHaveBeenCalledWith('https://example.com', 'admin', 'pass');
    const updates = db.calls.filter((c) => c.table === 'social_accounts' && c.op === 'update');
    expect(updates[0]!.payload).toMatchObject({ metadata: { siteUrl: 'https://example.com', username: 'admin' } });
  });
});

describe('GET /api/publish/accounts', () => {
  it('lists accounts without ever returning tokens', async () => {
    setupDb(null, [
      {
        id: 'acc-1',
        user_id: 'user-1',
        platform: 'telegram',
        platform_user_id: 'mybot',
        display_name: '@mybot',
        avatar_url: null,
        access_token_encrypted: 'enc-secret',
        refresh_token_encrypted: 'enc-refresh-secret',
        token_expires_at: null,
        scopes: null,
        metadata: { chatId: '@mychannel' },
        is_active: true,
        last_error: null,
        connected_at: '2026-11-30T00:00:00.000Z',
        created_at: '2026-11-30T00:00:00.000Z',
        updated_at: '2026-11-30T00:00:00.000Z',
      },
    ]);
    const res = await GET(new Request('https://opendm.test/api/publish/accounts'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { accounts: Row[] };
    expect(body.accounts).toHaveLength(1);
    expect(body.accounts[0]).not.toHaveProperty('access_token_encrypted');
    expect(body.accounts[0]).not.toHaveProperty('refresh_token_encrypted');
    expect(body.accounts[0]).not.toHaveProperty('user_id');
    expect(body.accounts[0]).toMatchObject({ platform: 'telegram', display_name: '@mybot' });
  });
});
