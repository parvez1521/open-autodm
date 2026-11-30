/**
 * Bluesky publisher (cross-post Publish, 2026-11-30).
 *
 * AT Protocol, no developer program or app registration. Auth is an
 * app password via com.atproto.server.createSession (never the account
 * password). Images go through com.atproto.repo.uploadBlob first, then
 * the post record is written with com.atproto.repo.createRecord.
 * Links in the text are declared as facets with UTF-8 byte offsets.
 *
 * Text + images only — video is NOT supported in v1 (it needs the
 * separate video.bsky.app processing service); the processor fails
 * video targets terminally.
 *
 * Pure fetch + params. No Supabase, no env access.
 */

const DEFAULT_SERVICE_URL = 'https://bsky.social';
const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TEXT_GRAPHEMES = 300;
const MAX_IMAGES = 4;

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
  throw new Error(`Bluesky ${step} failed: ${res.status} ${snippet}`);
}

export interface BlueskyPublishParams {
  handle: string;
  appPassword: string;
  text: string;
  imageUrls?: string[];
  serviceUrl?: string;
}

export interface BlueskyPublishResult {
  uri: string;
  postUrl: string;
}

export interface BlueskySession {
  did: string;
  handle: string;
  accessJwt: string;
  refreshJwt: string;
  expiresAt: string;
}

function serviceBase(serviceUrl?: string): string {
  return (serviceUrl ?? DEFAULT_SERVICE_URL).replace(/\/+$/, '');
}

/** Decode the `exp` (seconds) claim of a JWT; null when undecodable. */
function jwtExpiryIso(jwt: string): string | null {
  try {
    const payload = jwt.split('.')[1];
    if (!payload) return null;
    const json = JSON.parse(
      Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    ) as { exp?: number };
    if (typeof json.exp !== 'number') return null;
    return new Date(json.exp * 1000).toISOString();
  } catch {
    return null;
  }
}

/** Create a session with handle + app password. */
export async function createBlueskySession(
  handle: string,
  appPassword: string,
  serviceUrl?: string
): Promise<BlueskySession> {
  const res = await fetchWithTimeout(
    `${serviceBase(serviceUrl)}/xrpc/com.atproto.server.createSession`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: handle, password: appPassword }),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('session', res, await errorSnippet(res));
  const json = (await res.json()) as {
    did?: string;
    handle?: string;
    accessJwt?: string;
    refreshJwt?: string;
  };
  if (!json.did || !json.accessJwt || !json.refreshJwt) {
    throw new Error('Bluesky session failed: incomplete session response');
  }
  return {
    did: json.did,
    handle: json.handle ?? handle,
    accessJwt: json.accessJwt,
    refreshJwt: json.refreshJwt,
    expiresAt: jwtExpiryIso(json.accessJwt) ?? new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  };
}

interface BlueskyBlobRef {
  $type: 'blob';
  ref: { $link: string };
  mimeType: string;
  size: number;
}

function mimeFromUrl(url: string, fallback: string): string {
  const ext = url.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return fallback;
}

/** Fetch image bytes and upload them as a blob. Returns the blob ref. */
export async function uploadBlueskyImage(
  service: string,
  accessJwt: string,
  imageUrl: string
): Promise<BlueskyBlobRef> {
  const imageRes = await fetchWithTimeout(imageUrl, { method: 'GET' }, DEFAULT_TIMEOUT_MS);
  if (!imageRes.ok) fail('image fetch', imageRes, await errorSnippet(imageRes));
  const bytes = await imageRes.arrayBuffer();
  const mimeType = mimeFromUrl(imageUrl, imageRes.headers.get('content-type') ?? 'image/jpeg');

  const res = await fetchWithTimeout(
    `${service}/xrpc/com.atproto.repo.uploadBlob`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessJwt}`, 'Content-Type': mimeType },
      body: bytes,
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('image upload', res, await errorSnippet(res));
  const json = (await res.json()) as { blob?: BlueskyBlobRef };
  if (!json.blob?.ref?.$link) {
    throw new Error('Bluesky image upload failed: no blob ref returned');
  }
  return json.blob;
}

interface BlueskyFacet {
  index: { byteStart: number; byteEnd: number };
  features: { $type: 'app.bsky.richtext.facet#link'; uri: string }[];
}

/** Detect http(s) URLs in the text and build link facets (UTF-8 byte offsets). */
export function buildBlueskyFacets(text: string): BlueskyFacet[] {
  const encoder = new TextEncoder();
  const facets: BlueskyFacet[] = [];
  const urlPattern = /https?:\/\/[^\s]+/g;
  let match: RegExpExecArray | null;
  while ((match = urlPattern.exec(text)) !== null) {
    const url = match[0];
    facets.push({
      index: {
        byteStart: encoder.encode(text.slice(0, match.index)).length,
        byteEnd: encoder.encode(text.slice(0, match.index + url.length)).length,
      },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri: url }],
    });
  }
  return facets;
}

/** Publish a text post, optionally with up to 4 images. No video. */
export async function publishBlueskyPost(params: BlueskyPublishParams): Promise<BlueskyPublishResult> {
  const { handle, appPassword, text, imageUrls = [], serviceUrl } = params;
  if (!handle) throw new Error('Bluesky post failed: missing handle');
  if (!appPassword) throw new Error('Bluesky post failed: missing app password');
  if (!text) throw new Error('Bluesky post failed: missing text');
  if ([...text].length > MAX_TEXT_GRAPHEMES) {
    throw new Error(`Bluesky text exceeds ${MAX_TEXT_GRAPHEMES} graphemes`);
  }
  if (imageUrls.length > MAX_IMAGES) {
    throw new Error(`Bluesky supports at most ${MAX_IMAGES} images`);
  }

  const service = serviceBase(serviceUrl);
  const session = await createBlueskySession(handle, appPassword, serviceUrl);

  const blobs: BlueskyBlobRef[] = [];
  for (const imageUrl of imageUrls) {
    blobs.push(await uploadBlueskyImage(service, session.accessJwt, imageUrl));
  }

  const record: Record<string, unknown> = {
    $type: 'app.bsky.feed.post',
    text,
    createdAt: new Date().toISOString(),
  };
  const facets = buildBlueskyFacets(text);
  if (facets.length > 0) record.facets = facets;
  if (blobs.length > 0) {
    record.embed = {
      $type: 'app.bsky.embed.images',
      images: blobs.map((blob) => ({ alt: '', image: blob })),
    };
  }

  const res = await fetchWithTimeout(
    `${service}/xrpc/com.atproto.repo.createRecord`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.accessJwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ repo: session.did, collection: 'app.bsky.feed.post', record }),
    },
    DEFAULT_TIMEOUT_MS
  );
  if (!res.ok) fail('post', res, await errorSnippet(res));
  const json = (await res.json()) as { uri?: string };
  if (!json.uri) {
    throw new Error('Bluesky post failed: no post uri returned');
  }
  const rkey = json.uri.split('/').pop() ?? '';
  return { uri: json.uri, postUrl: `https://bsky.app/profile/${handle}/post/${rkey}` };
}

/** Verify handle + app password by creating a session. */
export async function verifyBlueskyCredentials(
  handle: string,
  appPassword: string,
  serviceUrl?: string
): Promise<BlueskySession> {
  if (!handle) throw new Error('Bluesky verify failed: missing handle');
  if (!appPassword) throw new Error('Bluesky verify failed: missing app password');
  return createBlueskySession(handle, appPassword, serviceUrl);
}
