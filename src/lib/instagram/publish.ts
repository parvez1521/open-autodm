/**
 * Instagram Reels publishing (cross-post Publish, P1 2026-11-30).
 *
 * Free: the Instagram Graph API container flow — create a media
 * container from the public video URL, poll its status, then publish
 * it. Meta fetches the video itself from the public
 * 'cross-post-videos' Supabase bucket, so the Worker never carries
 * video bytes.
 *
 * GATE (honest): publishing needs the
 * `instagram_business_content_publish` permission, which is NOT
 * approved yet (only basic/messages/comments were approved 29 Nov
 * 2026). Until Meta approves it, the container-create call fails
 * with a permission error (code 10 or 200) — isInstagramPublishPermissionError
 * detects that and the processor fails the target with the plain
 * App Review message instead of a cryptic Meta error. The code is
 * complete and works the moment the permission is granted (and the
 * account is reconnected so the token carries the new scope).
 *
 * What the API does NOT do (plan §4b — never fake these):
 * song selection, collaborator tag, location tag. They are UI hints
 * only ("add in the Instagram app after posting").
 *
 * Timeouts: container create 15s (Meta validates the video URL),
 * status + publish 10s each (same META_API_TIMEOUT_MS as the IG
 * messaging path). Aborts surface as MetaApiTimeoutError — transient,
 * so the engine retries them.
 */

import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import { classifyMetaError, MetaApiTimeoutError, NonRetryableMetaError } from '@/lib/instagram/errors';

const logger = createLogger('instagram-publish');

// Deliberately NOT imported from lib/instagram/api: the e2e suites
// mock that module with a partial factory (DM functions only), and
// this module is pulled in by the cross-post processor. The version
// must stay in sync with META_API_VERSION in lib/instagram/api.ts.
const IG_GRAPH_BASE = 'https://graph.instagram.com/v23.0';
const IG_CONTAINER_CREATE_TIMEOUT_MS = 15_000;
const IG_CONTAINER_STATUS_TIMEOUT_MS = 10_000;
const IG_PUBLISH_TIMEOUT_MS = 15_000;

/** The permission App Review must grant before Reels can publish. */
export const IG_CONTENT_PUBLISH_PERMISSION = 'instagram_business_content_publish';

/**
 * Plain-English gate message shown when the permission is missing.
 * The processor fails the target with this (terminal, no retry loop)
 * so the user sees the real reason, not a Meta error code.
 */
export const INSTAGRAM_PUBLISH_GATE_MESSAGE =
  'Instagram publishing needs the instagram_business_content_publish permission. It is waiting on Meta App Review — once approved, reconnect this Instagram account in Settings and retry.';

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

/**
 * True when a Meta error means "this app/account lacks the
 * content_publish permission" — the App Review gate, not a bad
 * video or a bad token. Meta reports it as code 10 ("Application
 * does not have permission for this action") or code 200
 * ("Requires instagram_business_content_publish permission").
 */
export function isInstagramPublishPermissionError(err: unknown): boolean {
  if (!(err instanceof NonRetryableMetaError)) return false;
  if (err.code !== 10 && err.code !== 200) return false;
  return /content_publish|permission|not.*approved|requires.*publish/i.test(err.message);
}

/** Throws the gate message as a terminal NonRetryable error. */
export function throwInstagramPublishGateError(): never {
  throw new NonRetryableMetaError(INSTAGRAM_PUBLISH_GATE_MESSAGE, 200, undefined);
}

export interface InstagramReelContainerInput {
  /** Public URL of the video (Supabase Storage public URL). */
  videoUrl: string;
  /** Caption text (hashtags already appended by the caller). */
  caption: string;
}

/**
 * Creates a Reels media container. Returns the container id. The Reel
 * is NOT live yet — poll getInstagramContainerStatus until FINISHED,
 * then publish it.
 */
export async function createInstagramReelContainer(
  igUserId: string,
  accessToken: string,
  input: InstagramReelContainerInput
): Promise<{ containerId: string }> {
  debugLog('instagram', 'info', 'ig_reel_container_attempt', 'processing',
    `Creating Instagram Reel container for account ${igUserId}`, { igUserId, captionLength: input.caption.length });

  const body = new URLSearchParams({
    media_type: 'REELS',
    video_url: input.videoUrl,
    caption: input.caption.slice(0, 2200),
    access_token: accessToken,
  });
  const res = await fetchWithTimeout(
    `${IG_GRAPH_BASE}/${igUserId}/media`,
    { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body },
    IG_CONTAINER_CREATE_TIMEOUT_MS,
    'createInstagramReelContainer'
  );

  const data = (await res.json().catch(() => ({}))) as { id?: string } & MetaErrorResponse;
  if (!res.ok || !data.id) {
    const code = data.error?.code;
    const message = data.error?.message ?? `Instagram container create failed (HTTP ${res.status})`;
    logger.error({ igUserId, status: res.status, metaCode: code }, 'Instagram Reel container create failed');
    debugLog('instagram', 'error', 'ig_reel_container_failed', 'error',
      `Instagram Reel container failed - ${code ?? res.status}: ${message}`,
      { igUserId, httpStatus: res.status, metaErrorCode: code });
    const classified = classifyMetaError(message, code, data.error?.error_subcode);
    if (isInstagramPublishPermissionError(classified)) throwInstagramPublishGateError();
    throw classified;
  }

  debugLog('instagram', 'info', 'ig_reel_container_created', 'ok',
    `Instagram Reel container created - containerId=${data.id}`, { igUserId, containerId: data.id });
  return { containerId: data.id };
}

export type InstagramContainerStatus = 'FINISHED' | 'IN_PROGRESS' | 'ERROR' | 'EXPIRED' | 'PUBLISHED' | 'unknown';

/**
 * Checks a container's processing status. FINISHED means the Reel is
 * ready to publish; IN_PROGRESS means keep polling; ERROR/EXPIRED are
 * terminal; PUBLISHED means it was already published (e.g. a publish
 * call succeeded but its response was lost — the video is live).
 */
export async function getInstagramContainerStatus(
  containerId: string,
  accessToken: string
): Promise<{ status: InstagramContainerStatus }> {
  const res = await fetchWithTimeout(
    `${IG_GRAPH_BASE}/${containerId}?fields=status_code&access_token=${accessToken}`,
    { method: 'GET' },
    IG_CONTAINER_STATUS_TIMEOUT_MS,
    'getInstagramContainerStatus'
  );

  const data = (await res.json().catch(() => ({}))) as {
    status_code?: string;
  } & MetaErrorResponse;
  if (!res.ok) {
    const code = data.error?.code;
    throw classifyMetaError(
      data.error?.message ?? `Instagram container status check failed (HTTP ${res.status})`,
      code,
      data.error?.error_subcode
    );
  }

  const raw = data.status_code ?? '';
  const status: InstagramContainerStatus =
    raw === 'FINISHED' ? 'FINISHED'
    : raw === 'IN_PROGRESS' ? 'IN_PROGRESS'
    : raw === 'ERROR' ? 'ERROR'
    : raw === 'EXPIRED' ? 'EXPIRED'
    : raw === 'PUBLISHED' ? 'PUBLISHED'
    : 'unknown';
  return { status };
}

/**
 * Publishes a FINISHED container as a Reel. Returns the published
 * media id. The permalink is fetched separately (getInstagramMediaPermalink).
 */
export async function publishInstagramContainer(
  igUserId: string,
  accessToken: string,
  containerId: string
): Promise<{ mediaId: string }> {
  const body = new URLSearchParams({
    creation_id: containerId,
    access_token: accessToken,
  });
  const res = await fetchWithTimeout(
    `${IG_GRAPH_BASE}/${igUserId}/media_publish`,
    { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body },
    IG_PUBLISH_TIMEOUT_MS,
    'publishInstagramContainer'
  );

  const data = (await res.json().catch(() => ({}))) as { id?: string } & MetaErrorResponse;
  if (!res.ok || !data.id) {
    const code = data.error?.code;
    const message = data.error?.message ?? `Instagram Reel publish failed (HTTP ${res.status})`;
    logger.error({ igUserId, containerId, status: res.status, metaCode: code }, 'Instagram Reel publish failed');
    debugLog('instagram', 'error', 'ig_reel_publish_failed', 'error',
      `Instagram Reel publish failed - ${code ?? res.status}: ${message}`,
      { igUserId, containerId, httpStatus: res.status, metaErrorCode: code });
    const classified = classifyMetaError(message, code, data.error?.error_subcode);
    if (isInstagramPublishPermissionError(classified)) throwInstagramPublishGateError();
    throw classified;
  }

  debugLog('instagram', 'info', 'ig_reel_published', 'ok',
    `Instagram Reel published - mediaId=${data.id}`, { igUserId, containerId, mediaId: data.id });
  return { mediaId: data.id };
}

/** Fetches the public permalink of a published Reel (for the "View post" link). */
export async function getInstagramMediaPermalink(
  mediaId: string,
  accessToken: string
): Promise<{ permalinkUrl: string | null }> {
  const res = await fetchWithTimeout(
    `${IG_GRAPH_BASE}/${mediaId}?fields=permalink&access_token=${accessToken}`,
    { method: 'GET' },
    IG_CONTAINER_STATUS_TIMEOUT_MS,
    'getInstagramMediaPermalink'
  );

  const data = (await res.json().catch(() => ({}))) as {
    permalink?: string;
  } & MetaErrorResponse;
  if (!res.ok) {
    const code = data.error?.code;
    throw classifyMetaError(
      data.error?.message ?? `Instagram media permalink fetch failed (HTTP ${res.status})`,
      code,
      data.error?.error_subcode
    );
  }
  return { permalinkUrl: typeof data.permalink === 'string' ? data.permalink : null };
}
