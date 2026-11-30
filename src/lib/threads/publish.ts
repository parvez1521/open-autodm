/**
 * Threads publish (cross-post Publish, gated 2026-11-30).
 *
 * Two-step container flow (same shape as Instagram):
 *  1. POST /v1.0/{userId}/threads → container id.
 *  2. Processor polls getThreadsContainerStatus until FINISHED,
 *     then publishThreadsContainer → media id. This lib does NOT
 *     loop — the engine owns the poll cadence.
 *
 * NOTE: the Threads API returns no public permalink from publish —
 * the publish result carries only the media id, and the processor
 * marks the target published without a link (same as the IG
 * PUBLISHED case).
 */

const THREADS_GRAPH_BASE = 'https://graph.threads.net/v1.0';
const PUBLISH_TIMEOUT_MS = 15_000;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export interface ThreadsPublishParams {
  accessToken: string;
  userId: string;
  text: string;
  mediaUrl?: string | null;
  mediaKind?: 'image' | 'video' | null;
}

/** Step 1: create a Threads container (text, image, or video). */
export async function createThreadsContainer(
  params: ThreadsPublishParams
): Promise<{ containerId: string }> {
  const mediaType = params.mediaUrl ? (params.mediaKind === 'video' ? 'VIDEO' : 'IMAGE') : 'TEXT';
  const body: Record<string, string> = { media_type: mediaType, text: params.text };
  if (params.mediaUrl) {
    body[mediaType === 'VIDEO' ? 'video_url' : 'image_url'] = params.mediaUrl;
  }
  const res = await fetchWithTimeout(
    `${THREADS_GRAPH_BASE}/${params.userId}/threads`,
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
    throw new Error(`Threads container creation failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Threads container creation returned no container id');
  return { containerId: json.id };
}

export type ThreadsContainerStatus = 'FINISHED' | 'IN_PROGRESS' | 'ERROR' | 'EXPIRED' | 'PUBLISHED';

/** Step 2: fetch a container's status (poll until FINISHED). */
export async function getThreadsContainerStatus(
  containerId: string,
  accessToken: string
): Promise<{ status: ThreadsContainerStatus }> {
  const res = await fetchWithTimeout(
    `${THREADS_GRAPH_BASE}/${containerId}?fields=status`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads container status fetch failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { status?: ThreadsContainerStatus };
  if (!json.status) throw new Error('Threads container status fetch returned no status');
  return { status: json.status };
}

/** Step 3: publish a FINISHED container. Returns the media id only — no permalink. */
export async function publishThreadsContainer(
  userId: string,
  accessToken: string,
  containerId: string
): Promise<{ mediaId: string }> {
  const res = await fetchWithTimeout(
    `${THREADS_GRAPH_BASE}/${userId}/threads_publish`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ creation_id: containerId }),
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Threads container publish failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Threads container publish returned no media id');
  return { mediaId: json.id };
}
