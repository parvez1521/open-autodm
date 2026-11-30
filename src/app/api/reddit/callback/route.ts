/**
 * GET /api/reddit/callback — Reddit OAuth callback. Exchanges the
 * code for access + refresh tokens (permanent duration), fetches the
 * Reddit username, and upserts the social_accounts row (platform
 * 'reddit'). Redirects back to /publish with reddit_connected=true
 * (or reddit_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. Reddit access tokens last 1 hour; the processor
 * refreshes them at publish time with the permanent refresh token.
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { codeVerifierFromState } from '@/lib/publish/pkce';
import { REDDIT_SCOPES, exchangeRedditCodeForTokens, getRedditUser } from '@/lib/reddit/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const appUrl = getAppUrl(request);
  const publishRedirect = (params: string): Response =>
    Response.redirect(`${appUrl}/publish?${params}`, 302);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  if (error || !code || !state) {
    return publishRedirect(`reddit_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('reddit_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientId = env.REDDIT_CLIENT_ID;
  const clientSecret = env.REDDIT_CLIENT_SECRET;
  if (!clientId || !clientSecret) return publishRedirect('reddit_error=not_configured');

  const redirectUri = `${appUrl}/api/reddit/callback`;
  try {
    // P1-5: PKCE — present the verifier captured at connect time.
    const tokens = await exchangeRedditCodeForTokens(code, clientId, clientSecret, redirectUri, codeVerifierFromState(stateResult));
    const profile = await getRedditUser(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'reddit', profile.username, userId)) {
      return publishRedirect('reddit_error=already_connected');
    }
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'reddit',
        platform_user_id: profile.username,
        display_name: `u/${profile.username}`,
        avatar_url: null,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: tokens.refresh_token
          ? encrypt(tokens.refresh_token, env.TOKEN_ENCRYPTION_KEY)
          : null,
        token_expires_at: expiresAt,
        scopes: REDDIT_SCOPES,
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`Reddit account save failed: ${upsertError.message}`);
    return publishRedirect('reddit_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Reddit connect failed';
    return publishRedirect(`reddit_error=${encodeURIComponent(message)}`);
  }
}
