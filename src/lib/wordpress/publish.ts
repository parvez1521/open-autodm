/**
 * WordPress publisher (cross-post Publish, 2026-11-30).
 *
 * WordPress REST API (built into core), authenticated with an
 * application password as Basic auth over HTTPS. Media is uploaded
 * first via POST /wp-json/wp/v2/media (raw bytes + Content-Disposition
 * filename) and set as the post's featured_media. Post content is
 * plain text: escaped and wrapped in <p> paragraphs.
 *
 * Self-hosted sites only in v1 — free WordPress.com sites need the
 * separate OAuth2 path via public-api.wordpress.com.
 *
 * Pure fetch + params. No Supabase, no env access.
 */

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TITLE_CHARS = 200;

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
  throw new Error(`WordPress ${step} failed: ${res.status} ${snippet}`);
}

export interface WordPressPublishParams {
  siteUrl: string;
  username: string;
  appPassword: string;
  title: string;
  content: string;
  status?: 'publish' | 'draft';
  mediaUrl?: string | null;
  mediaAltText?: string;
  categories?: number[];
  tags?: string[];
}

export interface WordPressPublishResult {
  postId: number;
  postUrl: string;
}

/** Strip the trailing slash and require https (except localhost). */
export function normalizeWordPressSite(siteUrl: string): string {
  const normalized = siteUrl.replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('WordPress site URL is invalid');
  }
  const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !isLocalhost) {
    throw new Error('WordPress site URL must use https');
  }
  return normalized;
}

/** Basic auth header for an application password (spaces stripped). */
export function wordPressAuthHeader(username: string, appPassword: string): string {
  return `Basic ${Buffer.from(`${username}:${appPassword.replace(/\s/g, '')}`).toString('base64')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Plain text → HTML: escape, split on blank lines, wrap each paragraph in <p>. */
export function plainTextToWordPressHtml(content: string): string {
  return content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br />')}</p>`)
    .join('\n');
}

function mimeFromUrl(url: string, fallback: string): string {
  const ext = url.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return fallback;
}

function basenameFromUrl(url: string): string {
  const name = url.split('?')[0]?.split('/').pop();
  return name && name.length > 0 ? name : 'media.jpg';
}

/** Fetch media bytes and upload them to the site. Returns the media id. */
export async function uploadWordPressMedia(
  site: string,
  authHeader: string,
  mediaUrl: string,
  altText?: string
): Promise<number> {
  const mediaRes = await fetchWithTimeout(mediaUrl, { method: 'GET' }, DEFAULT_TIMEOUT_MS);
  if (!mediaRes.ok) fail('media fetch', mediaRes, await errorSnippet(mediaRes));
  const bytes = await mediaRes.arrayBuffer();
  const mimeType = mimeFromUrl(mediaUrl, mediaRes.headers.get('content-type') ?? 'image/jpeg');

  const res = await fetchWithTimeout(
    `${site}/wp-json/wp/v2/media`,
    {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename=${basenameFromUrl(mediaUrl)}`,
      },
      body: bytes,
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('media upload', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: number };
  if (typeof json.id !== 'number') {
    throw new Error('WordPress media upload failed: no media id returned');
  }
  if (altText) {
    // Best-effort alt text update; a failure here must not fail the post.
    await fetchWithTimeout(
      `${site}/wp-json/wp/v2/media/${json.id}`,
      {
        method: 'POST',
        headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify({ alt_text: altText }),
      },
      DEFAULT_TIMEOUT_MS
    ).catch(() => undefined);
  }
  return json.id;
}

/** Create a post, optionally with a featured image. */
export async function publishWordPressPost(params: WordPressPublishParams): Promise<WordPressPublishResult> {
  const { username, appPassword, title, content, status, mediaUrl, mediaAltText, categories, tags } = params;
  const site = normalizeWordPressSite(params.siteUrl);
  if (!username) throw new Error('WordPress post failed: missing username');
  if (!appPassword) throw new Error('WordPress post failed: missing application password');
  if (!title || !title.trim()) throw new Error('WordPress post failed: missing title');
  if ([...title].length > MAX_TITLE_CHARS) {
    throw new Error(`WordPress title exceeds ${MAX_TITLE_CHARS} characters`);
  }
  if (!content || !content.trim()) throw new Error('WordPress post failed: missing content');

  const authHeader = wordPressAuthHeader(username, appPassword);

  let featuredMedia: number | undefined;
  if (mediaUrl) {
    featuredMedia = await uploadWordPressMedia(site, authHeader, mediaUrl, mediaAltText);
  }

  const body: Record<string, unknown> = {
    title: title.trim(),
    content: plainTextToWordPressHtml(content),
    status: status ?? 'publish',
  };
  if (typeof featuredMedia === 'number') body.featured_media = featuredMedia;
  if (categories && categories.length > 0) body.categories = categories;
  if (tags && tags.length > 0) body.tags = tags;

  const res = await fetchWithTimeout(
    `${site}/wp-json/wp/v2/posts`,
    {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('post', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: number; link?: string };
  if (typeof json.id !== 'number' || !json.link) {
    throw new Error('WordPress post failed: no post id or link returned');
  }
  return { postId: json.id, postUrl: json.link };
}

/** Verify site + username + application password via GET /wp-json/wp/v2/users/me. */
export async function verifyWordPressCredentials(
  siteUrl: string,
  username: string,
  appPassword: string
): Promise<{ id: number; name: string }> {
  const site = normalizeWordPressSite(siteUrl);
  if (!username) throw new Error('WordPress verify failed: missing username');
  if (!appPassword) throw new Error('WordPress verify failed: missing application password');
  const res = await fetchWithTimeout(
    `${site}/wp-json/wp/v2/users/me`,
    { method: 'GET', headers: { Authorization: wordPressAuthHeader(username, appPassword) } },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('verify', res, await errorSnippet(res));
  const json = (await res.json()) as { id?: number; name?: string };
  if (typeof json.id !== 'number' || !json.name) {
    throw new Error('WordPress verify failed: no user id or name returned');
  }
  return { id: json.id, name: json.name };
}
