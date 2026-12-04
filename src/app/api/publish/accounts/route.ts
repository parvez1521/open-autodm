/**
 * /api/publish/accounts — connected social accounts for cross-posting.
 *
 * GET  — list the caller's connected accounts (tokens are never
 *        returned to the browser).
 * POST — token-based account connect. No platform currently connects
 *        by pasted token: OAuth platforms (TikTok, Threads, Pinterest,
 *        YouTube, LinkedIn) connect through their own OAuth routes,
 *        and Facebook/Instagram through the dashboard — POST rejects
 *        them with a plain pointer instead of accepting a pasted
 *        token that would never work.
 *
 * Secrets are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY and
 * stored in social_accounts (same as the YouTube/LinkedIn OAuth
 * callbacks). A reconnect re-activates a disconnected row.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { platformDef } from '@/lib/publish/platforms';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';
import type { CrossPostPlatform, SocialAccountRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-accounts');

/** Platforms that connect by pasting a token/credentials, not OAuth.
 * None at present — the token platforms (Telegram, Bluesky, Mastodon,
 * Discord, WordPress) were removed 2026-12-02. */
const TOKEN_PLATFORMS: CrossPostPlatform[] = [];

type PublicAccount = Omit<
  SocialAccountRow,
  'access_token_encrypted' | 'refresh_token_encrypted' | 'user_id'
>;

function publicAccount(row: SocialAccountRow): PublicAccount {
  return {
    id: row.id,
    platform: row.platform,
    workspace_id: row.workspace_id,
    platform_user_id: row.platform_user_id,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    token_expires_at: row.token_expires_at,
    scopes: row.scopes,
    is_active: row.is_active,
    last_error: row.last_error,
    connected_at: row.connected_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    metadata: row.metadata,
  };
}


function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** OAuth client presence per platform (booleans only — never a secret
 * value). Read straight from process.env, not getEnv(): this route
 * must answer in the test env too, and getEnv() throws when unrelated
 * required vars are missing. A platform is "configured" when both its
 * client id/key and its client secret are set as worker vars — the
 * connect route still 409s until then, and the Accounts tab only
 * offers a Connect button for a gated platform once it is configured
 * (otherwise the button would lead nowhere). */
const OAUTH_CLIENT_VARS: Record<string, [string, string]> = {
  youtube: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  linkedin: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  pinterest: ['PINTEREST_CLIENT_ID', 'PINTEREST_CLIENT_SECRET'],
  tiktok: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
  threads: ['THREADS_CLIENT_ID', 'THREADS_CLIENT_SECRET'],
};

export type PublishConfiguredPlatforms = Record<string, boolean>;

function configuredOAuthPlatforms(): PublishConfiguredPlatforms {
  const out: PublishConfiguredPlatforms = {};
  for (const [platform, [idVar, secretVar]] of Object.entries(OAUTH_CLIENT_VARS)) {
    out[platform] =
      Boolean(process.env[idVar]?.trim()) && Boolean(process.env[secretVar]?.trim());
  }
  return out;
}

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  const { data, error } = await db
    .from('social_accounts')
    .select('*')
    .eq('user_id', user.id)
    .order('connected_at', { ascending: false });
  if (error) {
    logger.error({ err: error, userId: user.id }, 'Failed to list social accounts');
    return Response.json({ error: 'Failed to load connected accounts' }, { status: 500 });
  }
  return Response.json({
    accounts: (data as SocialAccountRow[]).map(publicAccount),
    configured: configuredOAuthPlatforms(),
  });
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  // P1-6: connecting an account needs owner/admin in workspace mode.
  const gate = await requirePublishAccountRole(request, user.id);
  if (gate) return gate;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const platform = asString(body.platform) as CrossPostPlatform;
  const def = platformDef(platform);

  if (!def || !TOKEN_PLATFORMS.includes(platform)) {
    if (platform === 'x') {
      return Response.json(
        { error: 'X is paid-only ($0.015 per post) and cannot be connected on the free plan.' },
        { status: 400 }
      );
    }
    if (['tiktok', 'threads', 'pinterest', 'youtube', 'linkedin'].includes(platform)) {
      return Response.json(
        { error: `${def?.name ?? platform} connects through OAuth — use its connect button on the Cross Posting page.` },
        { status: 400 }
      );
    }
    if (['facebook', 'instagram'].includes(platform)) {
      return Response.json(
        { error: `${def?.name ?? platform} connects through the dashboard, not here.` },
        { status: 400 }
      );
    }
    return Response.json({ error: 'Unknown platform.' }, { status: 400 });
  }

  // No platform connects by pasted token any more — every known
  // platform is handled by the pointer branches above.
  return Response.json({ error: 'Unknown platform.' }, { status: 400 });
}
