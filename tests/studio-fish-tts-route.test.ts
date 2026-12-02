/**
 * Area — Creator Studio Fish Audio TTS route
 * (/api/studio/voiceover/fish-tts).
 *
 * Pins the typed degradation contract the client relies on:
 *  - unauthenticated → 401 (the app's standard unauthorized response)
 *  - invalid body / unknown voice / text over 5000 chars → 400
 *  - no FISH_AUDIO_API_KEY configured → 200 { code: 'not_configured' }
 *  - GET reports { configured } without ever exposing the key
 *  - mocked Fish success → 200 audio/mpeg bytes, X-Fish-Cached 0
 *    then 1 (the preview cache serves the second call, no Fish call)
 *  - Fish 402 → 200 { code: 'quota_reached' } (paid model is NEVER
 *    auto-used); 401 → 'unauthorized'; 429 → 'rate_limited';
 *    500 → 'fish_unavailable'
 *  - the route's own per-user generate limiter → 429 after 3/min
 * Auth and the logger are mocked; global fetch is stubbed. No real
 * key exists in this environment and none is needed.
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

// The TTS route looks up unknown voice ids in the clone table; in
// these tests no clone exists, so the fake client returns no rows.
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: (...args: unknown[]) =>
    mockCreateServiceClient(...args),
}));

vi.mock('@/lib/logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

import { GET, POST } from '@/app/api/studio/voiceover/fish-tts/route';
import { clearFishPreviewCache } from '@/lib/studio/fishAudio';

const ORIGINAL_KEY = process.env['FISH_AUDIO_API_KEY'];
let userSeq = 0;

const BUNTY = '6366ea69a97d41ada9eb855a64e56fba';
const SARAH = '933563129e564b19a115bedd57b7406a';

function authedUser() {
  userSeq += 1;
  return { id: `fish-user-${userSeq}`, email: `u${userSeq}@example.test` };
}

function postRequest(body: unknown) {
  return new Request('http://localhost/api/studio/voiceover/fish-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function getRequest() {
  return new Request('http://localhost/api/studio/voiceover/fish-tts', {
    method: 'GET',
  });
}

const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]);

function fishOk() {
  return new Response(MP3.buffer.slice(0), {
    status: 200,
    headers: { 'Content-Type': 'audio/mpeg' },
  });
}

function fishError(status: number, message = 'Fish error') {
  return new Response(JSON.stringify({ status, message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  mockGetAuthenticatedUser.mockReset();
  clearFishPreviewCache();
  delete process.env['FISH_AUDIO_API_KEY'];
  vi.unstubAllGlobals();
  const maybeSingle = vi.fn(async () => ({ data: null, error: null }));
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    maybeSingle,
    single: vi.fn(async () => ({ data: null, error: null })),
  };
  mockCreateServiceClient.mockReset();
  mockCreateServiceClient.mockReturnValue({
    from: vi.fn(() => builder),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (ORIGINAL_KEY === undefined) delete process.env['FISH_AUDIO_API_KEY'];
  else process.env['FISH_AUDIO_API_KEY'] = ORIGINAL_KEY;
});

describe('auth + config', () => {
  it('returns 401 when unauthenticated (GET and POST)', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);
    expect((await GET(getRequest())).status).toBe(401);
    expect(
      (await POST(postRequest({ mode: 'preview', voiceId: BUNTY }))).status
    ).toBe(401);
  });

  it('GET reports configured=false with no key, true with a key', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    const off = await GET(getRequest());
    expect(off.status).toBe(200);
    expect(await off.json()).toEqual({ ok: true, configured: false });

    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const on = await GET(getRequest());
    expect(await on.json()).toEqual({ ok: true, configured: true });
  });

  it('returns 200 not_configured with no key and never calls Fish', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    const fetchFn = vi.fn(async () => fishOk());
    vi.stubGlobal('fetch', fetchFn);
    const res = await POST(
      postRequest({ mode: 'preview', voiceId: BUNTY })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: false, code: 'not_configured' });
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('validation', () => {
  it('rejects an invalid body, an unknown voice and over-long text', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    vi.stubGlobal('fetch', vi.fn(async () => fishOk()));

    expect((await POST(postRequest({ mode: 'nope' })))).toHaveProperty(
      'status',
      400
    );
    expect(
      (await POST(postRequest({ mode: 'preview', voiceId: 'nope' }))).status
    ).toBe(400);
    expect(
      (
        await POST(
          postRequest({
            mode: 'generate',
            voiceId: BUNTY,
            text: 'x'.repeat(5001),
          })
        )
      ).status
    ).toBe(400);
    expect(
      (
        await POST(
          postRequest({ mode: 'generate', voiceId: BUNTY, text: '   ' })
        )
      ).status
    ).toBe(400);
  });
});

describe('preview', () => {
  it('returns MP3 bytes with X-Fish-Cached 0, then 1 from cache', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const fetchFn = vi.fn(async () => fishOk());
    vi.stubGlobal('fetch', fetchFn);

    const first = await POST(postRequest({ mode: 'preview', voiceId: BUNTY }));
    expect(first.status).toBe(200);
    expect(first.headers.get('Content-Type')).toContain('audio/mpeg');
    expect(first.headers.get('X-Fish-Cached')).toBe('0');
    expect((await first.arrayBuffer()).byteLength).toBeGreaterThan(0);
    expect(fetchFn).toHaveBeenCalledTimes(1);

    const second = await POST(
      postRequest({ mode: 'preview', voiceId: BUNTY })
    );
    expect(second.headers.get('X-Fish-Cached')).toBe('1');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('sends the model header exactly as s2.1-pro-free', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const fetchFn = vi.fn(async () => fishOk());
    vi.stubGlobal('fetch', fetchFn);
    await POST(postRequest({ mode: 'preview', voiceId: SARAH }));
    const [, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit & { headers: Record<string, string> },
    ];
    expect(init.headers['model']).toBe('s2.1-pro-free');
    expect(init.headers['Authorization']).toBe('Bearer test-key');
  });
});

describe('generate', () => {
  it('returns MP3 bytes for a valid generate request', async () => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    const fetchFn = vi.fn(async () => fishOk());
    vi.stubGlobal('fetch', fetchFn);
    const res = await POST(
      postRequest({ mode: 'generate', voiceId: SARAH, text: 'Hello world' })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('audio/mpeg');
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(0);
    const [, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit & { headers: Record<string, string> },
    ];
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(body['text']).toBe('Hello world');
    expect(body['reference_id']).toBe(SARAH);
  });

  it('rate-limits generate at 3 per minute per user', async () => {
    const user = authedUser();
    mockGetAuthenticatedUser.mockResolvedValue(user);
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    vi.stubGlobal('fetch', vi.fn(async () => fishOk()));
    for (let i = 0; i < 3; i++) {
      const res = await POST(
        postRequest({ mode: 'generate', voiceId: BUNTY, text: `Take ${i}` })
      );
      expect(res.status).toBe(200);
    }
    const limited = await POST(
      postRequest({ mode: 'generate', voiceId: BUNTY, text: 'Take 3' })
    );
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({
      ok: false,
      code: 'rate_limited',
    });
  });
});

describe('Fish provider degradations', () => {
  it.each([
    [402, 'quota_reached'],
    [401, 'unauthorized'],
    [429, 'rate_limited'],
    [500, 'fish_unavailable'],
  ])('Fish %s → 200 { code: %s } (never spends money)', async (status, code) => {
    mockGetAuthenticatedUser.mockResolvedValue(authedUser());
    process.env['FISH_AUDIO_API_KEY'] = 'test-key';
    vi.stubGlobal('fetch', vi.fn(async () => fishError(status)));
    const res = await POST(
      postRequest({ mode: 'generate', voiceId: BUNTY, text: 'Hello' })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: false, code });
  });
});
