/**
 * Reddit OAuth (cross-post Publish, gated 2026-11-30).
 *
 * GATED: app registration is self-serve, but commercial use of the
 * Reddit Data API needs a negotiated contract with Reddit — the free
 * tier is non-commercial only (100 queries/min per OAuth client ID,
 * shared across all users of one client ID). OpenDM is a commercial
 * SaaS, so this code ships fail-closed until that contract exists.
 *
 * Reddit REQUIRES a descriptive User-Agent on every call — every
 * function in this lib (and in publish.ts) sends
 * `REDDIT_USER_AGENT`, in Reddit's required format
 * `<platform>:<app ID>:<version> (by /u/<username>)`.
 */

const REDDIT_AUTH_URL = 'https://www.reddit.com/api/v1/authorize';
const REDDIT_TOKEN_URL = 'https://www.reddit.com/api/v1/access_token';
const REDDIT_USER_URL = 'https://oauth.reddit.com/api/v1/me';

const TOKEN_TIMEOUT_MS = 15_000;

export const REDDIT_SCOPES = 'identity submit read';

/**
 * Descriptive User-Agent Reddit requires on every API call, in the
 * required `<platform>:<app ID>:<version> (by /u/<username>)` format.
 *
 * TODO(owner): the username below is a placeholder, NOT a real
 * account — replace `REPLACE_WITH_OWNER_REDDIT_USERNAME` with the
 * owner's real Reddit username before any live Reddit call. No
 * username was invented here; Reddit rejects calls whose by-line
 * names an account that does not exist.
 */
export const REDDIT_USER_AGENT =
  'web:com.opendm.app:1.0.0 (by /u/REPLACE_WITH_OWNER_REDDIT_USERNAME)';

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Builds the Reddit consent URL (permanent duration → refresh token). */
export function buildRedditOAuthUrl(clientId: string, redirectUri: string, state: string, codeChallenge?: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: REDDIT_SCOPES,
    redirect_uri: redirectUri,
    state,
    ...(codeChallenge ? { code_challenge: codeChallenge, code_challenge_method: 'S256' } : {}),
    duration: 'permanent',
  });
  return `${REDDIT_AUTH_URL}?${params.toString()}`;
}

export interface RedditTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type?: string;
  scope?: string;
}

/** Exchanges the authorization code for access + refresh tokens. */
export async function exchangeRedditCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
  codeVerifier?: string | null
): Promise<RedditTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });
  // PKCE (P1-5): present the verifier captured at connect time.
  if (codeVerifier) body.set('code_verifier', codeVerifier);
  const res = await fetchWithTimeout(
    REDDIT_TOKEN_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': REDDIT_USER_AGENT,
      },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Reddit token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as RedditTokenResponse;
  if (!json.access_token) throw new Error('Reddit token exchange returned no access_token');
  return json;
}

/**
 * Refreshes a Reddit access token (1 h lifetime). Reddit refresh tokens
 * do not expire unless revoked, so this is the normal path at publish
 * time. Added by the cross-posting module coordinator (the gated
 * subagent shipped exchange only).
 */
export async function refreshRedditAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<RedditTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
  const res = await fetchWithTimeout(
    REDDIT_TOKEN_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': REDDIT_USER_AGENT,
      },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Reddit token refresh failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as RedditTokenResponse;
  if (!json.access_token) throw new Error('Reddit token refresh returned no access_token');
  return json;
}

export interface RedditUser {
  username: string;
}

/** Fetches the Reddit username (for the account card). */
export async function getRedditUser(accessToken: string): Promise<RedditUser> {
  const res = await fetchWithTimeout(
    REDDIT_USER_URL,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': REDDIT_USER_AGENT,
      },
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Reddit user fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { name?: string };
  if (!json.name) throw new Error('Reddit user fetch returned no username');
  return { username: json.name };
}
