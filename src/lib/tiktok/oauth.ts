/**
 * TikTok OAuth (cross-post Publish, gated 2026-11-30).
 *
 * GATED: the app needs TikTok App Review granting the `video.publish`
 * scope (Direct Post) or `video.upload` (Upload-to-inbox drafts), plus
 * the Content Posting API audit to lift the unaudited restrictions
 * (every Direct Post forced to SELF_ONLY, at most 5 distinct creators
 * per rolling 24 h). Until those land, calls fail closed with the
 * platform's own error — no workaround is attempted here.
 *
 * Scopes: user.info.basic (read the creator) + video.upload +
 * video.publish. Tokens: access token ~24 h, refresh token 365 days
 * (refresh flow is the processor's job; this lib only exchanges the
 * code and reads the user).
 */

const TIKTOK_AUTH_URL = 'https://www.tiktok.com/v2/auth/authorize/';
const TIKTOK_TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const TIKTOK_USERINFO_URL =
  'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url';

const TOKEN_TIMEOUT_MS = 15_000;

export const TIKTOK_SCOPES = 'user.info.basic,video.upload,video.publish';

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Builds the TikTok consent URL. */
export function buildTikTokOAuthUrl(clientKey: string, redirectUri: string, state: string, codeChallenge?: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_key: clientKey,
    scope: TIKTOK_SCOPES,
    redirect_uri: redirectUri,
    state,
    ...(codeChallenge ? { code_challenge: codeChallenge, code_challenge_method: 'S256' } : {}),
  });
  return `${TIKTOK_AUTH_URL}?${params.toString()}`;
}

export interface TikTokTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  open_id: string;
  scope?: string;
}

/** Exchanges the authorization code for access + refresh tokens. */
export async function exchangeTikTokCodeForTokens(
  code: string,
  clientKey: string,
  clientSecret: string,
  redirectUri: string,
  codeVerifier?: string | null
): Promise<TikTokTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_key: clientKey,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
  });
  // PKCE (P1-5): present the verifier captured at connect time.
  if (codeVerifier) body.set('code_verifier', codeVerifier);
  const res = await fetchWithTimeout(
    TIKTOK_TOKEN_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as TikTokTokenResponse;
  if (!json.access_token) throw new Error('TikTok token exchange returned no access_token');
  if (!json.open_id) throw new Error('TikTok token exchange returned no open_id');
  return json;
}

/**
 * Refreshes a TikTok access token (24 h lifetime). TikTok rotates the
 * refresh token on use — the caller must store the new one.
 * Added by the cross-posting module coordinator (the gated subagent
 * shipped exchange only).
 */
export async function refreshTikTokAccessToken(
  refreshToken: string,
  clientKey: string,
  clientSecret: string
): Promise<TikTokTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_key: clientKey,
    client_secret: clientSecret,
    refresh_token: refreshToken,
  });
  const res = await fetchWithTimeout(
    TIKTOK_TOKEN_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok token refresh failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as TikTokTokenResponse;
  if (!json.access_token) throw new Error('TikTok token refresh returned no access_token');
  if (!json.open_id) throw new Error('TikTok token refresh returned no open_id');
  return json;
}

export interface TikTokUserInfo {
  openId: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Fetches the creator's TikTok profile (for the account card). */
export async function getTikTokUserInfo(accessToken: string): Promise<TikTokUserInfo> {
  const res = await fetchWithTimeout(
    TIKTOK_USERINFO_URL,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok user info fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    data?: { user?: { open_id?: string; display_name?: string; avatar_url?: string } };
  };
  const user = json.data?.user;
  if (!user?.open_id) throw new Error('TikTok user info fetch returned no open_id');
  return {
    openId: user.open_id,
    displayName: user.display_name ?? 'TikTok creator',
    avatarUrl: user.avatar_url ?? null,
  };
}
