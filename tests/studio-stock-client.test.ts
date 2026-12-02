/**
 * Area — Creator Studio stock client fallback (2026-12-02).
 *
 * Pins the Stock Images fallback: when Pexels is not configured or
 * fails, image searches fall back to keyless Openverse images and
 * the panel learns the serving provider from the outcome. Videos
 * have no keyless source and keep the degradation; per-user limiter
 * refusals and signed-out are never fallen back.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockGetSession } = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
}));

vi.mock('@/lib/supabase/clients', () => ({
  createBrowserClient: () => ({
    auth: { getSession: () => mockGetSession() },
  }),
}));

import { searchOpenverseImages, searchPexels } from '@/lib/studio/stockClient';

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const PEXELS_OK = {
  ok: true,
  provider: 'pexels',
  providerUrl: 'https://www.pexels.com',
  licenseUrl: 'https://www.pexels.com/license/',
  items: [
    {
      id: 'px-1',
      media: 'image',
      title: 'Desk',
      pageUrl: 'https://www.pexels.com/photo/1/',
      creator: 'Jane Doe',
      previewUrl: 'https://images.pexels.com/1/medium.jpeg',
      assetUrl: 'https://images.pexels.com/1/large.jpeg',
    },
  ],
  totalResults: 1,
  page: 1,
  hasNext: false,
};

const OPENVERSE_IMAGES_OK = {
  ok: true,
  provider: 'openverse',
  providerUrl: 'https://openverse.org',
  items: [
    {
      id: 'ov-img-1',
      media: 'image',
      title: 'Desk setup',
      pageUrl: 'https://example.test/photos/desk-setup',
      creator: 'Carol Photos',
      previewUrl: 'https://api.openverse.org/v1/images/ov-img-1/thumb/',
      assetUrl: 'https://cdn.example.test/desk.jpg',
      licenseName: 'CC BY-SA 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    },
  ],
  resultCount: 1,
  page: 1,
  pageCount: 1,
};

function authedSession() {
  mockGetSession.mockResolvedValue({ data: { session: { access_token: 'test-token' } } });
}

function stubFetch(handler: (url: string) => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => handler(url))
  );
}

beforeEach(() => {
  mockGetSession.mockReset();
  authedSession();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchPexels — Pexels primary', () => {
  it('returns Pexels items with provider pexels when the route succeeds', async () => {
    stubFetch(() => jsonRes(PEXELS_OK));
    const out = await searchPexels({ media: 'image', query: 'desk' });
    expect(out).toMatchObject({ status: 'ok', provider: 'pexels', totalResults: 1 });
    if (out.status === 'ok') {
      expect(out.items).toHaveLength(1);
      expect(out.items[0]!.creator).toBe('Jane Doe');
    }
  });
});

describe('searchPexels — Openverse images fallback', () => {
  it('falls back to Openverse images when Pexels is not configured', async () => {
    const calls: string[] = [];
    stubFetch((url) => {
      calls.push(url);
      if (url.includes('/api/studio/pexels')) return jsonRes({ ok: false, code: 'not_configured' });
      return jsonRes(OPENVERSE_IMAGES_OK);
    });
    const out = await searchPexels({ media: 'image', query: 'desk' });
    expect(out).toMatchObject({ status: 'ok', provider: 'openverse', totalResults: 1 });
    if (out.status === 'ok') {
      expect(out.items[0]).toMatchObject({ id: 'ov-img-1', licenseName: 'CC BY-SA 2.0' });
      expect(out.hasNext).toBe(false);
    }
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain('/api/studio/openverse?kind=image');
  });

  it('falls back when Pexels is over quota or unavailable', async () => {
    for (const code of ['quota_reached', 'provider_unavailable'] as const) {
      stubFetch((url) => {
        if (url.includes('/api/studio/pexels')) return jsonRes({ ok: false, code });
        return jsonRes(OPENVERSE_IMAGES_OK);
      });
      const out = await searchPexels({ media: 'image', query: 'desk' });
      expect(out).toMatchObject({ status: 'ok', provider: 'openverse' });
    }
  });

  it('does NOT fall back for videos — the degradation is kept', async () => {
    const calls: string[] = [];
    stubFetch((url) => {
      calls.push(url);
      return jsonRes({ ok: false, code: 'not_configured' });
    });
    const out = await searchPexels({ media: 'video', query: 'ocean' });
    expect(out).toEqual({ status: 'not_configured' });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('/api/studio/pexels');
  });

  it('does NOT fall back on per-user limiter refusals', async () => {
    for (const body of [{}, { code: 'daily_quota_reached' }]) {
      const calls: string[] = [];
      stubFetch((url) => {
        calls.push(url);
        return jsonRes(body, 429);
      });
      const out = await searchPexels({ media: 'image', query: 'desk' });
      expect(out.status).toBe(
        (body as { code?: string }).code === 'daily_quota_reached'
          ? 'daily_quota_reached'
          : 'rate_limited'
      );
      expect(calls).toHaveLength(1);
    }
  });

  it('returns the fallback degradation when the fallback also fails', async () => {
    stubFetch((url) => {
      if (url.includes('/api/studio/pexels')) return jsonRes({ ok: false, code: 'not_configured' });
      return jsonRes({ ok: false, code: 'quota_reached' });
    });
    const out = await searchPexels({ media: 'image', query: 'desk' });
    expect(out).toEqual({ status: 'quota_reached' });
  });

  it('returns signed_out without any fetch when there is no session', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    const fetchFn = vi.fn(async () => jsonRes(PEXELS_OK));
    vi.stubGlobal('fetch', fetchFn);
    const out = await searchPexels({ media: 'image', query: 'desk' });
    expect(out).toEqual({ status: 'signed_out' });
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('searchOpenverseImages', () => {
  it('maps the images route envelope onto the image outcome', async () => {
    stubFetch(() => jsonRes(OPENVERSE_IMAGES_OK));
    const out = await searchOpenverseImages({ query: 'desk' });
    expect(out).toMatchObject({ status: 'ok', resultCount: 1, page: 1, pageCount: 1 });
    if (out.status === 'ok') {
      expect(out.items[0]).toMatchObject({ id: 'ov-img-1', media: 'image' });
    }
  });

  it('maps a typed degradation from the route body', async () => {
    stubFetch(() => jsonRes({ ok: false, code: 'quota_reached' }));
    const out = await searchOpenverseImages({ query: 'desk' });
    expect(out).toEqual({ status: 'quota_reached' });
  });
});
