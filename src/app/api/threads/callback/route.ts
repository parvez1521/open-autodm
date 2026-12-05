/**
 * GET /api/threads/callback — Threads OAuth callback. Exchanges the
 * code for a long-lived access token, fetches the Threads user, and
 * upserts the social_accounts row (platform 'threads'). Redirects
 * back to /publish with threads_connected=true (or threads_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. Threads access tokens last 60 days and are
 * refreshed at publish time (no refresh token is issued).
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { codeVerifierFromState } from '@/lib/publish/pkce';
import {
  THREADS_SCOPES,
  exchangeThreadsCodeForTokens,
  exchangeThreadsShortLivedForLongLived,
  getThreadsUser,
  threadsTokenExpiresAtIso,
} from '@/lib/threads/oauth';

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
    return publishRedirect(`threads_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('threads_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientId = env.THREADS_CLIENT_ID;
  const clientSecret = env.THREADS_CLIENT_SECRET;
  if (!clientId || !clientSecret) return publishRedirect('threads_error=not_configured');

  const redirectUri = `${appUrl}/api/threads/callback`;
  try {
    // P1-5: PKCE — present the verifier captured at connect time.
    const shortLived = await exchangeThreadsCodeForTokens(
      code,
      clientId,
      clientSecret,
      redirectUri,
      codeVerifierFromState(stateResult)
    );
    // The code exchange returns a short-lived token with NO
    // `expires_in` (2026-12-05: computing the expiry from it threw
    // "Invalid time value" on every connect). Exchange it for the
    // 60-day long-lived token and store THAT one.
    const tokens = await exchangeThreadsShortLivedForLongLived(shortLived.access_token, clientSecret);
    const profile = await getThreadsUser(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'threads', profile.id, userId)) {
      return publishRedirect('threads_error=already_connected');
    }
    // The long-lived `expires_in` (5184000 s = 60 days); the helper
    // falls back to 60 days if the field is ever missing, so a bad
    // expiry can never throw "Invalid time value" again.
    const expiresAt = threadsTokenExpiresAtIso(tokens.expires_in);
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'threads',
        platform_user_id: profile.id,
        display_name: profile.username,
        avatar_url: null,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: null,
        token_expires_at: expiresAt,
        scopes: THREADS_SCOPES,
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`Threads account save failed: ${upsertError.message}`);
    return publishRedirect('threads_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Threads connect failed';
    return publishRedirect(`threads_error=${encodeURIComponent(message)}`);
  }
}
