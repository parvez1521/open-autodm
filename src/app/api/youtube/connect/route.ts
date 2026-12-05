/**
 * GET /api/youtube/connect — build the Google consent URL for the
 * YouTube Data API (upload + readonly scopes). Returns { url }; the frontend
 * navigates the browser there.
 *
 * GATE (P2, 2026-11-30): needs a Google Cloud project with the
 * YouTube Data API v3 enabled and an OAuth 2.0 client (web app)
 * whose redirect URI is {appUrl}/api/youtube/callback, with
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET set as worker vars. Until
 * then this route answers 409 'youtube_not_configured' — it never
 * pretends to work.
 *
 * Accounts are user-scoped (the state carries the user id only);
 * workspace binding is a follow-up — the publish processor still
 * enforces ownership by user_id before any upload.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildYouTubeOAuthUrl } from '@/lib/youtube/oauth';
import { signOAuthState } from '@/lib/instagram/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const env = getEnv();
  const clientId = env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      {
        error: 'youtube_not_configured',
        message:
          'YouTube is not configured yet — a Google Cloud project with the YouTube Data API v3 and an OAuth client is needed. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/youtube/callback`;
  const state = await signOAuthState(user.id);
  return Response.json({ url: buildYouTubeOAuthUrl(clientId, redirectUri, state) });
}
