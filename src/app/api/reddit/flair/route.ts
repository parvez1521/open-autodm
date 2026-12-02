/**
 * GET /api/reddit/flair?subreddit=<name> — list a subreddit's link
 * flair templates (for the composer's flair picker). The Reddit
 * account must be connected via OAuth first.
 *
 * The stored access token is refreshed when it has expired (Reddit
 * refresh tokens are permanent), and the list is retried once with
 * the fresh token.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { decrypt, encrypt } from '@/lib/crypto';
import { getEnv } from '@/lib/env';
import { refreshRedditAccessToken } from '@/lib/reddit/oauth';
import { listRedditFlairTemplates } from '@/lib/reddit/publish';
import type { SocialAccountRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:reddit-flair');

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  const subreddit = new URL(request.url).searchParams.get('subreddit')?.replace(/^r\//i, '').trim() ?? '';
  if (!subreddit) {
    return Response.json({ error: 'Subreddit is required.' }, { status: 400 });
  }

  const { data: account, error: accountError } = await db
    .from('social_accounts')
    .select('*')
    .eq('user_id', user.id)
    .eq('platform', 'reddit')
    .eq('is_active', true)
    .order('connected_at', { ascending: false })
    .limit(1)
    .maybeSingle<SocialAccountRow>();
  if (accountError || !account) {
    return Response.json({ error: 'No Reddit account connected.' }, { status: 404 });
  }

  const env = getEnv();
  let accessToken = decrypt(account.access_token_encrypted, env.TOKEN_ENCRYPTION_KEY);
  try {
    const templates = await listRedditFlairTemplates(accessToken, subreddit);
    return Response.json({ templates });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (!/failed: 401/.test(message)) throw err;
    // Token expired — refresh (permanent refresh token) and retry once.
    const refreshToken = account.refresh_token_encrypted
      ? decrypt(account.refresh_token_encrypted, env.TOKEN_ENCRYPTION_KEY)
      : null;
    if (!refreshToken || !env.REDDIT_CLIENT_ID || !env.REDDIT_CLIENT_SECRET) {
      return Response.json(
        { error: 'Reddit access expired. Reconnect the account on the Cross Posting page.' },
        { status: 401 }
      );
    }
    try {
      const refreshed = await refreshRedditAccessToken(
        refreshToken,
        env.REDDIT_CLIENT_ID,
        env.REDDIT_CLIENT_SECRET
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
      logger.warn({ userId: user.id, err: refreshErr }, 'Reddit token refresh failed');
      return Response.json(
        { error: 'Reddit access expired. Reconnect the account on the Cross Posting page.' },
        { status: 401 }
      );
    }
  }

  try {
    const templates = await listRedditFlairTemplates(accessToken, subreddit);
    return Response.json({ templates });
  } catch (err) {
    logger.error({ err, userId: user.id, subreddit }, 'Failed to list Reddit flair templates');
    return Response.json({ error: 'Failed to load flair templates for this subreddit.' }, { status: 500 });
  }
}
