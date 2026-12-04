/**
 * GET /api/pinterest/connect — build the Pinterest authorization
 * URL (pins:read + pins:write scopes). Returns { url }; the
 * frontend navigates the browser there.
 *
 * GATE: needs a Pinterest developer app with PINTEREST_CLIENT_ID /
 * PINTEREST_CLIENT_SECRET set as worker vars, redirect URI
 * {appUrl}/api/pinterest/callback. Trial access creates pins that
 * only the owner can see — Standard access (OAuth demo video) is
 * needed for public pins. Until the vars are set this route answers
 * 409 'pinterest_not_configured' — it never pretends to work.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildPinterestOAuthUrl } from '@/lib/pinterest/oauth';
import { platformDef } from '@/lib/publish/platforms';
import { signOAuthState } from '@/lib/instagram/oauth';
import { signOAuthStateWithPkce } from '@/lib/publish/pkce';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  // Removed 2026-12-05 (owner order): Pinterest is no longer a Cross
  // Posting platform. The route file stays, but the registry no longer
  // lists it, so it answers 404 instead of starting OAuth.
  if (!platformDef('pinterest')) {
    return Response.json({ error: 'Pinterest is no longer available for cross-posting.' }, { status: 404 });
  }

  // P1-6: starting an OAuth connect needs owner/admin in workspace mode.
  const gate = await requirePublishAccountRole(request, user.id);
  if (gate) return gate;

  const env = getEnv();
  const clientId = env.PINTEREST_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      {
        error: 'pinterest_not_configured',
        message:
          'Pinterest is not configured yet — a Pinterest developer app with PINTEREST_CLIENT_ID / PINTEREST_CLIENT_SECRET is needed. Set them, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/pinterest/callback`;
  // P1-5: PKCE (S256) — the challenge rides in the authorize URL.
  const { state, codeChallenge } = await signOAuthStateWithPkce(user.id);
  return Response.json({ url: buildPinterestOAuthUrl(clientId, redirectUri, state, codeChallenge) });
}
