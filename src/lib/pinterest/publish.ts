/**
 * Pinterest pin publish (cross-post Publish, gated 2026-11-30).
 *
 * Single call: POST /v5/pins with the board id and a media source
 * URL (image_url or video_url — Pinterest downloads the media from
 * our public cross-post URL). No scheduled-publish field exists;
 * scheduling is the engine's job.
 *
 * GATED: on Trial access the pin is a sandbox entity visible only
 * to the creator; Standard access is needed before anything is
 * public. The API returns success either way — the gate is a
 * visibility limit, not an error this lib can detect.
 */

const PINTEREST_PINS_URL = 'https://api.pinterest.com/v5/pins';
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

/** Creates a pin on the given board. */
export async function publishPinterestPin(
  params: PinterestPublishParams
): Promise<PinterestPublishResult> {
  const body: Record<string, unknown> = {
    board_id: params.boardId,
    media_source: {
      source_type: params.mediaKind === 'video' ? 'video_url' : 'image_url',
      url: params.mediaUrl,
    },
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
