/**
 * Threads callback long-lived token tests
 * (src/app/api/threads/callback/route.ts).
 *
 * The REAL route handler is invoked with mocked dependencies: the
 * service client (backed by the in-memory fake), OAuth state
 * verification, env, and PKCE — but the Threads OAuth module is the
 * REAL one with a mocked fetch, so the two-step token flow is pinned
 * end to end.
 *
 * Regression target (2026-12-05): connecting Threads failed with
 * `threads_error=Invalid time value` because the short-lived code
 * exchange returns `{ access_token, user_id }` with NO `expires_in`,
 * and the callback computed `new Date(Date.now() + undefined * 1000)`
 * → Invalid Date. The callback must exchange the short-lived token
 * for a 60-day long-lived token and store THAT one.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { FakeSupabase } from './helpers/fakeSupabase';
import { decrypt } from '@/lib/crypto';

const fake = new FakeSupabase();
const TOKEN_KEY = 'ab'.repeat(32); // 64 hex chars = 32-byte test key
const CALLER_ID = 'caller-user-id';

vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));
vi.mock('@/lib/instagram/oauth', () => ({ verifyOAuthState: vi.fn() }));
vi.mock('@/lib/publish/pkce', () => ({ codeVerifierFromState: () => null }));
vi.mock('@/lib/env', () => ({
  getAppUrl: () => 'https://app.opendm.in',
  getEnv: () => ({
    TOKEN_ENCRYPTION_KEY: 'ab'.repeat(32),
    THREADS_CLIENT_ID: 'th-id',
    THREADS_CLIENT_SECRET: 'th-secret',
  }),
}));

import { GET } from '@/app/api/threads/callback/route';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { createServiceClient } from '@/lib/supabase/service';
import type { SupabaseClient } from '@supabase/supabase-js';

const mockVerifyState = vi.mocked(verifyOAuthState);

function callbackRequest(): Request {
  return new Request('https://app.opendm.in/api/threads/callback?code=auth-code&state=state-jwt');
}

function location(res: Response): string {
  return res.headers.get('location') ?? '';
}

beforeEach(() => {
  fake.calls.length = 0;
  fake.replaceRows('social_accounts', []);
  vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
  mockVerifyState.mockReset();
  mockVerifyState.mockResolvedValue({ userId: CALLER_ID });
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Threads callback two-step token exchange', () => {
  it('stores the LONG-lived token (not the short-lived one) with a 60-day expiry', async () => {
    const fetchMock = vi.mocked(fetch);
    // 1. Code exchange — the REAL short-lived shape: NO expires_in.
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-short', user_id: 'th-user-1' }),
    } as never);
    // 2. Short-lived → long-lived exchange.
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-long', token_type: 'bearer', expires_in: 5184000 }),
    } as never);
    // 3. Threads user fetch.
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 'th-user-1', username: 'open_dm' }),
    } as never);

    const before = Date.now();
    const res = await GET(callbackRequest());
    expect(location(res)).toBe('https://app.opendm.in/publish?threads_connected=true');

    // The long-lived exchange was called with the short-lived token.
    const longLivedUrl = new URL(String(fetchMock.mock.calls[1]![0]));
    expect(`${longLivedUrl.origin}${longLivedUrl.pathname}`).toBe('https://graph.threads.net/access_token');
    expect(longLivedUrl.searchParams.get('grant_type')).toBe('th_exchange_token');
    expect(longLivedUrl.searchParams.get('client_secret')).toBe('th-secret');
    expect(longLivedUrl.searchParams.get('access_token')).toBe('th-at-short');
    // The user fetch used the LONG-lived token.
    const [, userInit] = fetchMock.mock.calls[2]!;
    expect(new Headers(userInit?.headers as HeadersInit).get('Authorization')).toBe('Bearer th-at-long');

    const rows = fake.rows('social_accounts');
    expect(rows).toHaveLength(1);
    const row = rows[0]!;
    expect(row.platform).toBe('threads');
    expect(row.platform_user_id).toBe('th-user-1');
    expect(row.display_name).toBe('open_dm');
    expect(row.user_id).toBe(CALLER_ID);
    // The STORED token is the long-lived one, not the short-lived one.
    expect(decrypt(String(row.access_token_encrypted), TOKEN_KEY)).toBe('th-at-long');
    const expiresAt = new Date(String(row.token_expires_at)).getTime();
    expect(Number.isFinite(expiresAt)).toBe(true);
    expect(expiresAt).toBeGreaterThanOrEqual(before + 5184000 * 1000);
    expect(expiresAt).toBeLessThan(before + 5184000 * 1000 + 10_000);
  });

  it('still connects when the long-lived exchange omits expires_in (60-day fallback)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-short', user_id: 'th-user-1' }),
    } as never);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-long', token_type: 'bearer' }),
    } as never);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 'th-user-1', username: 'open_dm' }),
    } as never);

    const before = Date.now();
    const res = await GET(callbackRequest());
    // Never the old "Invalid time value" failure.
    expect(location(res)).toBe('https://app.opendm.in/publish?threads_connected=true');
    const rows = fake.rows('social_accounts');
    expect(rows).toHaveLength(1);
    const expiresAt = new Date(String(rows[0]!.token_expires_at)).getTime();
    expect(Number.isFinite(expiresAt)).toBe(true);
    expect(expiresAt).toBeGreaterThanOrEqual(before + 5184000 * 1000);
    expect(expiresAt).toBeLessThan(before + 5184000 * 1000 + 10_000);
  });

  it('redirects with the long-lived exchange error when that step fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-short', user_id: 'th-user-1' }),
    } as never);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'bad token' } as never);

    const res = await GET(callbackRequest());
    expect(location(res)).toContain('threads_error=Threads%20long-lived%20token%20exchange%20failed%3A%20400%20bad%20token');
    expect(fake.rows('social_accounts')).toHaveLength(0);
  });
});
