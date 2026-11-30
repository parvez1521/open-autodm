/**
 * GET /api/threads/connect — build the Threads authorization URL
 * (threads_basic + threads_content_publish scopes). Returns { url };
 * the frontend navigates the browser there.
 *
 * GATE: needs a Threads app (created through the Meta developer
 * console) with threads_content_publish approved in App Review and
 * THREADS_CLIENT_ID / THREADS_CLIENT_SECRET set as worker vars,
 * redirect URI {appUrl}/api/threads/callback. Until then this route
 * answers 409 'threads_not_configured' — it never pretends to work.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildThreadsOAuthUrl } from '@/lib/threads/oauth';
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
  const clientId = env.THREADS_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      {
        error: 'threads_not_configured',
        message:
          'Threads is not configured yet — a Threads app with threads_content_publish approved and THREADS_CLIENT_ID / THREADS_CLIENT_SECRET are needed. Set them, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/threads/callback`;
  // P1-5: PKCE (S256) — the challenge rides in the authorize URL.
  const { state, codeChallenge } = await signOAuthStateWithPkce(user.id);
  return Response.json({ url: buildThreadsOAuthUrl(clientId, redirectUri, state, codeChallenge) });
}
