/**
 * Pinterest OAuth (cross-post Publish, gated 2026-11-30).
 *
 * GATED: every Pinterest app starts on Trial access — pins/boards
 * created are sandbox entities visible only to the creator. Standard
 * access (public pins) needs an upgrade with a video demo of the
 * OAuth flow. Until then, calls fail closed with the platform's own
 * error — no workaround is attempted here.
 *
 * Access tokens last 30 days; the refresh token lasts 60 days and
 * ROTATES on each use — the processor must store the new refresh
 * token returned by refreshPinterestAccessToken.
 */

const PINTEREST_AUTH_URL = 'https://www.pinterest.com/oauth/';
const PINTEREST_TOKEN_URL = 'https://api.pinterest.com/v5/oauth/token';
const PINTEREST_USER_URL = 'https://api.pinterest.com/v5/user_account';
const PINTEREST_BOARDS_URL = 'https://api.pinterest.com/v5/boards?page_size=100';

const TOKEN_TIMEOUT_MS = 15_000;

// P0-4: user_accounts:read is required — the callback calls GET /v5/user_account on every connect.
export const PINTEREST_SCOPES = 'boards:read,boards:write,pins:read,pins:write,user_accounts:read';

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** Builds the Pinterest consent URL. */
export function buildPinterestOAuthUrl(clientId: string, redirectUri: string, state: string, codeChallenge?: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: PINTEREST_SCOPES,
    redirect_uri: redirectUri,
    state,
    ...(codeChallenge ? { code_challenge: codeChallenge, code_challenge_method: 'S256' } : {}),
  });
  return `${PINTEREST_AUTH_URL}?${params.toString()}`;
}

export interface PinterestTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type?: string;
  scope?: string;
}

function basicAuthHeader(clientId: string, clientSecret: string): string {
  return `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
}

async function exchangePinterestTokens(
  body: URLSearchParams,
  clientId: string,
  clientSecret: string,
  step: string
): Promise<PinterestTokenResponse> {
  const res = await fetchWithTimeout(
    PINTEREST_TOKEN_URL,
    {
      method: 'POST',
      headers: {
        Authorization: basicAuthHeader(clientId, clientSecret),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest ${step} failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as PinterestTokenResponse;
  if (!json.access_token) throw new Error(`Pinterest ${step} returned no access_token`);
  return json;
}

/** Exchanges the authorization code for access + refresh tokens. */
export async function exchangePinterestCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
  codeVerifier?: string | null
): Promise<PinterestTokenResponse> {
  const body = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri });
  // PKCE (P1-5): present the verifier captured at connect time.
  if (codeVerifier) body.set('code_verifier', codeVerifier);
  return exchangePinterestTokens(body, clientId, clientSecret, 'token exchange');
}

/**
 * Refreshes the access token. The refresh token ROTATES — store the
 * new refresh_token from the response, not the old one.
 */
export async function refreshPinterestAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<PinterestTokenResponse> {
  return exchangePinterestTokens(
    new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    clientId,
    clientSecret,
    'token refresh'
  );
}

export interface PinterestUser {
  username: string;
  accountType: string | null;
}

/** Fetches the Pinterest account (for the account card). */
export async function getPinterestUser(accessToken: string): Promise<PinterestUser> {
  const res = await fetchWithTimeout(
    PINTEREST_USER_URL,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest user fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { username?: string; account_type?: string | null };
  if (!json.username) throw new Error('Pinterest user fetch returned no username');
  return { username: json.username, accountType: json.account_type ?? null };
}

export interface PinterestBoard {
  id: string;
  name: string;
}

/** Lists the account's boards (for the board picker). */
export async function listPinterestBoards(accessToken: string): Promise<PinterestBoard[]> {
  const res = await fetchWithTimeout(
    PINTEREST_BOARDS_URL,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    TOKEN_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest boards fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { items?: { id?: string; name?: string }[] };
  const items = json.items ?? [];
  return items
    .filter((b): b is { id: string; name: string } => Boolean(b.id) && Boolean(b.name))
    .map((b) => ({ id: b.id, name: b.name }));
}
