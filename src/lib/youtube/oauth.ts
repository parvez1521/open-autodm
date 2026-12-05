/**
 * YouTube OAuth (cross-post Publish, P2 2026-11-30).
 *
 * Free: YouTube Data API v3, scopes youtube.upload + youtube.readonly.
 * Upload covers videos.insert (publishing); readonly covers
 * channels.list (the callback fetches the channel via
 * GET /channels?part=snippet&mine=true, which needs readonly —
 * requesting upload alone fails the callback with 403
 * ACCESS_TOKEN_SCOPE_INSUFFICIENT, 2026-12-05). The owner must
 * create a Google Cloud project, enable the YouTube Data API v3,
 * create an OAuth 2.0 client (web application) and set
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET as worker vars, with the
 * redirect URI {appUrl}/api/youtube/callback registered in the
 * client. No paid key, no paid tier.
 *
 * access_type=offline + prompt=consent: Google returns a refresh
 * token, which never expires unless revoked — the access token
 * (1h) is refreshed from it at publish time.
 */

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export const YOUTUBE_UPLOAD_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';

/** Read-only scope: needed by channels.list in the OAuth callback. */
export const YOUTUBE_READONLY_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

/** Both scopes, space-separated (Google's format), requested at authorize time. */
export const YOUTUBE_SCOPES = `${YOUTUBE_UPLOAD_SCOPE} ${YOUTUBE_READONLY_SCOPE}`;

/** Builds the Google consent URL for the YouTube upload + readonly scopes. */
export function buildYouTubeOAuthUrl(
  clientId: string,
  redirectUri: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: YOUTUBE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  token_type: string;
}

/** Exchanges the authorization code for access + refresh tokens. */
export async function exchangeYouTubeCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`YouTube token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as GoogleTokenResponse;
  if (!json.access_token) throw new Error('YouTube token exchange returned no access_token');
  return json;
}

/** Refreshes an access token from a stored refresh token. */
export async function refreshYouTubeAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
  });
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`YouTube token refresh failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as GoogleTokenResponse;
  if (!json.access_token) throw new Error('YouTube token refresh returned no access_token');
  return { accessToken: json.access_token, expiresIn: json.expires_in };
}

export interface YouTubeChannelInfo {
  channelId: string;
  title: string;
  thumbnailUrl: string | null;
}

/** Fetches the authenticated user's channel (for the account card). */
export async function getYouTubeChannel(accessToken: string): Promise<YouTubeChannelInfo> {
  const res = await fetch(`${YOUTUBE_API_BASE}/channels?part=snippet&mine=true`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`YouTube channel fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    items?: { id: string; snippet?: { title?: string; thumbnails?: { default?: { url?: string } } } }[];
  };
  const item = json.items?.[0];
  if (!item) throw new Error('No YouTube channel found for this Google account');
  return {
    channelId: item.id,
    title: item.snippet?.title ?? 'YouTube channel',
    thumbnailUrl: item.snippet?.thumbnails?.default?.url ?? null,
  };
}
