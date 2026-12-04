/**
 * GET /api/pinterest/callback — Pinterest OAuth callback. Exchanges
 * the code for access + refresh tokens, fetches the Pinterest
 * account, and upserts the social_accounts row (platform
 * 'pinterest'). Redirects back to /publish with
 * pinterest_connected=true (or pinterest_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. Pinterest access tokens last 30 days and the refresh
 * token rotates on every refresh (60-day window) — the processor
 * refreshes at publish time and stores the new pair.
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { codeVerifierFromState } from '@/lib/publish/pkce';
import { PINTEREST_SCOPES, exchangePinterestCodeForTokens, getPinterestUser } from '@/lib/pinterest/oauth';
import { platformDef } from '@/lib/publish/platforms';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {

  // Removed 2026-12-05 (owner order): Pinterest is no longer a Cross
  // Posting platform. The route file stays, but the registry no longer
  // lists it, so it answers 404 instead of starting OAuth.
  if (!platformDef('pinterest')) {
    return Response.json({ error: 'Pinterest is no longer available for cross-posting.' }, { status: 404 });
  }

  const url = new URL(request.url);
  const appUrl = getAppUrl(request);
  const publishRedirect = (params: string): Response =>
    Response.redirect(`${appUrl}/publish?${params}`, 302);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  if (error || !code || !state) {
    return publishRedirect(`pinterest_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('pinterest_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientId = env.PINTEREST_CLIENT_ID;
  const clientSecret = env.PINTEREST_CLIENT_SECRET;
  if (!clientId || !clientSecret) return publishRedirect('pinterest_error=not_configured');

  const redirectUri = `${appUrl}/api/pinterest/callback`;
  try {
    // P1-5: PKCE — present the verifier captured at connect time.
    const tokens = await exchangePinterestCodeForTokens(code, clientId, clientSecret, redirectUri, codeVerifierFromState(stateResult));
    const profile = await getPinterestUser(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'pinterest', profile.username, userId)) {
      return publishRedirect('pinterest_error=already_connected');
    }
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'pinterest',
        platform_user_id: profile.username,
        display_name: profile.username,
        avatar_url: null,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: tokens.refresh_token
          ? encrypt(tokens.refresh_token, env.TOKEN_ENCRYPTION_KEY)
          : null,
        token_expires_at: expiresAt,
        scopes: PINTEREST_SCOPES,
        metadata: { accountType: profile.accountType },
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`Pinterest account save failed: ${upsertError.message}`);
    return publishRedirect('pinterest_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pinterest connect failed';
    return publishRedirect(`pinterest_error=${encodeURIComponent(message)}`);
  }
}
