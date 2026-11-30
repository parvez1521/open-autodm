/**
 * GET /api/reddit/connect — build the Reddit authorization URL
 * (submit + identity scopes, permanent duration). Returns { url };
 * the frontend navigates the browser there.
 *
 * GATE: needs a Reddit app (web app type) with REDDIT_CLIENT_ID /
 * REDDIT_CLIENT_SECRET set as worker vars, redirect URI
 * {appUrl}/api/reddit/callback. Until then this route answers 409
 * 'reddit_not_configured' — it never pretends to work.
 *
 * Commercial use note: Reddit's free API tier is for non-commercial
 * use; commercial use needs a negotiated contract. OpenDM publishes
 * the owner's own posts through their own Reddit account — identical
 * content cross-posted to many subreddits is treated as spam by
 * Reddit, so the composer warns about that per subreddit.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getAppUrl, getEnv } from '@/lib/env';
import { buildRedditOAuthUrl } from '@/lib/reddit/oauth';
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
  const clientId = env.REDDIT_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      {
        error: 'reddit_not_configured',
        message:
          'Reddit is not configured yet — a Reddit app with REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET is needed. Set them, then try again.',
      },
      { status: 409 }
    );
  }

  const redirectUri = `${getAppUrl(request)}/api/reddit/callback`;
  // P1-5: PKCE (S256) — the challenge rides in the authorize URL.
  const { state, codeChallenge } = await signOAuthStateWithPkce(user.id);
  return Response.json({ url: buildRedditOAuthUrl(clientId, redirectUri, state, codeChallenge) });
}
