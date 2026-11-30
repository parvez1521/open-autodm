/**
 * YouTube video upload (cross-post Publish, P2 2026-11-30).
 *
 * Resumable upload (the Google-recommended route for video):
 *  1. POST /upload/youtube/v3/videos?uploadType=resumable&part=snippet,status
 *     → the Location header is the upload session URL.
 *  2. PUT the session URL with the video bytes (streamed from the
 *     public cross-post-videos URL) → the video id.
 *
 * Shorts: YouTube detects a Short from the video itself (vertical +
 * ≤60s) — no separate endpoint. #Shorts is appended to the
 * description by the caller (see buildYouTubeDescription).
 *
 * Quota: the 100 uploads/day limit is shared app-wide, so each user
 * is capped at YOUTUBE_DAILY_UPLOADS_PER_USER (2) per UTC day — the
 * cap is checked in the publish API route and re-checked here before
 * the upload starts, so a queued job cannot silently eat the bucket.
 *
 * Upload timeout: the PUT has a 5-minute wall-clock cap (a 50 MB
 * video on a slow uplink can take minutes; the 15s Meta cap would
 * kill it). The engine retries a timed-out job, which restarts the
 * resumable session from scratch.
 */

import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import { YOUTUBE_DAILY_UPLOADS_PER_USER } from '@/lib/publish/fields';
import type { SupabaseClient } from '@supabase/supabase-js';

const logger = createLogger('youtube-publish');

const YOUTUBE_UPLOAD_BASE = 'https://www.googleapis.com/upload/youtube/v3/videos';
const UPLOAD_INIT_TIMEOUT_MS = 15_000;
const UPLOAD_PUT_TIMEOUT_MS = 5 * 60_000;

export interface YouTubeUploadParams {
  accessToken: string;
  videoUrl: string;
  fileSizeBytes: number;
  mimeType: string;
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacy: 'public' | 'unlisted' | 'private';
}

export interface YouTubeUploadResult {
  videoId: string;
  videoUrl: string;
}

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/** One-shot resumable upload: session init, then a streaming PUT. */
export async function uploadYouTubeVideo(params: YouTubeUploadParams): Promise<YouTubeUploadResult> {
  const initBody = {
    snippet: {
      title: params.title,
      description: params.description,
      tags: params.tags,
      categoryId: params.categoryId,
    },
    status: { privacyStatus: params.privacy },
  };

  const initRes = await fetchWithTimeout(
    `${YOUTUBE_UPLOAD_BASE}?uploadType=resumable&part=snippet,status`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
        'X-Upload-Content-Type': params.mimeType,
        'X-Upload-Content-Length': String(params.fileSizeBytes),
      },
      body: JSON.stringify(initBody),
    },
    UPLOAD_INIT_TIMEOUT_MS
  );
  if (!initRes.ok) {
    const text = await initRes.text().catch(() => '');
    throw new Error(`YouTube upload init failed: ${initRes.status} ${text}`);
  }
  const sessionUrl = initRes.headers.get('Location');
  if (!sessionUrl) throw new Error('YouTube upload init returned no session URL');

  // Stream the bytes from the public cross-post URL straight into
  // the session PUT (no full download into worker memory).
  const videoRes = await fetch(params.videoUrl);
  if (!videoRes.ok || !videoRes.body) {
    throw new Error(`Could not fetch the video to upload: ${videoRes.status}`);
  }

  // Node's fetch requires duplex: 'half' for stream bodies; the
  // Workers runtime ignores the extra option.
  const putRes = await fetchWithTimeout(
    sessionUrl,
    {
      method: 'PUT',
      headers: { 'Content-Length': String(params.fileSizeBytes) },
      body: videoRes.body,
      duplex: 'half',
    } as RequestInit & { duplex: string },
    UPLOAD_PUT_TIMEOUT_MS
  );
  if (!putRes.ok) {
    const text = await putRes.text().catch(() => '');
    throw new Error(`YouTube upload failed: ${putRes.status} ${text}`);
  }
  const json = (await putRes.json()) as { id?: string };
  if (!json.id) throw new Error('YouTube upload returned no video id');
  debugLog('worker', 'info', 'youtube_upload', 'ok', `YouTube video uploaded - videoId=${json.id}`, { videoId: json.id });
  logger.info({ videoId: json.id }, 'YouTube video uploaded');
  return { videoId: json.id, videoUrl: `https://www.youtube.com/watch?v=${json.id}` };
}

/** Counts this user's YouTube uploads attempted today (UTC day) so
 * the per-user daily cap can be enforced before a job starts. */
export async function countYouTubeUploadsToday(
  db: SupabaseClient,
  userId: string
): Promise<number> {
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const { data: drafts, error: draftsError } = await db
    .from('cross_post_drafts')
    .select('id')
    .eq('user_id', userId)
    .gte('created_at', dayStart.toISOString());
  if (draftsError) throw new Error(`YouTube daily-cap check failed: ${draftsError.message}`);
  const draftIds = (drafts ?? []).map((d) => d.id);
  if (draftIds.length === 0) return 0;
  const { count, error } = await db
    .from('cross_post_targets')
    .select('id', { count: 'exact', head: true })
    .eq('platform', 'youtube')
    .in('draft_id', draftIds)
    .in('status', ['pending', 'processing', 'published']);
  if (error) throw new Error(`YouTube daily-cap check failed: ${error.message}`);
  return count ?? 0;
}

/** Throws a non-retryable error when the user already hit the daily cap. */
export async function assertYouTubeDailyCap(
  db: SupabaseClient,
  userId: string
): Promise<void> {
  const used = await countYouTubeUploadsToday(db, userId);
  if (used >= YOUTUBE_DAILY_UPLOADS_PER_USER) {
    throw new Error(
      `YouTube daily limit reached (${YOUTUBE_DAILY_UPLOADS_PER_USER} uploads/day per user). Try again tomorrow.`
    );
  }
}
