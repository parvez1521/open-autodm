/**
 * Threads OAuth (cross-post Publish, gated 2026-11-30).
 *
 * GATED: the Meta app needs the Threads use case with App Review
 * granting Advanced Access for `threads_content_publish` (Business
 * Verification may be required). Until then only Threads testers
 * added to the app can connect. Calls fail closed with the
 * platform's own error — no workaround is attempted here.
 *
 * Scopes: threads_basic (all calls) + threads_content_publish
 * (publishing). Long-lived tokens last 60 days.
 */

const THREADS_AUTH_URL = 'https://threads.net/oauth/authorize';
const THREADS_TOKEN_URL = 'https://graph.threads.net/oauth/access_token';
const THREADS_USER_URL = 'https://graph.threads.net/v1.0/me?fields=id,username';

const TOKEN_TIMEOUT_MS = 15_000;

export const THREADS_SCOPES = 'threads_basic,threads_content_publish';

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Builds the Threads consent URL. */
export function buildThreadsOAuthUrl(clientId: string, redirectUri: string, state: string, codeChallenge?: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: THREADS_SCOPES,
    redirect_uri: redirectUri,
    state,
    ...(codeChallenge ? { code_challenge: codeChallenge, code_challenge_method: 'S256' } : {}),
  });
  return `${THREADS_AUTH_URL}?${params.toString()}`;
}

export interface ThreadsTokenResponse {
  access_token: string;
  expires_in: number;
  user_id?: string;
}

/** Exchanges the authorization code for an access token. */
export async function exchangeThreadsCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
  codeVerifier?: string | null
): Promise<ThreadsTokenResponse> {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code,
  });
  // PKCE (P1-5): present the verifier captured at connect time.
  if (codeVerifier) body.set('code_verifier', codeVerifier);
  const res = await fetchWithTimeout(
    THREADS_TOKEN_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as ThreadsTokenResponse;
  if (!json.access_token) throw new Error('Threads token exchange returned no access_token');
  return json;
}

/**
 * Refreshes a Threads long-lived token (60 days). Threads refresh is a
 * GET — no client secret needed, the current token is the credential.
 * Added by the cross-posting module coordinator (the gated subagent
 * shipped exchange only).
 */
export async function refreshThreadsAccessToken(accessToken: string): Promise<ThreadsTokenResponse> {
  const url = `https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetchWithTimeout(url, {}, TOKEN_TIMEOUT_MS);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads token refresh failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as ThreadsTokenResponse;
  if (!json.access_token) throw new Error('Threads token refresh returned no access_token');
  return json;
}

export interface ThreadsUser {
  id: string;
  username: string;
}

/** Fetches the Threads user id + username (for the account card). */
export async function getThreadsUser(accessToken: string): Promise<ThreadsUser> {
  const res = await fetchWithTimeout(
    THREADS_USER_URL,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads user fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { id?: string; username?: string };
  if (!json.id) throw new Error('Threads user fetch returned no user id');
  return { id: json.id, username: json.username ?? '' };
}
