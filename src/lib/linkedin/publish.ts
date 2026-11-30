/**
 * LinkedIn video post (cross-post Publish, P3 2026-11-30).
 *
 * Three steps, all free on the versioned API (LinkedIn-Version
 * 202401):
 *  1. Register the upload: POST /rest/assets?action=registerUpload
 *     → the asset URN + a one-shot upload URL.
 *  2. PUT the video bytes to the upload URL (streamed from the
 *     public cross-post URL — no full download into worker memory).
 *  3. Create the post: POST /rest/posts with the asset URN, the
 *     commentary (text + hashtags) and the visibility.
 *
 * Personal profile ONLY — the author is always urn:li:person:{sub}.
 * A Company Page author would need the Community Management API,
 * which this app does not request and does not build.
 *
 * Upload timeout: the PUT has a 5-minute wall-clock cap (a 50 MB
 * video on a slow uplink can take minutes). The engine retries a
 * timed-out job, which restarts from step 1 with a fresh asset.
 */

import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';

const logger = createLogger('linkedin-publish');

const LINKEDIN_API_BASE = 'https://api.linkedin.com';
const LINKEDIN_VERSION = '202401';
const UPLOAD_INIT_TIMEOUT_MS = 15_000;
const UPLOAD_PUT_TIMEOUT_MS = 5 * 60_000;

function apiHeaders(accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    'LinkedIn-Version': LINKEDIN_VERSION,
    'X-Restli-Protocol-Version': '2.0.0',
    'Content-Type': 'application/json',
  };
}

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export interface LinkedInUploadRegistration {
  assetUrn: string;
  uploadUrl: string;
}

/** Step 1: register the video upload for this member. */
export async function registerLinkedInVideoUpload(
  accessToken: string,
  personUrn: string
): Promise<LinkedInUploadRegistration> {
  const res = await fetchWithTimeout(
    `${LINKEDIN_API_BASE}/rest/assets?action=registerUpload`,
    {
      method: 'POST',
      headers: apiHeaders(accessToken),
      body: JSON.stringify({
        registerUploadRequest: {
          recipes: ['urn:li:digitalmediaRecipe:feedshare-video'],
          owner: personUrn,
          serviceRelationships: [
            { relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' },
          ],
        },
      }),
    },
    UPLOAD_INIT_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`LinkedIn upload registration failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    value?: {
      asset?: string;
      uploadMechanism?: {
        'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'?: { uploadUrl?: string };
      };
    };
  };
  const assetUrn = json.value?.asset;
  const uploadUrl =
    json.value?.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']?.uploadUrl;
  if (!assetUrn || !uploadUrl) {
    throw new Error('LinkedIn upload registration returned no asset or upload URL');
  }
  return { assetUrn, uploadUrl };
}

export interface LinkedInVideoPostParams {
  accessToken: string;
  personUrn: string;
  videoUrl: string;
  fileSizeBytes: number;
  mimeType: string;
  title: string;
  commentary: string;
  visibility: 'PUBLIC' | 'CONNECTIONS';
}

export interface LinkedInVideoPostResult {
  shareUrn: string;
  postUrl: string;
}

/** Steps 1–3: register, stream the bytes, create the post. */
export async function publishLinkedInVideo(
  params: LinkedInVideoPostParams
): Promise<LinkedInVideoPostResult> {
  const { assetUrn, uploadUrl } = await registerLinkedInVideoUpload(params.accessToken, params.personUrn);

  // Stream the bytes from the public cross-post URL straight into
  // the upload PUT (no full download into worker memory).
  const videoRes = await fetch(params.videoUrl);
  if (!videoRes.ok || !videoRes.body) {
    throw new Error(`Could not fetch the video to upload: ${videoRes.status}`);
  }

  // Node's fetch requires duplex: 'half' for stream bodies; the
  // Workers runtime ignores the extra option.
  const putRes = await fetchWithTimeout(
    uploadUrl,
    {
      method: 'PUT',
      headers: {
        'Content-Type': params.mimeType,
        'Content-Length': String(params.fileSizeBytes),
      },
      body: videoRes.body,
      duplex: 'half',
    } as RequestInit & { duplex: string },
    UPLOAD_PUT_TIMEOUT_MS
  );
  if (!putRes.ok) {
    const text = await putRes.text().catch(() => '');
    throw new Error(`LinkedIn video upload failed: ${putRes.status} ${text}`);
  }

  const postRes = await fetchWithTimeout(
    `${LINKEDIN_API_BASE}/rest/posts`,
    {
      method: 'POST',
      headers: apiHeaders(params.accessToken),
      body: JSON.stringify({
        author: params.personUrn,
        commentary: params.commentary,
        visibility: params.visibility,
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        content: {
          media: {
            title: params.title,
            id: assetUrn,
          },
        },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
    },
    UPLOAD_INIT_TIMEOUT_MS
  );
  if (!postRes.ok) {
    const text = await postRes.text().catch(() => '');
    throw new Error(`LinkedIn post creation failed: ${postRes.status} ${text}`);
  }
  const postJson = (await postRes.json().catch(() => ({}))) as { id?: string };
  const shareUrn = postJson.id ?? postRes.headers.get('x-restli-id') ?? '';
  if (!shareUrn) throw new Error('LinkedIn post creation returned no post id');
  debugLog('worker', 'info', 'linkedin_post', 'ok', `LinkedIn video posted - shareUrn=${shareUrn}`, {
    shareUrn,
  });
  logger.info({ shareUrn }, 'LinkedIn video posted');
  return { shareUrn, postUrl: `https://www.linkedin.com/feed/update/${shareUrn}` };
}
