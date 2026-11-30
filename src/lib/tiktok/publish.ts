/**
 * TikTok video publish (cross-post Publish, gated 2026-11-30).
 *
 * Direct Post flow (PULL_FROM_URL — TikTok downloads the video from
 * our public cross-post URL, so no bytes move through the worker):
 *  0. POST /v2/post/publish/creator_info/query/ → the creator's
 *     allowed privacy_level_options. The privacy level sent to
 *     video/init MUST be one of those options — there is no safe
 *     default (P0-6 fix 2026-12-01; the old code defaulted to
 *     PUBLIC_TO_EVERYONE without ever asking).
 *  1. POST /v2/post/publish/video/init/ → publish_id.
 *  2. Processor polls getTikTokPublishStatus until PUBLISH_COMPLETE
 *     or FAILED. This lib does NOT loop — the engine owns retries
 *     and the poll cadence, same as the Instagram container flow.
 *
 * PULL_FROM_URL prerequisite: the domain serving the video URL must
 * be verified in the TikTok developer app, or video/init is rejected.
 * The connect route surfaces this at connect time.
 *
 * GATED: unaudited apps are forced to SELF_ONLY by TikTok itself
 * (private-only Direct Posts, ≤5 creators/day). That is a TikTok-side
 * rule, not an error — this lib passes the requested privacy level
 * through and reports whatever TikTok returns.
 */

const TIKTOK_API_BASE = 'https://open.tiktokapis.com/v2/post/publish';
const PUBLISH_TIMEOUT_MS = 15_000;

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

/** Step 1: init a Direct Post from a public video URL. */
export async function initTikTokVideoPublish(params: TikTokPublishParams): Promise<TikTokInitResult> {
  // Mandatory creator_info/query first — the privacy level must be one
  // of the returned options. No PUBLIC_TO_EVERYONE default: when the
  // caller passes none, use the first option TikTok itself returned.
  const creatorInfo = await getTikTokCreatorInfo(params.accessToken);
  const privacyLevel =
    params.privacyLevel && creatorInfo.privacyLevelOptions.includes(params.privacyLevel)
      ? params.privacyLevel
      : creatorInfo.privacyLevelOptions[0]!;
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
        source_info: { source: 'PULL_FROM_URL', video_url: params.videoUrl },
      }),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TikTok video publish init failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { data?: { publish_id?: string }; error?: { message?: string } };
  const publishId = json.data?.publish_id;
  if (!publishId) {
    throw new Error(
      `TikTok video publish init returned no publish_id${json.error?.message ? `: ${json.error.message}` : ''}`
    );
  }
  return { publishId };
}

export type TikTokPublishStatus = 'PROCESSING' | 'PUBLISH_COMPLETE' | 'FAILED';

/** Step 2: fetch the status of a Direct Post init. */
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
