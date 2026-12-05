/**
 * Threads OAuth (cross-post Publish, gated 2026-11-30).
 *
 * GATED: the Meta app needs the Threads use case with the
 * `threads_content_publish` permission. In Development mode, Threads
 * testers added to the app can connect and publish (verified live
 * 2026-12-05) — App Review granting Advanced Access is only needed
 * for other users / going Live. Until the app is configured, calls
 * fail closed with the platform's own error — no workaround is
 * attempted here.
 *
 * Token flow: the authorization-code exchange returns a SHORT-lived
 * token ({ access_token, user_id } — no `expires_in` field). It must
 * be exchanged for a LONG-lived token (60 days) before it is stored;
 * the callback used to compute the expiry from the short-lived
 * response's missing `expires_in`, which threw "Invalid time value"
 * on every connect (2026-12-05). See
 * `exchangeThreadsShortLivedForLongLived`.
 *
 * Scopes: threads_basic (all calls) + threads_content_publish
 * (publishing). Long-lived tokens last 60 days.
 */

const THREADS_AUTH_URL = 'https://threads.net/oauth/authorize';
const THREADS_TOKEN_URL = 'https://graph.threads.net/oauth/access_token';
const THREADS_USER_URL = 'https://graph.threads.net/v1.0/me?fields=id,username';

const TOKEN_TIMEOUT_MS = 15_000;

export const THREADS_SCOPES = 'threads_basic,threads_content_publish';

/** Long-lived Threads tokens last 60 days (5184000 seconds). */
export const THREADS_LONG_LIVED_TOKEN_TTL_SECONDS = 5184000;

/**
 * Expiry timestamp for a stored Threads token. `expiresIn` is the
 * `expires_in` seconds from a token response; when it is missing or
 * not a finite positive number (the short-lived code exchange omits
 * it entirely), fall back to the 60-day long-lived TTL instead of
 * ever producing an Invalid Date ("Invalid time value", 2026-12-05).
 */
export function threadsTokenExpiresAtIso(expiresIn: unknown): string {
  const seconds =
    typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0
      ? expiresIn
      : THREADS_LONG_LIVED_TOKEN_TTL_SECONDS;
  return new Date(Date.now() + seconds * 1000).toISOString();
}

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
  /**
   * Seconds until the token expires. Present on the long-lived
   * exchange and the refresh; the short-lived code exchange omits
   * it — never compute an expiry from that response directly.
   */
  expires_in?: number;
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
 * Exchanges a short-lived Threads token for a long-lived one (60
 * days). Threads' short-lived code exchange returns no `expires_in`,
 * so the callback must run this second step and store the token it
 * returns — storing the short-lived token also crashed the callback
 * ("Invalid time value", 2026-12-05) and would expire in an hour.
 */
export async function exchangeThreadsShortLivedForLongLived(
  shortLivedAccessToken: string,
  clientSecret: string
): Promise<ThreadsTokenResponse> {
  const url = `https://graph.threads.net/access_token?${new URLSearchParams({
    grant_type: 'th_exchange_token',
    client_secret: clientSecret,
    access_token: shortLivedAccessToken,
  }).toString()}`;
  const res = await fetchWithTimeout(url, {}, TOKEN_TIMEOUT_MS);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads long-lived token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as ThreadsTokenResponse;
  if (!json.access_token) throw new Error('Threads long-lived token exchange returned no access_token');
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
