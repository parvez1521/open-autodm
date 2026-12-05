/**
 * TikTok video publish (cross-post Publish, gated 2026-11-30).
 *
 * Direct Post flow (FILE_UPLOAD — the worker downloads the video from
 * our public cross-post URL and PUTs the bytes to TikTok, so no domain
 * ownership verification is needed):
 *  0. POST /v2/post/publish/creator_info/query/ → the creator's
 *     allowed privacy_level_options. The privacy level sent to
 *     video/init MUST be one of those options — there is no safe
 *     default (P0-6 fix 2026-12-01; the old code defaulted to
 *     PUBLIC_TO_EVERYONE without ever asking).
 *  1. Download the video bytes from the public cross-post URL.
 *  2. POST /v2/post/publish/video/init/ with source FILE_UPLOAD →
 *     publish_id + upload_url.
 *  3. PUT the bytes to upload_url in sequential chunks.
 *  4. Processor polls getTikTokPublishStatus until PUBLISH_COMPLETE
 *     or FAILED. This lib does NOT loop — the engine owns retries
 *     and the poll cadence, same as the Instagram container flow.
 *
 * FILE_UPLOAD replaced PULL_FROM_URL 2026-12-05: TikTok rejected the
 * pull URL with 403 url_ownership_unverified — the video lives on a
 * Supabase storage URL whose domain we cannot verify. Chunked upload
 * needs no URL ownership at all (Media Transfer Guide).
 *
 * GATED: unaudited apps are forced to SELF_ONLY by TikTok itself
 * (private-only Direct Posts, ≤5 creators/day). That is a TikTok-side
 * rule, not an error — this lib passes the requested privacy level
 * through and reports whatever TikTok returns.
 */

import { mimeTypeForVideoPath } from '@/lib/publish/fields';

const TIKTOK_API_BASE = 'https://open.tiktokapis.com/v2/post/publish';
const PUBLISH_TIMEOUT_MS = 15_000;
/** Downloads and chunk PUTs are large-body I/O, not the 15 s JSON calls. */
const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * TikTok chunk rules (Media Transfer Guide): each chunk at least 5 MB
 * but no more than 64 MB, except the final chunk (up to 128 MB);
 * videos under 5 MB upload as a whole in one PUT.
 */
export const TIKTOK_MIN_CHUNK_BYTES = 5_000_000;
export const TIKTOK_CHUNK_BYTES = 10_000_000;
/** Hard cap, matching MAX_VIDEO_BYTES in src/lib/publish/fields.ts. */
export const TIKTOK_MAX_VIDEO_BYTES = 52_428_800;

export interface TikTokUploadPlan {
  chunkSize: number;
  totalChunkCount: number;
}

/**
 * Chunk plan for a video of `videoSize` bytes. totalChunkCount is
 * video_size divided by chunk_size, rounded down (guide rule); the
 * final chunk carries the remainder, so it is chunk_size bytes or
 * more, up to 128 MB.
 */
export function computeTikTokUploadChunks(videoSize: number): TikTokUploadPlan {
  if (!Number.isFinite(videoSize) || videoSize <= 0) {
    throw new Error('TikTok video size must be a positive number');
  }
  if (videoSize <= TIKTOK_MIN_CHUNK_BYTES) {
    return { chunkSize: videoSize, totalChunkCount: 1 };
  }
  const chunkSize =
    videoSize <= TIKTOK_CHUNK_BYTES ? TIKTOK_MIN_CHUNK_BYTES : TIKTOK_CHUNK_BYTES;
  return { chunkSize, totalChunkCount: Math.floor(videoSize / chunkSize) };
}

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export interface TikTokPublishParams {
  accessToken: string;
  videoUrl: string;
  title: string;
  privacyLevel?: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY';
  disableDuet?: boolean;
  disableStitch?: boolean;
  disableComment?: boolean;
}

export interface TikTokInitResult {
  publishId: string;
}

export type TikTokPrivacyLevel =
  | 'PUBLIC_TO_EVERYONE'
  | 'MUTUAL_FOLLOW_FRIENDS'
  | 'FOLLOWER_OF_CREATOR'
  | 'SELF_ONLY';

export interface TikTokCreatorInfo {
  privacyLevelOptions: TikTokPrivacyLevel[];
  maxVideoDurationSec: number | null;
}

/** Step 0: fetch the creator's allowed privacy options (mandatory). */
export async function getTikTokCreatorInfo(accessToken: string): Promise<TikTokCreatorInfo> {
  const res = await fetchWithTimeout(
    `${TIKTOK_API_BASE}/creator_info/query/`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok creator info query failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    data?: { privacy_level_options?: string[]; max_video_duration_sec?: number };
    error?: { message?: string };
  };
  const options = (json.data?.privacy_level_options ?? []).filter(
    (o): o is TikTokPrivacyLevel =>
      o === 'PUBLIC_TO_EVERYONE' ||
      o === 'MUTUAL_FOLLOW_FRIENDS' ||
      o === 'FOLLOWER_OF_CREATOR' ||
      o === 'SELF_ONLY'
  );
  if (options.length === 0) {
    throw new Error(
      `TikTok creator info returned no privacy options${json.error?.message ? `: ${json.error.message}` : ''}`
    );
  }
  return { privacyLevelOptions: options, maxVideoDurationSec: json.data?.max_video_duration_sec ?? null };
}

/** Download the cross-post video bytes from its public URL. */
async function downloadVideoBytes(videoUrl: string): Promise<Uint8Array> {
  const res = await fetchWithTimeout(videoUrl, {}, UPLOAD_TIMEOUT_MS);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok video download failed: ${res.status} ${text}`);
  }
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error('TikTok video download failed: empty video file');
  }
  if (buffer.byteLength > TIKTOK_MAX_VIDEO_BYTES) {
    throw new Error(
      `TikTok video download failed: video is over the 50 MB limit (${buffer.byteLength} bytes)`
    );
  }
  return new Uint8Array(buffer);
}

/**
 * PUT the video bytes to TikTok's upload_url in sequential chunks
 * (Media Transfer Guide). 201 = all parts uploaded, 206 = chunk ok.
 * A 403 means the upload_url expired — the publish must be retried
 * from init. Chunks are subarray views, not copies, so a 50 MB video
 * holds one buffer in memory.
 */
export async function uploadTikTokVideoBytes(
  uploadUrl: string,
  videoBytes: Uint8Array,
  mimeType = 'video/mp4'
): Promise<void> {
  const { chunkSize, totalChunkCount } = computeTikTokUploadChunks(videoBytes.byteLength);
  const total = videoBytes.byteLength;
  for (let i = 0; i < totalChunkCount; i++) {
    const first = i * chunkSize;
    const last = i === totalChunkCount - 1 ? total - 1 : (i + 1) * chunkSize - 1;
    const chunk = videoBytes.subarray(first, last + 1);
    const res = await fetchWithTimeout(
      uploadUrl,
      {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(chunk.byteLength),
          'Content-Range': `bytes ${first}-${last}/${total}`,
        },
        // Uint8Array is a valid fetch body in the Workers runtime;
        // the cast keeps TS (ArrayBufferView generics) out of the way.
        body: chunk as unknown as BodyInit,
      },
      UPLOAD_TIMEOUT_MS
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      if (res.status === 403) {
        throw new Error('TikTok video upload failed: 403 upload URL expired — retry the publish');
      }
      throw new Error(`TikTok video upload failed: ${res.status} ${text}`);
    }
  }
}

/**
 * Steps 1–3: download the video, init a Direct Post with
 * source FILE_UPLOAD, and PUT the bytes to the returned upload_url.
 * Returns the publish_id only after the whole upload succeeded, so
 * the processor stores _publishId (and polls status) only for fully
 * uploaded publishes — a failure anywhere here retries cleanly from
 * init with a fresh publish_id.
 */
export async function initTikTokVideoPublish(params: TikTokPublishParams): Promise<TikTokInitResult> {
  // Mandatory creator_info/query first — the privacy level must be one
  // of the returned options. No PUBLIC_TO_EVERYONE default: when the
  // caller passes none, use the first option TikTok itself returned.
  const creatorInfo = await getTikTokCreatorInfo(params.accessToken);
  const privacyLevel =
    params.privacyLevel && creatorInfo.privacyLevelOptions.includes(params.privacyLevel)
      ? params.privacyLevel
      : creatorInfo.privacyLevelOptions[0]!;
  const videoBytes = await downloadVideoBytes(params.videoUrl);
  const { chunkSize, totalChunkCount } = computeTikTokUploadChunks(videoBytes.byteLength);
  const res = await fetchWithTimeout(
    `${TIKTOK_API_BASE}/video/init/`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        post_info: {
          title: params.title,
          privacy_level: privacyLevel,
          disable_duet: params.disableDuet ?? false,
          disable_stitch: params.disableStitch ?? false,
          disable_comment: params.disableComment ?? false,
        },
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: videoBytes.byteLength,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      }),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok video publish init failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    data?: { publish_id?: string; upload_url?: string };
    error?: { message?: string };
  };
  const publishId = json.data?.publish_id;
  if (!publishId) {
    throw new Error(
      `TikTok video publish init returned no publish_id${json.error?.message ? `: ${json.error.message}` : ''}`
    );
  }
  const uploadUrl = json.data?.upload_url;
  if (!uploadUrl) {
    throw new Error('TikTok video publish init returned no upload_url');
  }
  await uploadTikTokVideoBytes(
    uploadUrl,
    videoBytes,
    mimeTypeForVideoPath(params.videoUrl.split(/[?#]/)[0] ?? params.videoUrl)
  );
  return { publishId };
}

export type TikTokPublishStatus = 'PROCESSING' | 'PUBLISH_COMPLETE' | 'FAILED';

/** Step 4: fetch the status of a Direct Post init. */
export async function getTikTokPublishStatus(
  publishId: string,
  accessToken: string
): Promise<{ status: TikTokPublishStatus; failReason?: string }> {
  const res = await fetchWithTimeout(
    `${TIKTOK_API_BASE}/status/fetch/`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ publish_id: publishId }),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok publish status fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    data?: { status?: TikTokPublishStatus; fail_reason?: string };
  };
  const status = json.data?.status;
  if (!status) throw new Error('TikTok publish status fetch returned no status');
  return { status, failReason: json.data?.fail_reason };
}
