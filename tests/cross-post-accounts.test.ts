/**
 * Cross-posting module accounts-route tests: POST /api/publish/accounts
 * (pointer-only since the token platforms were removed 2026-12-02)
 * and GET (list, tokens never returned).
 *
 * Auth, the Supabase client and the workspace gate are mocked — this
 * file pins the route's decisions: no platform connects by pasted
 * token any more; OAuth platforms are rejected with a pointer to
 * their connect button, Facebook/Instagram with a dashboard pointer,
 * X as paid-only, and removed/unknown platforms as unknown.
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
vi.mock('../src/lib/tenancy/context', () => ({
  listMembershipsForUser: () => Promise.resolve([]),
  resolveWorkspaceContext: () => Promise.resolve({}),
  requireWorkspaceRole: () => undefined,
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
  // Nothing to reset — the route makes no publisher calls any more.
});

describe('POST /api/publish/accounts', () => {
  it('rejects OAuth platforms with a pointer to their connect button', async () => {
    setupDb(null);
    for (const platform of ['tiktok', 'threads', 'pinterest', 'youtube', 'linkedin']) {
      const res = await POST(jsonRequest({ platform, credentials: {} }));
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: string };
      expect(body.error).toMatch(/OAuth/);
    }
  });

  it('rejects Facebook and Instagram with a dashboard pointer', async () => {
    setupDb(null);
    for (const platform of ['facebook', 'instagram']) {
      const res = await POST(jsonRequest({ platform, credentials: {} }));
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: string };
      expect(body.error).toMatch(/dashboard/);
    }
  });

  it('rejects X as paid-only', async () => {
    setupDb(null);
    const res = await POST(jsonRequest({ platform: 'x', credentials: {} }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/paid-only/);
  });

  it('rejects the removed platforms as unknown, never half-connecting', async () => {
    const db = setupDb(null);
    for (const platform of ['reddit', 'telegram', 'bluesky', 'mastodon', 'discord', 'wordpress']) {
      const res = await POST(jsonRequest({ platform, credentials: {} }));
      expect(res.status).toBe(400);
      const body = (await res.json()) as { error: string };
      expect(body.error).toBe('Unknown platform.');
    }
    expect(db.calls.filter((c) => c.op === 'insert' || c.op === 'update')).toHaveLength(0);
  });

  it('rejects an unknown platform as unknown', async () => {
    setupDb(null);
    const res = await POST(jsonRequest({ platform: 'myspace', credentials: {} }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Unknown platform.');
  });

  it('rejects an invalid JSON body', async () => {
    setupDb(null);
    const res = await POST(
      new Request('https://opendm.test/api/publish/accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{bad',
      })
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Invalid request body.');
  });
});

describe('GET /api/publish/accounts', () => {
  it('lists accounts without ever returning tokens', async () => {
    setupDb(null, [
      {
        id: 'acc-1',
        user_id: 'user-1',
        platform: 'tiktok',
        platform_user_id: 'open-1',
        display_name: '@open-1',
        avatar_url: null,
        access_token_encrypted: 'enc-secret',
        refresh_token_encrypted: 'enc-refresh-secret',
        token_expires_at: null,
        scopes: null,
        metadata: {},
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
    expect(body.accounts[0]).toMatchObject({ platform: 'tiktok', display_name: '@open-1' });
  });

  it('reports OAuth setup readiness as booleans only, never secret values', async () => {
    const vars = [
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
      'LINKEDIN_CLIENT_ID',
      'LINKEDIN_CLIENT_SECRET',
      'PINTEREST_CLIENT_ID',
      'PINTEREST_CLIENT_SECRET',
      'TIKTOK_CLIENT_KEY',
      'TIKTOK_CLIENT_SECRET',
      'THREADS_CLIENT_ID',
      'THREADS_CLIENT_SECRET',
    ] as const;
    const saved = new Map<string, string | undefined>();
    for (const v of vars) {
      saved.set(v, process.env[v]);
      delete process.env[v];
    }
    try {
      setupDb(null, []);
      const unset = await GET(new Request('https://opendm.test/api/publish/accounts'));
      const unsetBody = (await unset.json()) as { configured: Record<string, boolean> };
      expect(unsetBody.configured).toEqual({
        youtube: false,
        linkedin: false,
        pinterest: false,
        tiktok: false,
        threads: false,
      });

      process.env['GOOGLE_CLIENT_ID'] = 'google-id';
      process.env['GOOGLE_CLIENT_SECRET'] = 'google-secret-value';
      process.env['LINKEDIN_CLIENT_ID'] = 'li-id';
      process.env['LINKEDIN_CLIENT_SECRET'] = 'li-secret-value';
      const set = await GET(new Request('https://opendm.test/api/publish/accounts'));
      const setBody = (await set.json()) as { configured: Record<string, boolean> };
      expect(setBody.configured).toEqual({
        youtube: true,
        linkedin: true,
        pinterest: false,
        tiktok: false,
        threads: false,
      });
      // No secret value ever leaves the server in this response.
      expect(JSON.stringify(setBody)).not.toContain('google-secret-value');
      expect(JSON.stringify(setBody)).not.toContain('li-secret-value');
    } finally {
      for (const v of vars) {
        if (saved.get(v) === undefined) delete process.env[v];
        else process.env[v] = saved.get(v)!;
      }
    }
  });
});
