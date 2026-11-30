/**
 * GET /api/tiktok/callback — TikTok OAuth callback. Exchanges the
 * code for access + refresh tokens, fetches the creator profile,
 * and upserts the social_accounts row (platform 'tiktok'). Redirects
 * back to /publish with tiktok_connected=true (or tiktok_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. TikTok access tokens last 24h; the processor
 * refreshes them at publish time.
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { codeVerifierFromState } from '@/lib/publish/pkce';
import { TIKTOK_SCOPES, exchangeTikTokCodeForTokens, getTikTokUserInfo } from '@/lib/tiktok/oauth';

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
    return publishRedirect(`tiktok_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('tiktok_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientKey = env.TIKTOK_CLIENT_KEY;
  const clientSecret = env.TIKTOK_CLIENT_SECRET;
  if (!clientKey || !clientSecret) return publishRedirect('tiktok_error=not_configured');

  const redirectUri = `${appUrl}/api/tiktok/callback`;
  try {
    // P1-5: PKCE — present the verifier captured at connect time.
    const tokens = await exchangeTikTokCodeForTokens(code, clientKey, clientSecret, redirectUri, codeVerifierFromState(stateResult));
    const profile = await getTikTokUserInfo(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'tiktok', profile.openId, userId)) {
      return publishRedirect('tiktok_error=already_connected');
    }
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'tiktok',
        platform_user_id: profile.openId,
        display_name: profile.displayName,
        avatar_url: profile.avatarUrl,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: tokens.refresh_token
          ? encrypt(tokens.refresh_token, env.TOKEN_ENCRYPTION_KEY)
          : null,
        token_expires_at: expiresAt,
        scopes: TIKTOK_SCOPES,
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`TikTok account save failed: ${upsertError.message}`);
    return publishRedirect('tiktok_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TikTok connect failed';
    return publishRedirect(`tiktok_error=${encodeURIComponent(message)}`);
  }
}
