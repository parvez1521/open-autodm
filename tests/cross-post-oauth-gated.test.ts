/**
 * Gated cross-post tests: OAuth URL builders + token exchange for
 * TikTok, Threads, Pinterest. fetch is mocked — no platform
 * call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  TIKTOK_SCOPES,
  buildTikTokOAuthUrl,
  exchangeTikTokCodeForTokens,
  getTikTokUserInfo,
} from '../src/lib/tiktok/oauth';
import {
  THREADS_SCOPES,
  THREADS_LONG_LIVED_TOKEN_TTL_SECONDS,
  buildThreadsOAuthUrl,
  exchangeThreadsCodeForTokens,
  exchangeThreadsShortLivedForLongLived,
  getThreadsUser,
  threadsTokenExpiresAtIso,
} from '../src/lib/threads/oauth';
import {
  PINTEREST_SCOPES,
  buildPinterestOAuthUrl,
  exchangePinterestCodeForTokens,
  refreshPinterestAccessToken,
  getPinterestUser,
  listPinterestBoards,
} from '../src/lib/pinterest/oauth';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

describe('TikTok OAuth', () => {
  it('builds a consent URL on tiktok.com with the posting scopes', () => {
    const url = new URL(buildTikTokOAuthUrl('tt-key', 'https://opendm.in/api/tiktok/callback', 'state-1'));
    expect(url.hostname).toBe('www.tiktok.com');
    expect(url.pathname).toBe('/v2/auth/authorize/');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_key')).toBe('tt-key');
    expect(url.searchParams.get('scope')).toBe(TIKTOK_SCOPES);
    expect(url.searchParams.get('scope')).toBe('user.info.basic,video.upload,video.publish');
    expect(url.searchParams.get('redirect_uri')).toBe('https://opendm.in/api/tiktok/callback');
    expect(url.searchParams.get('state')).toBe('state-1');
  });

  it('exchanges a code for tokens against open.tiktokapis.com', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        access_token: 'tt-at',
        refresh_token: 'tt-rt',
        expires_in: 86400,
        open_id: 'open-123',
        scope: TIKTOK_SCOPES,
      }),
    } as never);
    const tokens = await exchangeTikTokCodeForTokens(
      'code-1',
      'tt-key',
      'tt-secret',
      'https://opendm.in/api/tiktok/callback'
    );
    expect(tokens.access_token).toBe('tt-at');
    expect(tokens.open_id).toBe('open-123');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://open.tiktokapis.com/v2/oauth/token/');
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('client_key')).toBe('tt-key');
    expect(body.get('client_secret')).toBe('tt-secret');
    expect(body.get('code')).toBe('code-1');
  });

  it('throws the exact error format on a 4xx exchange failure', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid_grant' } as never);
    await expect(
      exchangeTikTokCodeForTokens('bad', 'tt-key', 'tt-secret', 'https://x/cb')
    ).rejects.toThrow('TikTok token exchange failed: 400 invalid_grant');
  });

  it('throws on a 5xx exchange failure and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(
      exchangeTikTokCodeForTokens('code-1', 'tt-key', 'tt-secret', 'https://x/cb')
    ).rejects.toThrow('500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(
      exchangeTikTokCodeForTokens('code-1', 'tt-key', 'tt-secret', 'https://x/cb')
    ).rejects.toThrow('network down');
  });

  it('fetches the creator profile', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: { user: { open_id: 'open-123', display_name: 'Parvez', avatar_url: 'https://x/a.jpg' } },
      }),
    } as never);
    const user = await getTikTokUserInfo('tt-at');
    expect(user).toEqual({ openId: 'open-123', displayName: 'Parvez', avatarUrl: 'https://x/a.jpg' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('open.tiktokapis.com/v2/user/info/');
    expect(String(url)).toContain('fields=open_id,display_name,avatar_url');
    expect(new Headers(init?.headers as HeadersInit).get('Authorization')).toBe('Bearer tt-at');
  });

  it('throws when user info returns no open_id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ data: { user: {} } }) } as never);
    await expect(getTikTokUserInfo('tt-at')).rejects.toThrow('no open_id');
  });
});

describe('Threads OAuth', () => {
  it('builds a consent URL on threads.net with the publish scope', () => {
    const url = new URL(buildThreadsOAuthUrl('th-id', 'https://opendm.in/api/threads/callback', 'state-2'));
    expect(url.hostname).toBe('threads.net');
    expect(url.pathname).toBe('/oauth/authorize');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('th-id');
    expect(url.searchParams.get('scope')).toBe(THREADS_SCOPES);
    expect(url.searchParams.get('scope')).toBe('threads_basic,threads_content_publish');
    expect(url.searchParams.get('redirect_uri')).toBe('https://opendm.in/api/threads/callback');
    expect(url.searchParams.get('state')).toBe('state-2');
  });

  it('exchanges a code for a SHORT-lived token (no expires_in — real shape)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      // Threads' short-lived code exchange returns NO expires_in
      // (verified live 2026-12-05 — the callback used to compute the
      // expiry from this missing field and threw "Invalid time value").
      json: async () => ({ access_token: 'th-at-short', user_id: 'th-user-1' }),
    } as never);
    const tokens = await exchangeThreadsCodeForTokens(
      'code-1',
      'th-id',
      'th-secret',
      'https://opendm.in/api/threads/callback'
    );
    expect(tokens.access_token).toBe('th-at-short');
    expect(tokens.user_id).toBe('th-user-1');
    expect(tokens.expires_in).toBeUndefined();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://graph.threads.net/oauth/access_token');
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('client_id')).toBe('th-id');
    expect(body.get('client_secret')).toBe('th-secret');
    expect(body.get('code')).toBe('code-1');
  });

  it('exchanges a short-lived token for a LONG-lived one (60 days)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'th-at-long', token_type: 'bearer', expires_in: 5184000 }),
    } as never);
    const tokens = await exchangeThreadsShortLivedForLongLived('th-at-short', 'th-secret');
    expect(tokens.access_token).toBe('th-at-long');
    expect(tokens.expires_in).toBe(5184000);
    const [url] = fetchMock.mock.calls[0]!;
    const parsed = new URL(String(url));
    expect(`${parsed.origin}${parsed.pathname}`).toBe('https://graph.threads.net/access_token');
    expect(parsed.searchParams.get('grant_type')).toBe('th_exchange_token');
    expect(parsed.searchParams.get('client_secret')).toBe('th-secret');
    expect(parsed.searchParams.get('access_token')).toBe('th-at-short');
  });

  it('throws the exact error format on a long-lived exchange failure', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid token' } as never);
    await expect(exchangeThreadsShortLivedForLongLived('bad', 'th-secret')).rejects.toThrow(
      'Threads long-lived token exchange failed: 400 invalid token'
    );
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(exchangeThreadsShortLivedForLongLived('th-at-short', 'th-secret')).rejects.toThrow(
      'network down'
    );
  });

  it('throws when the long-lived exchange returns no access_token', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ expires_in: 5184000 }) } as never);
    await expect(exchangeThreadsShortLivedForLongLived('th-at-short', 'th-secret')).rejects.toThrow(
      'no access_token'
    );
  });

  it('computes the token expiry from expires_in, falling back to 60 days', () => {
    expect(THREADS_LONG_LIVED_TOKEN_TTL_SECONDS).toBe(5184000);
    const before = Date.now();
    const explicit = new Date(threadsTokenExpiresAtIso(3600)).getTime();
    expect(explicit).toBeGreaterThanOrEqual(before + 3600 * 1000);
    expect(explicit).toBeLessThan(before + 3600 * 1000 + 5000);
    // Missing / bad values must NEVER produce an Invalid Date.
    for (const bad of [undefined, null, NaN, 0, -10, '5184000', Infinity]) {
      const at = new Date(threadsTokenExpiresAtIso(bad)).getTime();
      expect(Number.isFinite(at)).toBe(true);
      expect(at).toBeGreaterThanOrEqual(before + 5184000 * 1000);
      expect(at).toBeLessThan(before + 5184000 * 1000 + 5000);
    }
  });

  it('throws the exact error format on a 4xx exchange failure', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid code' } as never);
    await expect(
      exchangeThreadsCodeForTokens('bad', 'th-id', 'th-secret', 'https://x/cb')
    ).rejects.toThrow('Threads token exchange failed: 400 invalid code');
  });

  it('throws on a 5xx exchange failure and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(
      exchangeThreadsCodeForTokens('code-1', 'th-id', 'th-secret', 'https://x/cb')
    ).rejects.toThrow('500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(
      exchangeThreadsCodeForTokens('code-1', 'th-id', 'th-secret', 'https://x/cb')
    ).rejects.toThrow('network down');
  });

  it('fetches the Threads user', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 'th-user-1', username: 'parvez' }),
    } as never);
    await expect(getThreadsUser('th-at')).resolves.toEqual({ id: 'th-user-1', username: 'parvez' });
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://graph.threads.net/v1.0/me?fields=id,username');
  });
});

describe('Pinterest OAuth', () => {
  it('builds a consent URL on pinterest.com with the boards+pins scopes', () => {
    const url = new URL(
      buildPinterestOAuthUrl('pin-id', 'https://opendm.in/api/pinterest/callback', 'state-3')
    );
    expect(url.hostname).toBe('www.pinterest.com');
    expect(url.pathname).toBe('/oauth/');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('pin-id');
    expect(url.searchParams.get('scope')).toBe(PINTEREST_SCOPES);
    expect(url.searchParams.get('scope')).toBe('boards:read,boards:write,pins:read,pins:write,user_accounts:read');
    expect(url.searchParams.get('redirect_uri')).toBe('https://opendm.in/api/pinterest/callback');
    expect(url.searchParams.get('state')).toBe('state-3');
  });

  it('exchanges a code for tokens with Basic auth', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        access_token: 'pin-at',
        refresh_token: 'pin-rt',
        expires_in: 2592000,
        token_type: 'bearer',
      }),
    } as never);
    const tokens = await exchangePinterestCodeForTokens(
      'code-1',
      'pin-id',
      'pin-secret',
      'https://opendm.in/api/pinterest/callback'
    );
    expect(tokens.access_token).toBe('pin-at');
    expect(tokens.refresh_token).toBe('pin-rt');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.pinterest.com/v5/oauth/token');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe(`Basic ${btoa('pin-id:pin-secret')}`);
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('code-1');
    expect(body.get('redirect_uri')).toBe('https://opendm.in/api/pinterest/callback');
  });

  it('refreshes with grant_type=refresh_token and returns the rotated token', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        access_token: 'pin-at-2',
        refresh_token: 'pin-rt-2',
        expires_in: 2592000,
      }),
    } as never);
    const tokens = await refreshPinterestAccessToken('pin-rt', 'pin-id', 'pin-secret');
    expect(tokens.access_token).toBe('pin-at-2');
    expect(tokens.refresh_token).toBe('pin-rt-2');
    const [, init] = fetchMock.mock.calls[0]!;
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('grant_type')).toBe('refresh_token');
    expect(body.get('refresh_token')).toBe('pin-rt');
  });

  it('throws the exact error format on a 4xx exchange failure', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid_grant' } as never);
    await expect(
      exchangePinterestCodeForTokens('bad', 'pin-id', 'pin-secret', 'https://x/cb')
    ).rejects.toThrow('Pinterest token exchange failed: 400 invalid_grant');
  });

  it('throws the exact error format on a 4xx refresh failure', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => 'invalid refresh' } as never);
    await expect(refreshPinterestAccessToken('bad-rt', 'pin-id', 'pin-secret')).rejects.toThrow(
      'Pinterest token refresh failed: 401 invalid refresh'
    );
  });

  it('throws on a 5xx failure and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(
      exchangePinterestCodeForTokens('code-1', 'pin-id', 'pin-secret', 'https://x/cb')
    ).rejects.toThrow('500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(refreshPinterestAccessToken('pin-rt', 'pin-id', 'pin-secret')).rejects.toThrow(
      'network down'
    );
  });

  it('fetches the Pinterest user account', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ username: 'parvez', account_type: 'BUSINESS' }),
    } as never);
    await expect(getPinterestUser('pin-at')).resolves.toEqual({
      username: 'parvez',
      accountType: 'BUSINESS',
    });
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.pinterest.com/v5/user_account');
  });

  it('lists boards with id + name', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [
          { id: 'b1', name: 'Tech' },
          { id: 'b2', name: 'Tools' },
        ],
      }),
    } as never);
    await expect(listPinterestBoards('pin-at')).resolves.toEqual([
      { id: 'b1', name: 'Tech' },
      { id: 'b2', name: 'Tools' },
    ]);
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.pinterest.com/v5/boards?page_size=100');
  });

  it('throws the exact error format when boards fetch fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'forbidden' } as never);
    await expect(listPinterestBoards('pin-at')).rejects.toThrow(
      'Pinterest boards fetch failed: 403 forbidden'
    );
  });
});

