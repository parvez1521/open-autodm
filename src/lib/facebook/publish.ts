/**
 * Facebook Page video publishing (cross-post Publish, P0 2026-11-30).
 *
 * Free: POST /{page-id}/videos with a public `file_url` — Meta fetches
 * the video itself, so the Worker never carries video bytes (the 50
 * subrequest limit is about call count, but streaming a 50 MB file
 * through a Worker is unreliable anyway; the video lives in the
 * public 'cross-post-videos' Supabase bucket). The upload call
 * returns a video id immediately; processing is async, so the caller
 * polls getFacebookVideoStatus until 'ready' (or 'error').
 *
 * Timeouts: the upload POST gets 30s (Meta validates the URL before
 * answering); the status GET gets 10s (same META_API_TIMEOUT_MS as
 * the IG path). Aborts surface as MetaApiTimeoutError — transient,
 * so the engine retries them.
 */

import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import { classifyMetaError, MetaApiTimeoutError } from '@/lib/instagram/errors';
import { FB_GRAPH_BASE } from '@/lib/facebook/api';

const logger = createLogger('facebook-publish');

const FB_VIDEO_UPLOAD_TIMEOUT_MS = 30_000;
const FB_VIDEO_STATUS_TIMEOUT_MS = 10_000;

interface MetaErrorResponse {
  error?: {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  context: string
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new MetaApiTimeoutError(timeoutMs, context);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export interface FacebookVideoUploadInput {
  /** Public URL of the video (Supabase Storage public URL). */
  fileUrl: string;
  /** Video title. */
  title: string;
  /** Description text (hashtags already appended by the caller). */
  description: string;
}

/**
 * Starts a Facebook Page video upload from a public URL. Returns the
 * Meta video id. The video is NOT watchable yet — it is still
 * processing; poll getFacebookVideoStatus.
 */
export async function uploadFacebookVideo(
  pageId: string,
  accessToken: string,
  input: FacebookVideoUploadInput
): Promise<{ videoId: string }> {
  debugLog('facebook', 'info', 'fb_video_upload_attempt', 'processing',
    `Starting Facebook video upload for Page ${pageId}`, { pageId, titleLength: input.title.length });

  const res = await fetchWithTimeout(
    `${FB_GRAPH_BASE}/${pageId}/videos?access_token=${accessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file_url: input.fileUrl,
        title: input.title.slice(0, 255),
        description: input.description.slice(0, 63206),
      }),
    },
    FB_VIDEO_UPLOAD_TIMEOUT_MS,
    'uploadFacebookVideo'
  );

  const data = (await res.json().catch(() => ({}))) as { id?: string } & MetaErrorResponse;
  if (!res.ok || !data.id) {
    const code = data.error?.code;
    const message = data.error?.message ?? `Facebook video upload failed (HTTP ${res.status})`;
    logger.error({ pageId, status: res.status, metaCode: code }, 'Facebook video upload failed');
    debugLog('facebook', 'error', 'fb_video_upload_failed', 'error',
      `Facebook video upload failed - ${code ?? res.status}: ${message}`,
      { pageId, httpStatus: res.status, metaErrorCode: code });
    throw classifyMetaError(message, code, data.error?.error_subcode);
  }

  debugLog('facebook', 'info', 'fb_video_upload_started', 'ok',
    `Facebook video upload accepted - videoId=${data.id}`, { pageId, videoId: data.id });
  return { videoId: data.id };
}

export type FacebookVideoStatus = 'ready' | 'processing' | 'error' | 'unknown';

/**
 * Checks a Facebook video's processing status. 'ready' means the video
 * is watchable and the returned permalink is the public post URL.
 */
export async function getFacebookVideoStatus(
  videoId: string,
  accessToken: string
): Promise<{ status: FacebookVideoStatus; permalinkUrl: string | null }> {
  const res = await fetchWithTimeout(
    `${FB_GRAPH_BASE}/${videoId}?fields=status,permalink_url&access_token=${accessToken}`,
    { method: 'GET' },
    FB_VIDEO_STATUS_TIMEOUT_MS,
    'getFacebookVideoStatus'
  );

  const data = (await res.json().catch(() => ({}))) as {
    status?: { video_status?: string };
    permalink_url?: string;
  } & MetaErrorResponse;
  if (!res.ok) {
    const code = data.error?.code;
    throw classifyMetaError(
      data.error?.message ?? `Facebook video status check failed (HTTP ${res.status})`,
      code,
      data.error?.error_subcode
    );
  }

  const raw = data.status?.video_status ?? '';
  const status: FacebookVideoStatus =
    raw === 'ready' ? 'ready' : raw === 'processing' ? 'processing' : raw === 'error' ? 'error' : 'unknown';
  return { status, permalinkUrl: typeof data.permalink_url === 'string' ? data.permalink_url : null };
}

/** Public post URL fallback when Meta returns no permalink_url. */
export function facebookVideoUrl(videoId: string): string {
  return `https://www.facebook.com/${videoId}`;
}
