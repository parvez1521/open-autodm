/**
 * GET /api/linkedin/connect — build the LinkedIn consent URL
 * (openid + profile + w_member_social). Returns { url }; the
 * frontend navigates the browser there.
 *
 * GATE (P3, 2026-11-30): needs a LinkedIn app with the "Share on
 * LinkedIn" product and LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET
 * set as worker vars, with the redirect URI
 * {appUrl}/api/linkedin/callback registered in the app. Until then
 * this route answers 409 'linkedin_not_configured' — it never
 * pretends to work.
 *
 * Personal profile only — Company Pages are out of scope (they
 * need the manually-reviewed Community Management API).
 * Accounts are user-scoped (the state carries the user id only);
 * workspace binding is a follow-up — the publish processor still
 * enforces ownership by user_id before any post.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildLinkedInOAuthUrl } from '@/lib/linkedin/oauth';
import { platformDef } from '@/lib/publish/platforms';
import { signOAuthState } from '@/lib/instagram/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  // Removed 2026-12-05 (owner order): LinkedIn is no longer a Cross
  // Posting platform. The route file stays, but the registry no longer
  // lists it, so it answers 404 instead of starting OAuth.
  if (!platformDef('linkedin')) {
    return Response.json({ error: 'LinkedIn is no longer available for cross-posting.' }, { status: 404 });
  }

  const env = getEnv();
  const clientId = env.LINKEDIN_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      {
        error: 'linkedin_not_configured',
        message:
          'LinkedIn is not configured yet — a LinkedIn app with the Share on LinkedIn product is needed. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/linkedin/callback`;
  const state = await signOAuthState(user.id);
  return Response.json({ url: buildLinkedInOAuthUrl(clientId, redirectUri, state) });
}
