/**
 * Telegram publisher (cross-post Publish, 2026-11-30).
 *
 * Bot API, no OAuth app needed: the user creates a bot via @BotFather
 * and makes it a channel admin with Post Messages. Text goes via
 * sendMessage; an image/video goes via sendPhoto/sendVideo with the
 * text as the caption (captions are capped at 1024 chars — overlong
 * captions throw instead of being truncated, so the target fails with
 * a clear message).
 *
 * Pure fetch + params. No Supabase, no env access.
 */

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_MESSAGE_CHARS = 4096;
const MAX_CAPTION_CHARS = 1024;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function errorSnippet(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  return text.slice(0, 200);
}

export interface TelegramPublishParams {
  botToken: string;
  chatId: string;
  text: string;
  mediaUrl?: string | null;
  mediaKind?: 'image' | 'video' | null;
}

export interface TelegramPublishResult {
  messageId: number;
  postUrl: string | null;
}

function telegramPostUrl(chatId: string, messageId: number): string | null {
  if (!chatId.startsWith('@')) return null;
  return `https://t.me/${chatId.slice(1)}/${messageId}`;
}

async function callTelegramMethod(
  botToken: string,
  method: string,
  body: Record<string, unknown>
): Promise<{ message_id: number }> {
  const res = await fetchWithTimeout(
    `${TELEGRAM_API_BASE}/bot${botToken}/${method}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) {
    throw new Error(`Telegram send failed: ${res.status} ${await errorSnippet(res)}`);
  }
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };
  if (json.ok === false || typeof json.result?.message_id !== 'number') {
    throw new Error(`Telegram send failed: ${json.description ?? 'no message id returned'}`);
  }
  return { message_id: json.result.message_id };
}

/** Publish a text post, or a photo/video with the text as caption. */
export async function publishTelegramPost(params: TelegramPublishParams): Promise<TelegramPublishResult> {
  const { botToken, chatId, text, mediaUrl, mediaKind } = params;
  if (!botToken) throw new Error('Telegram send failed: missing bot token');
  if (!chatId) throw new Error('Telegram send failed: missing chat id');
  if (!text) throw new Error('Telegram send failed: missing text');

  if (mediaUrl && mediaKind === 'image') {
    if ([...text].length > MAX_CAPTION_CHARS) {
      throw new Error(`Telegram caption exceeds ${MAX_CAPTION_CHARS} characters`);
    }
    const { message_id } = await callTelegramMethod(botToken, 'sendPhoto', {
      chat_id: chatId,
      photo: mediaUrl,
      caption: text,
    });
    return { messageId: message_id, postUrl: telegramPostUrl(chatId, message_id) };
  }

  if (mediaUrl && mediaKind === 'video') {
    if ([...text].length > MAX_CAPTION_CHARS) {
      throw new Error(`Telegram caption exceeds ${MAX_CAPTION_CHARS} characters`);
    }
    const { message_id } = await callTelegramMethod(botToken, 'sendVideo', {
      chat_id: chatId,
      video: mediaUrl,
      caption: text,
    });
    return { messageId: message_id, postUrl: telegramPostUrl(chatId, message_id) };
  }

  if ([...text].length > MAX_MESSAGE_CHARS) {
    throw new Error(`Telegram text exceeds ${MAX_MESSAGE_CHARS} characters`);
  }
  const { message_id } = await callTelegramMethod(botToken, 'sendMessage', {
    chat_id: chatId,
    text,
  });
  return { messageId: message_id, postUrl: telegramPostUrl(chatId, message_id) };
}

/** Verify a bot token via getMe. Returns the bot username. */
export async function verifyTelegramBot(botToken: string): Promise<{ username: string }> {
  if (!botToken) throw new Error('Telegram verify failed: missing bot token');
  const res = await fetchWithTimeout(
    `${TELEGRAM_API_BASE}/bot${botToken}/getMe`,
    { method: 'GET' },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) {
    throw new Error(`Telegram verify failed: ${res.status} ${await errorSnippet(res)}`);
  }
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { username?: string };
  };
  if (json.ok === false || !json.result?.username) {
    throw new Error(`Telegram verify failed: ${json.description ?? 'no username returned'}`);
  }
  return { username: json.result.username };
}
