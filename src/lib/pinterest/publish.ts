/**
 * Pinterest pin publish (cross-post Publish, gated 2026-11-30).
 *
 * Images: single call POST /v5/pins with media_source image_url
 * (Pinterest downloads the image from our public cross-post URL).
 * Videos: there is NO video_url source type — the flow is
 * POST /v5/media/register → multipart upload to the returned S3
 * upload_url → poll GET /v5/media/{id} until status 'succeeded' →
 * POST /v5/pins with media_source { source_type: 'video_id',
 * media_id } (P0-5 fix 2026-12-01; the old code sent the invalid
 * 'video_url' source, which Pinterest rejects).
 * No scheduled-publish field exists; scheduling is the engine's job.
 *
 * GATED: on Trial access the pin is a sandbox entity visible only
 * to the creator; Standard access is needed before anything is
 * public. The API returns success either way — the gate is a
 * visibility limit, not an error this lib can detect.
 */

const PINTEREST_PINS_URL = 'https://api.pinterest.com/v5/pins';
const PINTEREST_MEDIA_URL = 'https://api.pinterest.com/v5/media';
/** Video upload poll: 15 attempts x 2 s = 30 s max (serverless-safe). */
const VIDEO_POLL_ATTEMPTS = 15;
const VIDEO_POLL_INTERVAL_MS = 2000;
const PUBLISH_TIMEOUT_MS = 15_000;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export interface PinterestPublishParams {
  accessToken: string;
  boardId: string;
  mediaUrl: string;
  mediaKind: 'image' | 'video';
  title: string;
  description: string;
  link?: string | null;
  altText?: string;
}

export interface PinterestPublishResult {
  pinId: string;
  postUrl: string;
}

/** Registers a video upload: returns the media id + S3 upload target. */
async function registerPinterestVideo(accessToken: string): Promise<{
  mediaId: string;
  uploadUrl: string;
  uploadParameters: Record<string, string>;
}> {
  const res = await fetchWithTimeout(
    `${PINTEREST_MEDIA_URL}/register`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ media_type: 'video' }),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest video register failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    media_id?: string;
    upload_url?: string;
    upload_parameters?: Record<string, string>;
  };
  if (!json.media_id || !json.upload_url || !json.upload_parameters) {
    throw new Error('Pinterest video register returned no upload target');
  }
  return { mediaId: json.media_id, uploadUrl: json.upload_url, uploadParameters: json.upload_parameters };
}

/** Uploads the video bytes to Pinterest's S3 upload URL (multipart POST). */
async function uploadPinterestVideoBytes(
  uploadUrl: string,
  uploadParameters: Record<string, string>,
  videoBytes: ArrayBuffer,
  contentType: string
): Promise<void> {
  const form = new FormData();
  for (const [key, value] of Object.entries(uploadParameters)) form.append(key, value);
  form.append('file', new Blob([videoBytes], { type: contentType }), 'video.mp4');
  const res = await fetchWithTimeout(uploadUrl, { method: 'POST', body: form }, 60_000);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest video upload failed: ${res.status} ${text}`);
  }
}

/** Polls GET /v5/media/{id} until the video is 'succeeded' (or fails). */
async function waitForPinterestVideoReady(accessToken: string, mediaId: string): Promise<void> {
  for (let attempt = 0; attempt < VIDEO_POLL_ATTEMPTS; attempt++) {
    const res = await fetchWithTimeout(
      `${PINTEREST_MEDIA_URL}/${mediaId}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
      PUBLISH_TIMEOUT_MS
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Pinterest video status failed: ${res.status} ${text}`);
    }
    const json = (await res.json()) as { status?: string };
    if (json.status === 'succeeded') return;
    if (json.status === 'failed') throw new Error('Pinterest video processing failed');
    if (attempt < VIDEO_POLL_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, VIDEO_POLL_INTERVAL_MS));
    }
  }
  throw new Error('Pinterest video is still processing — try again shortly');
}

/** Full video flow: register → S3 upload → poll → media id for the pin. */
export async function uploadPinterestVideo(params: {
  accessToken: string;
  mediaUrl: string;
}): Promise<string> {
  const { mediaId, uploadUrl, uploadParameters } = await registerPinterestVideo(params.accessToken);
  const mediaRes = await fetchWithTimeout(params.mediaUrl, { method: 'GET' }, 60_000);
  if (!mediaRes.ok) {
    throw new Error(`Pinterest video fetch failed: ${mediaRes.status}`);
  }
  const bytes = await mediaRes.arrayBuffer();
  await uploadPinterestVideoBytes(
    uploadUrl,
    uploadParameters,
    bytes,
    mediaRes.headers.get('content-type') ?? 'video/mp4'
  );
  await waitForPinterestVideoReady(params.accessToken, mediaId);
  return mediaId;
}

/** Creates a pin on the given board. */
export async function publishPinterestPin(
  params: PinterestPublishParams
): Promise<PinterestPublishResult> {
  // Videos go through the /v5/media register → S3 upload → poll flow;
  // 'video_url' is not a valid media_source and was rejected by Pinterest.
  const videoMediaId =
    params.mediaKind === 'video'
      ? await uploadPinterestVideo({ accessToken: params.accessToken, mediaUrl: params.mediaUrl })
      : null;
  const body: Record<string, unknown> = {
    board_id: params.boardId,
    media_source:
      videoMediaId !== null
        ? { source_type: 'video_id', media_id: videoMediaId }
        : { source_type: 'image_url', url: params.mediaUrl },
    title: params.title,
    description: params.description,
  };
  if (params.link) body.link = params.link;
  if (params.altText) body.alt_text = params.altText;
  const res = await fetchWithTimeout(
    PINTEREST_PINS_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinterest pin failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Pinterest pin creation returned no pin id');
  return { pinId: json.id, postUrl: `https://www.pinterest.com/pin/${json.id}/` };
}
