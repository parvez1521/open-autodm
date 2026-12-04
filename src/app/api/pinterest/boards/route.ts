/**
 * GET /api/pinterest/boards — list the caller's Pinterest boards
 * (for the composer's board picker). The Pinterest account must be
 * connected via OAuth first.
 *
 * The stored access token is refreshed when it has expired (the
 * refresh token rotates — the new pair is stored back), and the
 * list is retried once with the fresh token.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { decrypt, encrypt } from '@/lib/crypto';
import { getEnv } from '@/lib/env';
import { listPinterestBoards, refreshPinterestAccessToken } from '@/lib/pinterest/oauth';
import { platformDef } from '@/lib/publish/platforms';
import type { SocialAccountRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:pinterest-boards');

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  // Removed 2026-12-05 (owner order): Pinterest is no longer a Cross
  // Posting platform. The route file stays, but the registry no longer
  // lists it, so it answers 404 instead of starting OAuth.
  if (!platformDef('pinterest')) {
    return Response.json({ error: 'Pinterest is no longer available for cross-posting.' }, { status: 404 });
  }

  const db = createServiceClient();

  const { data: account, error: accountError } = await db
    .from('social_accounts')
    .select('*')
    .eq('user_id', user.id)
    .eq('platform', 'pinterest')
    .eq('is_active', true)
    .order('connected_at', { ascending: false })
    .limit(1)
    .maybeSingle<SocialAccountRow>();
  if (accountError || !account) {
    return Response.json({ error: 'No Pinterest account connected.' }, { status: 404 });
  }

  const env = getEnv();
  let accessToken = decrypt(account.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  try {
    const boards = await listPinterestBoards(accessToken);
    return Response.json({ boards });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (!/failed: 401/.test(message)) throw err;
    // Token expired — refresh (rotating) and retry once.
    const refreshToken = account.refresh_token_encrypted
      ? decrypt(account.refresh_token_encrypted, env.TOKEN_ENCRYPTION_KEY)
      : null;
    if (!refreshToken || !env.PINTEREST_CLIENT_ID || !env.PINTEREST_CLIENT_SECRET) {
      return Response.json(
        { error: 'Pinterest access expired. Reconnect the account on the Cross Posting page.' },
        { status: 401 }
      );
    }
    try {
      const refreshed = await refreshPinterestAccessToken(
        refreshToken,
        env.PINTEREST_CLIENT_ID,
        env.PINTEREST_CLIENT_SECRET
      );
      await db
        .from('social_accounts')
        .update({
          access_token_encrypted: encrypt(refreshed.access_token, env.TOKEN_ENCRYPTION_KEY),
          refresh_token_encrypted: refreshed.refresh_token
            ? encrypt(refreshed.refresh_token, env.TOKEN_ENCRYPTION_KEY)
            : account.refresh_token_encrypted,
          token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', account.id);
      accessToken = refreshed.access_token;
    } catch (refreshErr) {
      logger.warn({ userId: user.id, err: refreshErr }, 'Pinterest token refresh failed');
      return Response.json(
        { error: 'Pinterest access expired. Reconnect the account on the Cross Posting page.' },
        { status: 401 }
      );
    }
  }

  try {
    const boards = await listPinterestBoards(accessToken);
    return Response.json({ boards });
  } catch (err) {
    logger.error({ err, userId: user.id }, 'Failed to list Pinterest boards');
    return Response.json({ error: 'Failed to load your Pinterest boards.' }, { status: 500 });
  }
}
