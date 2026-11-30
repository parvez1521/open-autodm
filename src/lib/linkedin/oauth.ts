/**
 * LinkedIn OAuth (cross-post Publish, P3 2026-11-30).
 *
 * Free and self-serve for personal profiles: the owner creates a
 * LinkedIn app, adds the "Share on LinkedIn" product (which grants
 * the w_member_social scope), and sets LINKEDIN_CLIENT_ID /
 * LINKEDIN_CLIENT_SECRET as worker vars, with the redirect URI
 * {appUrl}/api/linkedin/callback registered in the app. No paid
 * key, no paid tier.
 *
 * Scopes: openid + profile (to read the member id) + w_member_social
 * (to post). Company Pages are OUT of scope — they need the
 * manually-reviewed Community Management API, which this app does
 * not request.
 *
 * Member tokens expire after 60 days and LinkedIn issues NO refresh
 * token for them, so the processor fails terminally when the token
 * is expired and the owner reconnects (the callback stores the new
 * 60-day token).
 */

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';

export const LINKEDIN_SCOPES = 'openid profile w_member_social';

/** Builds the LinkedIn consent URL. */
export function buildLinkedInOAuthUrl(
  clientId: string,
  redirectUri: string,
  state: string
): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: LINKEDIN_SCOPES,
    state,
  });
  return `${LINKEDIN_AUTH_URL}?${params.toString()}`;
}

export interface LinkedInTokenResponse {
  access_token: string;
  expires_in: number;
  scope?: string;
}

/** Exchanges the authorization code for an access token (60 days). */
export async function exchangeLinkedInCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<LinkedInTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  });
  const res = await fetch(LINKEDIN_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`LinkedIn token exchange failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as LinkedInTokenResponse;
  if (!json.access_token) throw new Error('LinkedIn token exchange returned no access_token');
  return json;
}

export interface LinkedInProfile {
  /** The member id (sub) — the person URN is urn:li:person:{sub}. */
  sub: string;
  name: string;
  pictureUrl: string | null;
}

/** Fetches the member profile (for the account card + the author URN). */
export async function getLinkedInProfile(accessToken: string): Promise<LinkedInProfile> {
  const res = await fetch(LINKEDIN_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`LinkedIn profile fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { sub?: string; name?: string; picture?: string };
  if (!json.sub) throw new Error('LinkedIn profile fetch returned no member id');
  return {
    sub: json.sub,
    name: json.name ?? 'LinkedIn member',
    pictureUrl: json.picture ?? null,
  };
}

/** The author URN for a member id. */
export function linkedinPersonUrn(sub: string): string {
  return `urn:li:person:${sub}`;
}
