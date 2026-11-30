/**
 * GET /api/tiktok/connect — build the TikTok authorization URL
 * (Content Posting API: video.upload + video.publish scopes).
 * Returns { url }; the frontend navigates the browser there.
 *
 * GATE: needs a TikTok developer app with the Content Posting API
 * product approved (app review + audit) and TIKTOK_CLIENT_KEY /
 * TIKTOK_CLIENT_SECRET set as worker vars, redirect URI
 * {appUrl}/api/tiktok/callback. Until then this route answers 409
 * 'tiktok_not_configured' — it never pretends to work. An unaudited
 * app can only post Direct Posts as SELF_ONLY (private), ≤5
 * creators/day — the publisher reports that plainly at publish time.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildTikTokOAuthUrl } from '@/lib/tiktok/oauth';
import { signOAuthState } from '@/lib/instagram/oauth';
import { signOAuthStateWithPkce } from '@/lib/publish/pkce';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  // P1-6: starting an OAuth connect needs owner/admin in workspace mode.
  const gate = await requirePublishAccountRole(request, user.id);
  if (gate) return gate;

  const env = getEnv();
  const clientKey = env.TIKTOK_CLIENT_KEY;
  if (!clientKey) {
    return Response.json(
      {
        error: 'tiktok_not_configured',
        message:
          'TikTok is not configured yet — a TikTok developer app with the Content Posting API and TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET are needed. Set them, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/tiktok/callback`;
  // P1-5: PKCE (S256) — the challenge rides in the authorize URL.
  const { state, codeChallenge } = await signOAuthStateWithPkce(user.id);
  return Response.json({
    url: buildTikTokOAuthUrl(clientKey, redirectUri, state, codeChallenge),
    // P0-6: Direct Post uses PULL_FROM_URL — TikTok downloads the video
    // from OpenDM's public media URL, so that domain must be verified
    // in the TikTok developer app or video/init is rejected at publish time.
    prerequisite:
      'Direct Post downloads the video from OpenDM (PULL_FROM_URL). Verify the OpenDM media domain in your TikTok developer app before publishing, or TikTok will reject the upload.',
  });
}
