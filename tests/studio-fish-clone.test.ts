/**
 * Area — Creator Studio Fish Audio voice cloning
 * (/api/studio/voiceover/fish-clone + src/lib/studio/fishAudio
 * clone client + src/lib/studio/fishClones storage).
 *
 * Pins:
 *  - clone create posts multipart to POST /model with type=tts,
 *    visibility=private ALWAYS, train_mode=fast, voices=@file and
 *    the matching transcript as texts; error mapping 401/402/429.
 *  - get/delete model: state polling + 404-as-already-gone delete.
 *  - storage helpers map 42P01 (migration not applied) to
 *    missing_table and everything else to unavailable.
 *  - route: unauth → 401; missing file / consent / bad title → 400;
 *    no key → 200 not_configured; 3 clones → clone_limit_reached;
 *    DB insert failure after a Fish create deletes the Fish model
 *    again (no orphan); GET list + GET ?id= polls Fish and stores
 *    the new state; DELETE removes the Fish model and the row.
 * Auth, logger and the service client are mocked; global fetch is
 * stubbed for Fish. No real key exists here and none is needed.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockGetAuthenticatedUser } = vi.hoisted(() => ({
  mockGetAuthenticatedUser: vi.fn(),
}));

const { mockCreateServiceClient } = vi.hoisted(() => ({
  mockCreateServiceClient: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: (req: Request) => mockGetAuthenticatedUser(req),
  unauthorized: () => Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));

vi.mock('@/lib/logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: (...args: unknown[]) =>
    mockCreateServiceClient(...args),
}));

import {
  FISH_MODEL_URL,
  FishError,
  clearFishPreviewCache,
  createFishVoiceClone,
  deleteFishVoiceModel,
  getFishPreview,
  getFishVoiceModel,
} from '@/lib/studio/fishAudio';
import {
  FishCloneStorageError,
  countClonedVoices,
  deleteClonedVoice,
  getClonedVoice,
  insertClonedVoice,
  listClonedVoices,
  updateClonedVoiceState,
} from '@/lib/studio/fishClones';
import {
  DELETE,
  GET,
  POST,
} from '@/app/api/studio/voiceover/fish-clone/route';

const ORIGINAL_KEY = process.env['FISH_AUDIO_API_KEY'];
let userSeq = 0;

function authedUser() {
  userSeq += 1;
  return { id: `clone-user-${userSeq}`, email: `c${userSeq}@example.test` };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function fishModelResponse(
  body: Record<string, unknown>,
  status = 200
): Response {
  return jsonResponse(body, status);
}

/** Chainable fake Supabase client for the storage helpers / route. */
function makeFakeDb(opts: {
  listRows?: Record<string, unknown>[];
  listError?: { code: string; message: string } | null;
  getRow?: Record<string, unknown> | null;
  count?: number;
  insertResult?: Record<string, unknown> | null;
  insertError?: { code: string; message: string } | null;
} = {}) {
  const calls: {
    insert: Record<string, unknown>[];
    update: Record<string, unknown>[];
    deleted: boolean;
  } = { insert: [], update: [], deleted: false };
  const from = vi.fn(() => {
    const b: Record<string, unknown> = {};
    b['select'] = vi.fn(() => b);
    b['eq'] = vi.fn(() => b);
    b['order'] = vi.fn(() => b);
    b['maybeSingle'] = vi.fn(async () => ({
      data: opts.getRow ?? null,
      error: null,
    }));
    b['single'] = vi.fn(async () => {
      if (opts.insertError) return { data: null, error: opts.insertError };
      return { data: opts.insertResult ?? null, error: null };
    });
    b['insert'] = vi.fn((row: Record<string, unknown>) => {
      calls.insert.push(row);
      return b;
    });
    b['update'] = vi.fn((patch: Record<string, unknown>) => {
      calls.update.push(patch);
      return b;
    });
    b['delete'] = vi.fn(() => {
      calls.deleted = true;
      return b;
    });
    // Awaiting the builder itself resolves the list/count query.
    (b as Record<string, unknown>)['then'] = (
      res: (v: unknown) => void,
      rej: (e: unknown) => void
    ) =>
      Promise.resolve(
        opts.listError
          ? { data: null, error: opts.listError, count: null }
          : {
              data: opts.listRows ?? [],
              error: null,
              count: opts.count ?? 0,
            }
      ).then(res, rej);
    return b;
  });
  return { from, calls };
}

beforeEach(() => {
  mockGetAuthenticatedUser.mockReset();
  mockCreateServiceClient.mockReset();
  clearFishPreviewCache();
  delete process.env['FISH_AUDIO_API_KEY'];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (ORIGINAL_KEY === undefined) delete process.env['FISH_AUDIO_API_KEY'];
  else process.env['FISH_AUDIO_API_KEY'] = ORIGINAL_KEY;
});

describe('Fish clone client (fishAudio.ts)', () => {
  it('creates a private fast model with the sample + transcript', async () => {
    const fetchFn = vi.fn(async () =>
      fishModelResponse({
        _id: 'abcdef0123456789abcdef0123456789',
        title: 'My voice',
        state: 'trained',
      })
    );
    const audio = new Uint8Array([1, 2, 3, 4]).buffer;
    const model = await createFishVoiceClone({
      apiKey: 'test-key',
      title: 'My voice',
      audio,
      filename: 'sample.wav',
      contentType: 'audio/wav',
      transcript: 'hello transcript',
      fetchFn,
    });
    expect(model).toEqual({
      id: 'abcdef0123456789abcdef0123456789',
      title: 'My voice',
      state: 'trained',
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const call = fetchFn.mock.calls[0];
    expect(call).toBeDefined();
    const [url, init] = call as unknown as [string, RequestInit];
    expect(url).toBe(FISH_MODEL_URL);
    expect(init.method).toBe('POST');
    expect(
      (init.headers as Record<string, string>)['Authorization']
    ).toBe('Bearer test-key');
    const form = init.body as FormData;
    expect(form.get('type')).toBe('tts');
    expect(form.get('title')).toBe('My voice');
    expect(form.get('visibility')).toBe('private');
    expect(form.get('train_mode')).toBe('fast');
    expect(form.get('texts')).toBe('hello transcript');
    const file = form.get('voices') as File;
    expect(file).toBeInstanceOf(File);
    expect(file.name).toBe('sample.wav');
  });

  it('maps Fish clone errors to unauthorized / quota / rate_limited', async () => {
    for (const [status, code] of [
      [401, 'unauthorized'],
      [402, 'quota'],
      [429, 'rate_limited'],
    ] as const) {
      const fetchFn = vi.fn(async () =>
        fishModelResponse({ status, message: 'nope' }, status)
      );
      await expect(
        createFishVoiceClone({
          apiKey: 'test-key',
          title: 'My voice',
          audio: new Uint8Array([1]).buffer,
          filename: 'sample.wav',
          contentType: 'audio/wav',
          fetchFn,
        })
      ).rejects.toMatchObject({ code });
    }
  });

  it('fetches one model for polling and deletes (404 = already gone)', async () => {
    const getFn = vi.fn(async () =>
      fishModelResponse({
        _id: 'abcdef0123456789abcdef0123456789',
        title: 'My voice',
        state: 'created',
      })
    );
    const model = await getFishVoiceModel({
      apiKey: 'test-key',
      id: 'abcdef0123456789abcdef0123456789',
      fetchFn: getFn,
    });
    expect(model.state).toBe('created');
    expect(getFn).toHaveBeenCalledTimes(1);
    const getCalls = getFn.mock.calls as unknown as [string][];
    expect(getCalls[0]?.[0]).toBe(
      `${FISH_MODEL_URL}/abcdef0123456789abcdef0123456789`
    );

    const delFn = vi.fn(async () => new Response(null, { status: 200 }));
    await expect(
      deleteFishVoiceModel({
        apiKey: 'test-key',
        id: 'abcdef0123456789abcdef0123456789',
        fetchFn: delFn,
      })
    ).resolves.toEqual({ existed: true });

    const del404 = vi.fn(async () => new Response(null, { status: 404 }));
    await expect(
      deleteFishVoiceModel({
        apiKey: 'test-key',
        id: 'abcdef0123456789abcdef0123456789',
        fetchFn: del404,
      })
    ).resolves.toEqual({ existed: false });
  });

  it('previews a non-catalogue (clone) voice with the stored language', async () => {
    const fetchFn = vi.fn(async () => {
      const bytes = new Uint8Array([0x49, 0x44, 0x33]).buffer;
      return new Response(bytes, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      });
    });
    const result = await getFishPreview({
      apiKey: 'test-key',
      voiceId: 'abcdef0123456789abcdef0123456789',
      sampleLanguage: 'hi',
      fetchFn,
    });
    expect(result.cached).toBe(false);
    const previewCall = fetchFn.mock.calls[0];
    expect(previewCall).toBeDefined();
    const [, init] = previewCall as unknown as [string, RequestInit];
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(body['reference_id']).toBe('abcdef0123456789abcdef0123456789');
    expect(typeof body['text']).toBe('string');
    expect((body['text'] as string).length).toBeGreaterThan(20);

    await expect(
      getFishPreview({
        apiKey: 'test-key',
        voiceId: 'abcdef0123456789abcdef0123456789',
        fetchFn,
      })
    ).rejects.toMatchObject({ code: 'bad_response' });
  });
});

describe('Fish clone storage (fishClones.ts)', () => {
  const ROW = {
    id: 'row-1',
    user_id: 'user-1',
    fish_voice_id: 'abcdef0123456789abcdef0123456789',
    title: 'My voice',
    state: 'trained',
    sample_language: 'en',
    created_at: '2026-12-02T00:00:00Z',
  };

  it('lists, counts, gets, inserts, updates and deletes rows', async () => {
    const db = makeFakeDb({
      listRows: [ROW],
      getRow: ROW,
      count: 1,
      insertResult: ROW,
    });
    const client = db as unknown as Parameters<
      typeof listClonedVoices
    >[0];
    expect(await listClonedVoices(client, 'user-1')).toHaveLength(1);
    expect(await countClonedVoices(client, 'user-1')).toBe(1);
    expect(await getClonedVoice(client, 'user-1', ROW.fish_voice_id)).toEqual(
      ROW
    );
    expect(
      await insertClonedVoice(client, {
        user_id: 'user-1',
        fish_voice_id: ROW.fish_voice_id,
        title: 'My voice',
        state: 'created',
        sample_language: 'en',
      })
    ).toEqual(ROW);
    await updateClonedVoiceState(client, 'user-1', ROW.fish_voice_id, 'trained');
    expect(db.calls.update).toEqual([{ state: 'trained' }]);
    await deleteClonedVoice(client, 'user-1', ROW.fish_voice_id);
    expect(db.calls.deleted).toBe(true);
  });

  it('maps 42P01 to missing_table and other errors to unavailable', async () => {
    const missing = makeFakeDb({
      listError: { code: '42P01', message: 'relation does not exist' },
    });
    const missingClient = missing as unknown as Parameters<
      typeof listClonedVoices
    >[0];
    const err = await listClonedVoices(missingClient, 'user-1').catch(
      (e: unknown) => e
    );
    expect(err).toBeInstanceOf(FishCloneStorageError);
    expect((err as FishCloneStorageError).code).toBe('missing_table');

    const broken = makeFakeDb({
      listError: { code: '500', message: 'boom' },
    });
    const brokenClient = broken as unknown as Parameters<
      typeof listClonedVoices
    >[0];
    await expect(listClonedVoices(brokenClient, 'user-1')).rejects.toMatchObject({
      code: 'unavailable',
    });
  });
});

describe('Fish clone route', () => {
  function cloneRequest(
    body: FormData,
    user = authedUser()
  ): { req: Request; user: ReturnType<typeof authedUser> } {
    mockGetAuthenticatedUser.mockResolvedValue(user);
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    return {
      req: new Request('http://localhost/api/studio/voiceover/fish-clone', {
        method: 'POST',
        body,
      }),
      user,
    };
  }

  function cloneForm(overrides: Record<string, string | File> = {}): FormData {
    const form = new FormData();
    form.append(
      'audio',
      new File([new Uint8Array([1, 2, 3])], 'sample.wav', {
        type: 'audio/wav',
      })
    );
    form.append('title', 'My voice');
    form.append('consent', 'true');
    form.append('sample_language', 'en');
    for (const [k, v] of Object.entries(overrides)) {
      form.delete(k);
      form.append(k, v);
    }
    return form;
  }

  it('returns 401 when unauthenticated (GET, POST, DELETE)', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);
    const get = new Request(
      'http://localhost/api/studio/voiceover/fish-clone',
      { method: 'GET' }
    );
    expect((await GET(get)).status).toBe(401);
    const post = new Request(
      'http://localhost/api/studio/voiceover/fish-clone',
      { method: 'POST', body: cloneForm() }
    );
    expect((await POST(post)).status).toBe(401);
    const del = new Request(
      'http://localhost/api/studio/voiceover/fish-clone?id=x',
      { method: 'DELETE' }
    );
    expect((await DELETE(del)).status).toBe(401);
  });

  it('rejects a missing file, a missing consent and a bad title', async () => {
    const noFile = new FormData();
    noFile.append('title', 'My voice');
    noFile.append('consent', 'true');
    const { req: r1 } = cloneRequest(noFile);
    expect((await POST(r1)).status).toBe(400);

    const noConsent = cloneForm({ consent: 'false' });
    const { req: r2 } = cloneRequest(noConsent);
    expect((await POST(r2)).status).toBe(400);

    const noTitle = cloneForm({ title: '' });
    const { req: r3 } = cloneRequest(noTitle);
    expect((await POST(r3)).status).toBe(400);
  });

  it('returns not_configured with no key and never calls Fish', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    delete process.env['FISH_AUDIO_API_KEY'];
    const fetchFn = vi.fn(async () => fishModelResponse({}));
    vi.stubGlobal('fetch', fetchFn);
    const req = new Request(
      'http://localhost/api/studio/voiceover/fish-clone',
      { method: 'POST', body: cloneForm() }
    );
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: false, code: 'not_configured' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refuses a fourth clone (clone_limit_reached)', async () => {
    const db = makeFakeDb({ count: 3 });
    mockCreateServiceClient.mockReturnValue(db);
    const { req } = cloneRequest(cloneForm());
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: false,
      code: 'clone_limit_reached',
    });
  });

  it('creates the Fish model, saves the row and returns id + state', async () => {
    const row = {
      id: 'row-1',
      user_id: 'clone-user-1',
      fish_voice_id: 'abcdef0123456789abcdef0123456789',
      title: 'My voice',
      state: 'trained',
      sample_language: 'en',
      created_at: '2026-12-02T00:00:00Z',
    };
    const db = makeFakeDb({ count: 0, insertResult: row });
    mockCreateServiceClient.mockReturnValue(db);
    const fetchFn = vi.fn(async () =>
      fishModelResponse({
        _id: 'abcdef0123456789abcdef0123456789',
        title: 'My voice',
        state: 'trained',
      })
    );
    vi.stubGlobal('fetch', fetchFn);
    const { req } = cloneRequest(cloneForm());
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['id']).toBe('abcdef0123456789abcdef0123456789');
    expect(body['state']).toBe('trained');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(db.calls.insert).toHaveLength(1);
    expect(db.calls.insert[0]?.['fish_voice_id']).toBe(
      'abcdef0123456789abcdef0123456789'
    );
  });

  it('deletes the Fish model again when the DB insert fails (no orphan)', async () => {
    const db = makeFakeDb({
      count: 0,
      insertError: { code: '23505', message: 'duplicate key' },
    });
    mockCreateServiceClient.mockReturnValue(db);
    const calls: string[] = [];
    const fetchFn = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if ((init?.method ?? 'GET') === 'DELETE') {
        return new Response(null, { status: 200 });
      }
      return fishModelResponse({
        _id: 'abcdef0123456789abcdef0123456789',
        title: 'My voice',
        state: 'trained',
      });
    });
    vi.stubGlobal('fetch', fetchFn);
    const { req } = cloneRequest(cloneForm());
    const res = await POST(req);
    expect(await res.json()).toEqual({
      ok: false,
      code: 'clone_storage_unavailable',
    });
    expect(
      calls.some((c) => c.startsWith(`DELETE ${FISH_MODEL_URL}/`))
    ).toBe(true);
  });

  it('lists clones and reports a missing table honestly', async () => {
    const row = {
      id: 'row-1',
      user_id: 'clone-user-1',
      fish_voice_id: 'abcdef0123456789abcdef0123456789',
      title: 'My voice',
      state: 'trained',
      sample_language: 'en',
      created_at: '2026-12-02T00:00:00Z',
    };
    const db = makeFakeDb({ listRows: [row] });
    mockCreateServiceClient.mockReturnValue(db);
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    const req = new Request(
      'http://localhost/api/studio/voiceover/fish-clone',
      { method: 'GET' }
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      clones: { id: string; title: string }[];
    };
    expect(body.ok).toBe(true);
    expect(body.clones).toHaveLength(1);
    expect(body.clones[0]?.id).toBe('abcdef0123456789abcdef0123456789');

    const missing = makeFakeDb({
      listError: { code: '42P01', message: 'relation does not exist' },
    });
    mockCreateServiceClient.mockReturnValue(missing);
    const res2 = await GET(req);
    expect(await res2.json()).toEqual({
      ok: false,
      code: 'clone_storage_unavailable',
    });
  });

  it('polls Fish for status and stores the new state', async () => {
    const row = {
      id: 'row-1',
      user_id: 'clone-user-1',
      fish_voice_id: 'abcdef0123456789abcdef0123456789',
      title: 'My voice',
      state: 'created',
      sample_language: 'en',
      created_at: '2026-12-02T00:00:00Z',
    };
    const db = makeFakeDb({ getRow: row });
    mockCreateServiceClient.mockReturnValue(db);
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const fetchFn = vi.fn(async () =>
      fishModelResponse({
        _id: 'abcdef0123456789abcdef0123456789',
        title: 'My voice',
        state: 'trained',
      })
    );
    vi.stubGlobal('fetch', fetchFn);
    const req = new Request(
      'http://localhost/api/studio/voiceover/fish-clone?id=abcdef0123456789abcdef0123456789',
      { method: 'GET' }
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      clone: { state: string };
    };
    expect(body.ok).toBe(true);
    expect(body.clone.state).toBe('trained');
    expect(db.calls.update).toEqual([{ state: 'trained' }]);
  });

  it('deletes the Fish model and the row', async () => {
    const row = {
      id: 'row-1',
      user_id: 'clone-user-1',
      fish_voice_id: 'abcdef0123456789abcdef0123456789',
      title: 'My voice',
      state: 'trained',
      sample_language: 'en',
      created_at: '2026-12-02T00:00:00Z',
    };
    const db = makeFakeDb({ getRow: row });
    mockCreateServiceClient.mockReturnValue(db);
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const fetchFn = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchFn);
    const req = new Request(
      'http://localhost/api/studio/voiceover/fish-clone?id=abcdef0123456789abcdef0123456789',
      { method: 'DELETE' }
    );
    const res = await DELETE(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deleted: true });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(
      (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1]?.method
    ).toBe('DELETE');
    expect(db.calls.deleted).toBe(true);
  });
});
