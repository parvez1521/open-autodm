/**
 * LinkedIn OAuth callback tests: GET /api/linkedin/callback.
 *
 * Pins the P0-1 ownership guard (the callback must never let one
 * user steal another's connected LinkedIn account via re-OAuth —
 * YouTube, Pinterest, TikTok and Threads all have the check; this
 * file pins that LinkedIn does too) and the happy path (token
 * exchange → profile → encrypted upsert → connected redirect).
 *
 * Auth state, the LinkedIn API, the ownership check, the crypto
 * helper and the Supabase client are mocked — the route's decisions
 * are the real code. No network call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({
  ownedByAnother: false,
  linkedinConfigured: true,
  stateUserId: 'user-1' as string | null,
  upserts: [] as Record<string, unknown>[],
}));

vi.mock('@/lib/env', () => ({
  getEnv: () =>
    state.linkedinConfigured
      ? {
          LINKEDIN_CLIENT_ID: 'li-id',
          LINKEDIN_CLIENT_SECRET: 'li-secret',
          TOKEN_ENCRYPTION_KEY: 'a'.repeat(64),
        }
      : { TOKEN_ENCRYPTION_KEY: 'a'.repeat(64) },
  getAppUrl: () => 'https://opendm.test',
}));

vi.mock('@/lib/instagram/oauth', () => ({
  verifyOAuthState: async () =>
    state.stateUserId ? { userId: state.stateUserId } : null,
}));

vi.mock('@/lib/linkedin/oauth', () => ({
  exchangeLinkedInCodeForTokens: async () => ({
    access_token: 'li-at',
    expires_in: 5184000,
  }),
  getLinkedInProfile: async () => ({
    sub: 'member-1',
    name: 'Parvez',
    pictureUrl: null,
  }),
}));

vi.mock('@/lib/publish/socialAccountOwnership', () => ({
  isSocialAccountOwnedByAnotherUser: async () => state.ownedByAnother,
}));

vi.mock('@/lib/crypto', () => ({
  encrypt: (value: string) => `enc:${value}`,
}));

vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => ({
    from: () => ({
      upsert: async (payload: Record<string, unknown>) => {
        state.upserts.push(payload);
        return { error: null };
      },
    }),
  }),
}));

import { GET } from '../src/app/api/linkedin/callback/route';

function callbackRequest(query = 'code=code-1&state=state-1'): Request {
  return new Request(`https://opendm.test/api/linkedin/callback?${query}`);
}

beforeEach(() => {
  state.ownedByAnother = false;
  state.linkedinConfigured = true;
  state.stateUserId = 'user-1';
  state.upserts = [];
});

describe('GET /api/linkedin/callback', () => {
  it('redirects access_denied when the code or state is missing', async () => {
    const res = await GET(callbackRequest('state=state-1'));
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toContain('linkedin_error=access_denied');
    expect(state.upserts).toHaveLength(0);
  });

  it('redirects invalid_callback when the state does not verify', async () => {
    state.stateUserId = null;
    const res = await GET(callbackRequest());
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toContain('linkedin_error=invalid_callback');
    expect(state.upserts).toHaveLength(0);
  });

  it('redirects not_configured when the LinkedIn client vars are missing', async () => {
    state.linkedinConfigured = false;
    const res = await GET(callbackRequest());
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toContain('linkedin_error=not_configured');
    expect(state.upserts).toHaveLength(0);
  });

  it('refuses to steal an account owned by another user (P0-1)', async () => {
    state.ownedByAnother = true;
    const res = await GET(callbackRequest());
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toContain('linkedin_error=already_connected');
    expect(state.upserts).toHaveLength(0);
  });

  it('upserts the encrypted tokens and redirects connected on the happy path', async () => {
    const res = await GET(callbackRequest());
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe(
      'https://opendm.test/publish?linkedin_connected=true'
    );
    expect(state.upserts).toHaveLength(1);
    expect(state.upserts[0]).toMatchObject({
      user_id: 'user-1',
      platform: 'linkedin',
      platform_user_id: 'member-1',
      display_name: 'Parvez',
      access_token_encrypted: 'enc:li-at',
      refresh_token_encrypted: null,
      scopes: 'openid profile w_member_social',
      is_active: true,
    });
  });
});
