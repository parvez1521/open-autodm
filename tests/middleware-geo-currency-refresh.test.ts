/**
 * Middleware geo-currency cookie refresh (2026-12-05 currency bug).
 *
 * /pricing showed $ for the owner in India while the tab title
 * showed ₹. Root cause: the geo-currency cookie became HttpOnly
 * on 2026-12-04, so the client can never read it — and the
 * middleware only set the cookie when it was ABSENT, so a stale
 * pre-Dec-4 USD value persisted forever. The middleware now
 * (re)sets the cookie on every visit when the edge country header
 * IS present, even when a cookie already exists.
 *
 * Pins:
 *  - existing USD cookie + cf-ipcountry IN → re-set to INR;
 *  - existing INR cookie + cf-ipcountry US → re-set to USD;
 *  - no header + existing cookie → untouched (no set);
 *  - no header + no cookie → no cookie set;
 *  - no cookie + header → set (the original behaviour);
 *  - flags: Secure + SameSite=lax, path /, maxAge 30 days — and
 *    NO HttpOnly (fix, 2026-12-05): the display-only currency
 *    code must stay readable by document.cookie. HttpOnly (set
 *    2026-12-04) forced the display onto the timezone fallback,
 *    which disagreed with the server's IP geo — a visitor whose
 *    IP is outside India but whose Mac runs Asia/Kolkata saw ₹
 *    while checkout refused INR (CURRENCY_MISMATCH banner).
 *
 * The middleware module is imported dynamically (after the env the
 * module reads at import time is set); next/server and
 * @supabase/ssr are mocked, the code under test is real. The geo
 * cookie is set on the FIRST NextResponse.next() result (the
 * Supabase passthrough response), so the assertions read that
 * response's cookies.set mock.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

process.env['NEXT_PUBLIC_SUPABASE_URL'] = 'https://proj-mw.example.supabase.co';
process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] = 'anon-key-for-mw-tests';

const mockNext = vi.hoisted(() => {
  const nextCalls: unknown[] = [];
  const next = vi.fn((opts?: unknown) => {
    nextCalls.push(opts);
    return {
      cookies: { set: vi.fn(), getAll: () => [] as Array<{ name: string; value: string }> },
      headers: new Headers(),
    };
  });
  const redirect = vi.fn((url: unknown) => ({ redirectedTo: url }));
  return { nextCalls, next, redirect };
});

const mockSsr = vi.hoisted(() => ({
  user: null as { id: string; email?: string; is_anonymous?: boolean } | null,
  getUser: vi.fn(async () => ({ data: { user: mockSsr.user }, error: null })),
}));

vi.mock('next/server', () => ({
  NextResponse: { next: mockNext.next, redirect: mockNext.redirect },
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: { getUser: mockSsr.getUser } }),
}));

vi.mock('@/lib/signupProtection', () => ({ isIdentityAllowed: () => true }));

import { GEO_CURRENCY_COOKIE } from '@/lib/billing/geo';

type MiddlewareFn = (request: NextRequest) => Promise<unknown>;
let middleware: MiddlewareFn;

function fakeRequest(
  pathname: string,
  incomingHeaders?: Record<string, string>,
  incomingCookies?: Record<string, string>
): NextRequest {
  const headers = new Headers(incomingHeaders);
  const cookiesMap = new Map<string, string>(Object.entries(incomingCookies ?? {}));
  return {
    cookies: {
      getAll: () => [...cookiesMap.entries()].map(([name, value]) => ({ name, value })),
      set: (name: string, value: string) => {
        cookiesMap.set(name, value);
      },
      has: (name: string) => cookiesMap.has(name),
    },
    headers,
    nextUrl: {
      pathname,
      clone: () => ({ pathname: '/login' }),
    },
  } as unknown as NextRequest;
}

/** The cookies.set mock on the FIRST NextResponse.next() result —
 * the Supabase passthrough response the geo block writes to. */
function firstResponseCookieSet(): ReturnType<typeof vi.fn> {
  const first = mockNext.next.mock.results[0]?.value as
    | { cookies: { set: ReturnType<typeof vi.fn> } }
    | undefined;
  if (!first) throw new Error('middleware made no NextResponse.next() call');
  return first.cookies.set;
}

beforeEach(async () => {
  vi.resetModules();
  mockNext.nextCalls.length = 0;
  mockNext.next.mockClear();
  mockNext.redirect.mockClear();
  mockSsr.getUser.mockClear();
  mockSsr.user = null;
  const mod = await import('@/middleware');
  middleware = mod.middleware as MiddlewareFn;
});

const EXPECTED_FLAGS = {
  path: '/',
  maxAge: 60 * 60 * 24 * 30,
  sameSite: 'lax',
  secure: true,
  // NO httpOnly (fix, 2026-12-05): this display-only currency code
  // must be readable by document.cookie — its only client reader.
  // HttpOnly (set 2026-12-04) made the display fall back to the
  // browser timezone, which disagreed with the server's IP geo and
  // produced the CURRENCY_MISMATCH banner on /billing. The flags
  // object is asserted whole, so a re-added httpOnly fails here.
};

describe('middleware geo-currency refresh (2026-12-05)', () => {
  it('existing USD cookie + cf-ipcountry IN → re-set to INR', async () => {
    await middleware(
      fakeRequest('/', { 'cf-ipcountry': 'IN' }, { [GEO_CURRENCY_COOKIE]: 'USD' })
    );
    const set = firstResponseCookieSet();
    expect(set).toHaveBeenCalledWith(GEO_CURRENCY_COOKIE, 'INR', EXPECTED_FLAGS);
  });

  it('existing INR cookie + cf-ipcountry US → re-set to USD', async () => {
    await middleware(
      fakeRequest('/', { 'cf-ipcountry': 'US' }, { [GEO_CURRENCY_COOKIE]: 'INR' })
    );
    const set = firstResponseCookieSet();
    expect(set).toHaveBeenCalledWith(GEO_CURRENCY_COOKIE, 'USD', EXPECTED_FLAGS);
  });

  it('existing USD cookie + x-vercel-ip-country IN → re-set to INR', async () => {
    await middleware(
      fakeRequest('/', { 'x-vercel-ip-country': 'IN' }, { [GEO_CURRENCY_COOKIE]: 'USD' })
    );
    const set = firstResponseCookieSet();
    expect(set).toHaveBeenCalledWith(GEO_CURRENCY_COOKIE, 'INR', EXPECTED_FLAGS);
  });

  it('no header + existing cookie → untouched (no set)', async () => {
    await middleware(fakeRequest('/', {}, { [GEO_CURRENCY_COOKIE]: 'USD' }));
    const set = firstResponseCookieSet();
    expect(set).not.toHaveBeenCalled();
  });

  it('no header + no cookie → no cookie set', async () => {
    await middleware(fakeRequest('/'));
    const set = firstResponseCookieSet();
    expect(set).not.toHaveBeenCalled();
  });

  it('no cookie + header → set (original behaviour)', async () => {
    await middleware(fakeRequest('/', { 'cf-ipcountry': 'IN' }));
    const set = firstResponseCookieSet();
    expect(set).toHaveBeenCalledWith(GEO_CURRENCY_COOKIE, 'INR', EXPECTED_FLAGS);
  });
});
