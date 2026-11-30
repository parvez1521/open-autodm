/**
 * Mastodon publisher (cross-post Publish, 2026-11-30).
 *
 * Mastodon REST API, per instance. Media goes up first via
 * POST /api/v2/media (multipart), then the status is created via
 * POST /api/v1/statuses with the returned media ids. The instance
 * URL is a variable, not a constant — it comes from the connected
 * account's metadata and must be https.
 *
 * Pure fetch + params. No Supabase, no env access.
 */

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TEXT_CHARS = 500;
const MAX_SPOILER_CHARS = 100;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function errorSnippet(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  return text.slice(0, 200);
}

function fail(step: string, res: Response, snippet: string): never {
  throw new Error(`Mastodon ${step} failed: ${res.status} ${snippet}`);
}

export interface MastodonPublishParams {
  instanceUrl: string;
  accessToken: string;
  text: string;
  mediaUrls?: string[];
  mediaAltText?: string;
  visibility?: 'public' | 'unlisted' | 'private' | 'direct';
  spoilerText?: string;
}

export interface MastodonPublishResult {
  statusId: string;
  postUrl: string;
}

/** Strip the trailing slash and require https. */
export function normalizeMastodonInstance(instanceUrl: string): string {
  const normalized = instanceUrl.replace(/\/+$/, '');
  if (!normalized.startsWith('https://')) {
    throw new Error('Mastodon instance URL must use https');
  }
  return normalized;
}

function mimeFromUrl(url: string, fallback: string): string {
  const ext = url.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'mp4') return 'video/mp4';
  if (ext === 'mov') return 'video/quicktime';
  return fallback;
}

function basenameFromUrl(url: string): string {
  const name = url.split('?')[0]?.split('/').pop();
  return name && name.length > 0 ? name : 'media';
}

/** Poll GET /api/v1/media/:id until the processed file URL appears (P1-2). */
const MEDIA_POLL_ATTEMPTS = 15;
const MEDIA_POLL_INTERVAL_MS = 2000;

async function pollMastodonMediaReady(instance: string, accessToken: string, mediaId: string): Promise<void> {
  for (let attempt = 0; attempt < MEDIA_POLL_ATTEMPTS; attempt++) {
    const res = await fetchWithTimeout(
      `${instance}/api/v1/media/${mediaId}`,
      { method: 'GET', headers: { Authorization: `Bearer ${accessToken}` } },
      DEFAULT_TIMEOUT_MS
    );
    if (!res.ok) fail('media status', res, await errorSnippet(res));
    const json = (await res.json()) as { url?: string | null };
    if (json.url) return;
    if (attempt < MEDIA_POLL_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, MEDIA_POLL_INTERVAL_MS));
    }
  }
  throw new Error('Mastodon media is still processing — try again shortly');
}

/** Fetch media bytes and upload them to the instance. Returns the media id. */
export async function uploadMastodonMedia(
  instance: string,
  accessToken: string,
  mediaUrl: string,
  description?: string
): Promise<string> {
  const mediaRes = await fetchWithTimeout(mediaUrl, { method: 'GET' }, DEFAULT_TIMEOUT_MS);
  if (!mediaRes.ok) fail('media fetch', mediaRes, await errorSnippet(mediaRes));
  const bytes = await mediaRes.arrayBuffer();
  const mimeType = mimeFromUrl(mediaUrl, mediaRes.headers.get('content-type') ?? 'image/jpeg');

  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mimeType }), basenameFromUrl(mediaUrl));
  if (description) form.append('description', description);

  const res = await fetchWithTimeout(
    `${instance}/api/v2/media`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('media upload', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: string; url?: string | null };
  if (!json.id) {
    throw new Error('Mastodon media upload failed: no media id returned');
  }
  // Videos return 202 with url null until processing finishes — the
  // status must not be posted until the file URL exists (P1-2 fix).
  if (res.status === 202 || !json.url) {
    await pollMastodonMediaReady(instance, accessToken, json.id);
  }
  return json.id;
}

/** Publish a status, optionally with media attachments. */
export async function publishMastodonPost(params: MastodonPublishParams): Promise<MastodonPublishResult> {
  const { accessToken, text, mediaUrls = [], mediaAltText, visibility, spoilerText } = params;
  const instance = normalizeMastodonInstance(params.instanceUrl);
  if (!accessToken) throw new Error('Mastodon post failed: missing access token');
  if (!text) throw new Error('Mastodon post failed: missing text');
  if ([...text].length > MAX_TEXT_CHARS) {
    throw new Error(`Mastodon text exceeds ${MAX_TEXT_CHARS} characters`);
  }
  if (spoilerText && [...spoilerText].length > MAX_SPOILER_CHARS) {
    throw new Error(`Mastodon spoiler text exceeds ${MAX_SPOILER_CHARS} characters`);
  }

  const mediaIds: string[] = [];
  for (const mediaUrl of mediaUrls) {
    mediaIds.push(await uploadMastodonMedia(instance, accessToken, mediaUrl, mediaAltText));
  }

  const body: Record<string, unknown> = { status: text };
  if (mediaIds.length > 0) body.media_ids = mediaIds;
  if (visibility) body.visibility = visibility;
  if (spoilerText) body.spoiler_text = spoilerText;

  const res = await fetchWithTimeout(
    `${instance}/api/v1/statuses`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('post', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: string; url?: string };
  if (!json.id || !json.url) {
    throw new Error('Mastodon post failed: no status id or url returned');
  }
  return { statusId: json.id, postUrl: json.url };
}

/** Verify an access token via GET /api/v1/accounts/verify_credentials. */
export async function verifyMastodonCredentials(
  instanceUrl: string,
  accessToken: string
): Promise<{ id: string; username: string }> {
  const instance = normalizeMastodonInstance(instanceUrl);
  if (!accessToken) throw new Error('Mastodon verify failed: missing access token');
  const res = await fetchWithTimeout(
    `${instance}/api/v1/accounts/verify_credentials`,
    { method: 'GET', headers: { Authorization: `Bearer ${accessToken}` } },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('verify', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: string; username?: string };
  if (!json.id || !json.username) {
    throw new Error('Mastodon verify failed: no account id or username returned');
  }
  return { id: json.id, username: json.username };
}
