/**
 * GET /api/youtube/callback — Google OAuth callback. Exchanges the
 * code for access + refresh tokens, fetches the channel, and upserts
 * the social_accounts row (platform 'youtube'). Redirects back to
 * /publish with youtube_connected=true (or youtube_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. The refresh token never expires unless revoked, so
 * the processor refreshes the 1h access token at publish time.
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { exchangeYouTubeCodeForTokens, getYouTubeChannel } from '@/lib/youtube/oauth';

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
    return publishRedirect(`youtube_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('youtube_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return publishRedirect('youtube_error=not_configured');

  const redirectUri = `${appUrl}/api/youtube/callback`;
  try {
    const tokens = await exchangeYouTubeCodeForTokens(code, clientId, clientSecret, redirectUri);
    const channel = await getYouTubeChannel(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'youtube', channel.channelId, userId)) {
      return publishRedirect('youtube_error=already_connected');
    }
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'youtube',
        platform_user_id: channel.channelId,
        display_name: channel.title,
        avatar_url: channel.thumbnailUrl,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: tokens.refresh_token
          ? encrypt(tokens.refresh_token, env.TOKEN_ENCRYPTION_KEY)
          : null,
        token_expires_at: expiresAt,
        scopes: 'https://www.googleapis.com/auth/youtube.upload',
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`YouTube account save failed: ${upsertError.message}`);
    return publishRedirect('youtube_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'YouTube connect failed';
    return publishRedirect(`youtube_error=${encodeURIComponent(message)}`);
  }
}
