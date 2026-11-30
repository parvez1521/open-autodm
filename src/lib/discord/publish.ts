/**
 * Discord publisher (cross-post Publish, 2026-11-30).
 *
 * Incoming webhook posting — the webhook URL itself is the credential
 * (no bot, no OAuth). POST {webhookUrl}?wait=true returns the created
 * message ({id, channel_id}). An image goes in as an embed; a video
 * URL is appended to the content so Discord unfurls it.
 *
 * Pure fetch + params. No Supabase, no env access.
 */

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TEXT_CHARS = 2000;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function errorSnippet(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  return text.slice(0, 200);
}

export interface DiscordPublishParams {
  webhookUrl: string;
  text: string;
  mediaUrl?: string | null;
  mediaKind?: 'image' | 'video' | null;
  username?: string;
}

export interface DiscordPublishResult {
  messageId: string;
  postUrl: string | null;
}

/**
 * Validate a Discord webhook URL: host must be discord.com or
 * discordapp.com and the path must be /api/webhooks/{id}/{token}.
 */
export function parseDiscordWebhookUrl(webhookUrl: string): { id: string; token: string } {
  let parsed: URL;
  try {
    parsed = new URL(webhookUrl);
  } catch {
    throw new Error('Discord webhook URL is invalid');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Discord webhook URL must use https');
  }
  if (parsed.hostname !== 'discord.com' && parsed.hostname !== 'discordapp.com') {
    throw new Error('Discord webhook URL must point to discord.com');
  }
  const match = parsed.pathname.match(/^\/api\/webhooks\/([^/]+)\/([^/]+)\/?$/);
  if (!match?.[1] || !match?.[2]) {
    throw new Error('Discord webhook URL must have the form /api/webhooks/{id}/{token}');
  }
  return { id: match[1], token: match[2] };
}

/** Post a message to a channel via its incoming webhook. */
export async function publishDiscordPost(params: DiscordPublishParams): Promise<DiscordPublishResult> {
  const { webhookUrl, text, mediaUrl, mediaKind, username } = params;
  parseDiscordWebhookUrl(webhookUrl);
  if (!text) throw new Error('Discord post failed: missing text');

  let content = text;
  const embeds: { image: { url: string } }[] = [];
  if (mediaUrl && mediaKind === 'image') {
    embeds.push({ image: { url: mediaUrl } });
  } else if (mediaUrl && mediaKind === 'video') {
    content = `${text}\n${mediaUrl}`;
  }
  if ([...content].length > MAX_TEXT_CHARS) {
    throw new Error(`Discord text exceeds ${MAX_TEXT_CHARS} characters`);
  }

  const separator = webhookUrl.includes('?') ? '&' : '?';
  const res = await fetchWithTimeout(
    `${webhookUrl}${separator}wait=true`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content,
        username: username ?? 'OpenDM',
        ...(embeds.length > 0 ? { embeds } : {}),
      }),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) {
    throw new Error(`Discord post failed: ${res.status} ${await errorSnippet(res)}`);
  }
  const json = (await res.json().catch(() => ({}))) as { id?: string; channel_id?: string };
  if (!json.id) {
    throw new Error('Discord post failed: no message id returned');
  }
  return {
    messageId: json.id,
    postUrl: json.channel_id ? `https://discord.com/channels/@me/${json.channel_id}/${json.id}` : null,
  };
}

/** Verify a webhook URL with a GET (returns the webhook object). */
export async function verifyDiscordWebhook(webhookUrl: string): Promise<{
  id: string;
  name: string | null;
  channelId: string;
}> {
  parseDiscordWebhookUrl(webhookUrl);
  const res = await fetchWithTimeout(webhookUrl, { method: 'GET' }, DEFAULT_TIMEOUT_MS);
  if (!res.ok) {
    throw new Error(`Discord verify failed: ${res.status} ${await errorSnippet(res)}`);
  }
  const json = (await res.json()) as { id?: string; name?: string | null; channel_id?: string };
  if (!json.id || !json.channel_id) {
    throw new Error('Discord verify failed: no webhook id or channel id returned');
  }
  return { id: json.id, name: json.name ?? null, channelId: json.channel_id };
}
