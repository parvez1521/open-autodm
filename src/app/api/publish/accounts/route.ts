/**
 * /api/publish/accounts — connected social accounts for cross-posting.
 *
 * GET  — list the caller's connected accounts (tokens are never
 *        returned to the browser).
 * POST — connect a token-based account (Telegram, Bluesky, Mastodon,
 *        Discord, WordPress). The credentials are verified live
 *        against the platform before anything is stored, so a
 *        mistyped token fails here instead of at publish time.
 *        OAuth platforms (TikTok, Threads, Pinterest, Reddit,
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
import { getEnv } from '@/lib/env';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { encrypt } from '@/lib/crypto';
import { listMembershipsForUser } from '@/lib/tenancy/context';
import { resolveRouteWorkspaceContext } from '@/lib/tenancy/routeContext';
import { platformDef } from '@/lib/publish/platforms';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';
import { verifyTelegramBot } from '@/lib/telegram/publish';
import { verifyBlueskyCredentials } from '@/lib/bluesky/publish';
import { normalizeMastodonInstance, verifyMastodonCredentials } from '@/lib/mastodon/publish';
import { verifyDiscordWebhook } from '@/lib/discord/publish';
import { normalizeWordPressSite, verifyWordPressCredentials } from '@/lib/wordpress/publish';
import type { CrossPostPlatform, SocialAccountRow } from '@/lib/types';
import type { SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-accounts');

/** Platforms that connect by pasting a token/credentials, not OAuth. */
const TOKEN_PLATFORMS: CrossPostPlatform[] = ['telegram', 'bluesky', 'mastodon', 'discord', 'wordpress'];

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

async function resolveWorkspaceId(
  db: SupabaseClient,
  userId: string,
  request: Request
): Promise<string | null> {
  const header = request.headers.get('x-workspace-id');
  const selector =
    header && header.trim().length > 0
      ? header
      : new URL(request.url).searchParams.get('workspace');
  if (!selector) {
    const memberships = await listMembershipsForUser(db, userId);
    if (memberships.length === 1) return memberships[0]!.workspaceId;
    return null;
  }
  const resolved = await resolveRouteWorkspaceContext(db, userId, selector);
  return resolved.ok ? resolved.ctx.workspaceId : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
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
  return Response.json({ accounts: (data as SocialAccountRow[]).map(publicAccount) });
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
  const credentials =
    body.credentials && typeof body.credentials === 'object'
      ? (body.credentials as Record<string, unknown>)
      : {};
  const def = platformDef(platform);

  if (!def || !TOKEN_PLATFORMS.includes(platform)) {
    if (platform === 'x') {
      return Response.json(
        { error: 'X is paid-only ($0.015 per post) and cannot be connected on the free plan.' },
        { status: 400 }
      );
    }
    if (platform === 'google_business') {
      return Response.json(
        { error: 'Google Business Profile publishing is not available yet.' },
        { status: 400 }
      );
    }
    if (['tiktok', 'threads', 'pinterest', 'reddit', 'youtube', 'linkedin'].includes(platform)) {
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

  // Verify live against the platform first — a bad token fails here,
  // plainly, instead of failing every publish later.
  let platformUserId: string;
  let displayName: string;
  let secretToStore: string;
  let metadata: Record<string, unknown> = {};
  let avatarUrl: string | null = null;
  try {
    if (platform === 'telegram') {
      const botToken = asString(credentials.botToken);
      const chatId = asString(credentials.chatId);
      if (!botToken) return Response.json({ error: 'Bot token is required.' }, { status: 400 });
      // A bot cannot post to its own username — it needs a destination
      // chat (a channel @name or a numeric chat id) where the bot is
      // an admin/member. Required at connect time, stored in metadata.
      if (!chatId) {
        return Response.json(
          { error: 'Chat ID is required — the channel (@name) or chat the bot posts to.' },
          { status: 400 }
        );
      }
      const verified = await verifyTelegramBot(botToken);
      platformUserId = verified.username;
      displayName = `@${verified.username}`;
      secretToStore = botToken;
      metadata = { chatId };
    } else if (platform === 'bluesky') {
      const identifier = asString(credentials.identifier);
      const appPassword = asString(credentials.appPassword);
      if (!identifier || !appPassword) {
        return Response.json({ error: 'Handle and app password are required.' }, { status: 400 });
      }
      const session = await verifyBlueskyCredentials(identifier, appPassword);
      platformUserId = session.did;
      displayName = session.handle;
      secretToStore = appPassword;
      metadata = { handle: session.handle };
    } else if (platform === 'mastodon') {
      const instanceUrl = asString(credentials.instanceUrl);
      const accessToken = asString(credentials.accessToken);
      if (!instanceUrl || !accessToken) {
        return Response.json({ error: 'Instance URL and access token are required.' }, { status: 400 });
      }
      const instance = normalizeMastodonInstance(instanceUrl);
      const verified = await verifyMastodonCredentials(instance, accessToken);
      platformUserId = `${instance}::${verified.id}`;
      displayName = `@${verified.username}@${instance.replace(/^https?:\/\//, '')}`;
      secretToStore = accessToken;
      metadata = { instanceUrl: instance, username: verified.username };
    } else if (platform === 'discord') {
      const webhookUrl = asString(credentials.webhookUrl);
      if (!webhookUrl) return Response.json({ error: 'Webhook URL is required.' }, { status: 400 });
      const verified = await verifyDiscordWebhook(webhookUrl);
      platformUserId = verified.id;
      displayName = verified.name ?? `Webhook ${verified.id.slice(0, 8)}`;
      secretToStore = webhookUrl;
      metadata = { channelId: verified.channelId, webhookName: verified.name };
    } else {
      // wordpress
      const siteUrl = asString(credentials.siteUrl);
      const username = asString(credentials.username);
      const appPassword = asString(credentials.appPassword);
      if (!siteUrl || !username || !appPassword) {
        return Response.json({ error: 'Site URL, username and application password are required.' }, { status: 400 });
      }
      const site = normalizeWordPressSite(siteUrl);
      const verified = await verifyWordPressCredentials(site, username, appPassword);
      platformUserId = `${site}::${verified.id}`;
      displayName = verified.name;
      secretToStore = appPassword;
      metadata = { siteUrl: site, username };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification failed.';
    logger.warn({ userId: user.id, platform, err }, 'Social account verification failed');
    return Response.json({ error: message }, { status: 400 });
  }

  const workspaceId = await resolveWorkspaceId(db, user.id, request);
  const encryptedSecret = encrypt(secretToStore, getEnv().TOKEN_ENCRYPTION_KEY);

  // Reconnect: if this user already has this account, refresh its
  // token and re-activate it instead of creating a duplicate row.
  const { data: existing } = await db
    .from('social_accounts')
    .select('id')
    .eq('user_id', user.id)
    .eq('platform', platform)
    .eq('platform_user_id', platformUserId)
    .maybeSingle<{ id: string }>();

  if (existing) {
    const { data, error } = await db
      .from('social_accounts')
      .update({
        access_token_encrypted: encryptedSecret,
        refresh_token_encrypted: null,
        display_name: displayName,
        avatar_url: avatarUrl,
        metadata,
        is_active: true,
        last_error: null,
        connected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*')
      .maybeSingle<SocialAccountRow>();
    if (error || !data) {
      logger.error({ err: error, userId: user.id, platform }, 'Failed to reconnect social account');
      return Response.json({ error: 'Failed to reconnect this account.' }, { status: 500 });
    }
    return Response.json({ account: publicAccount(data), reconnected: true });
  }

  const { data, error } = await db
    .from('social_accounts')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      platform,
      platform_user_id: platformUserId,
      display_name: displayName,
      avatar_url: avatarUrl,
      access_token_encrypted: encryptedSecret,
      refresh_token_encrypted: null,
      token_expires_at: null,
      scopes: null,
      metadata,
      is_active: true,
      last_error: null,
    })
    .select('*')
    .maybeSingle<SocialAccountRow>();
  if (error || !data) {
    if (error?.code === '23505') {
      return Response.json(
        { error: 'This account is already connected to another OpenDM user.' },
        { status: 409 }
      );
    }
    logger.error({ err: error, userId: user.id, platform }, 'Failed to connect social account');
    return Response.json({ error: 'Failed to connect this account.' }, { status: 500 });
  }
  return Response.json({ account: publicAccount(data), reconnected: false }, { status: 201 });
}
