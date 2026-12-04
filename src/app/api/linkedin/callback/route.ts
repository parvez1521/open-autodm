/**
 * GET /api/linkedin/callback — LinkedIn OAuth callback. Exchanges
 * the code for an access token (60 days — LinkedIn issues no
 * refresh token for member tokens), fetches the member profile, and
 * upserts the social_accounts row (platform 'linkedin'). Redirects
 * back to /publish with linkedin_connected=true (or
 * linkedin_error=...).
 *
 * Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * never logged. When the 60-day token expires, the processor fails
 * the target terminally with a reconnect prompt.
 */

import { createServiceClient } from '@/lib/supabase/service';
import { isSocialAccountOwnedByAnotherUser } from '@/lib/publish/socialAccountOwnership';
import { encrypt } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';
import { verifyOAuthState } from '@/lib/instagram/oauth';
import { exchangeLinkedInCodeForTokens, getLinkedInProfile } from '@/lib/linkedin/oauth';
import { platformDef } from '@/lib/publish/platforms';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {

  // Removed 2026-12-05 (owner order): LinkedIn is no longer a Cross
  // Posting platform. The route file stays, but the registry no longer
  // lists it, so it answers 404 instead of starting OAuth.
  if (!platformDef('linkedin')) {
    return Response.json({ error: 'LinkedIn is no longer available for cross-posting.' }, { status: 404 });
  }

  const url = new URL(request.url);
  const appUrl = getAppUrl(request);
  const publishRedirect = (params: string): Response =>
    Response.redirect(`${appUrl}/publish?${params}`, 302);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  if (error || !code || !state) {
    return publishRedirect(`linkedin_error=${error ?? 'access_denied'}`);
  }

  const stateResult = await verifyOAuthState(state).catch(() => null);
  if (!stateResult) return publishRedirect('linkedin_error=invalid_callback');
  const userId = stateResult.userId;

  const env = getEnv();
  const clientId = env.LINKEDIN_CLIENT_ID;
  const clientSecret = env.LINKEDIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) return publishRedirect('linkedin_error=not_configured');

  const redirectUri = `${appUrl}/api/linkedin/callback`;
  try {
    const tokens = await exchangeLinkedInCodeForTokens(code, clientId, clientSecret, redirectUri);
    const profile = await getLinkedInProfile(tokens.access_token);

    const db = createServiceClient();
    // P0-1: never let one user steal another's connected account —
    // the upsert conflicts on (platform, platform_user_id).
    if (await isSocialAccountOwnedByAnotherUser(db, 'linkedin', profile.sub, userId)) {
      return publishRedirect('linkedin_error=already_connected');
    }
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
    const { error: upsertError } = await db.from('social_accounts').upsert(
      {
        user_id: userId,
        workspace_id: null,
        platform: 'linkedin',
        platform_user_id: profile.sub,
        display_name: profile.name,
        avatar_url: profile.pictureUrl,
        access_token_encrypted: encrypt(tokens.access_token, env.TOKEN_ENCRYPTION_KEY),
        refresh_token_encrypted: null,
        token_expires_at: expiresAt,
        scopes: 'openid profile w_member_social',
        is_active: true,
        last_error: null,
      },
      { onConflict: 'platform,platform_user_id' }
    );
    if (upsertError) throw new Error(`LinkedIn account save failed: ${upsertError.message}`);
    return publishRedirect('linkedin_connected=true');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'LinkedIn connect failed';
    return publishRedirect(`linkedin_error=${encodeURIComponent(message)}`);
  }
}
