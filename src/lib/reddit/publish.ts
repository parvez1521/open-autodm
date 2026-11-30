/**
 * Reddit post publish (cross-post Publish, gated 2026-11-30).
 *
 * Single call: POST /api/submit (form-encoded, api_type=json).
 * Reddit answers 200 even for rejected posts, with the rejection in
 * json.errors — this lib throws on any non-empty errors list, so a
 * rejected post never looks published.
 *
 * GATED: commercial use needs a negotiated Reddit contract; the free
 * tier is non-commercial only. Reddit also prohibits posting
 * identical content across subreddits as spam — per-subreddit
 * targeting is the caller's job, not this lib's.
 */

import { REDDIT_USER_AGENT } from './oauth';

const REDDIT_SUBMIT_URL = 'https://oauth.reddit.com/api/submit';
const PUBLISH_TIMEOUT_MS = 15_000;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export interface RedditPublishParams {
  accessToken: string;
  subreddit: string;
  title: string;
  kind: 'self' | 'link' | 'image' | 'video';
  text?: string;
  url?: string;
  flairId?: string | null;
  flairText?: string | null;
  nsfw?: boolean;
  spoiler?: boolean;
}

export interface RedditPublishResult {
  postId: string;
  postUrl: string;
}

/** Submits a post to a subreddit. */
export async function publishRedditPost(params: RedditPublishParams): Promise<RedditPublishResult> {
  const body = new URLSearchParams({
    api_type: 'json',
    kind: params.kind,
    sr: params.subreddit,
    title: params.title,
  });
  if (params.kind === 'self') {
    if (params.text) body.set('text', params.text);
  } else if (params.url) {
    body.set('url', params.url);
  }
  if (params.flairId) body.set('flair_id', params.flairId);
  if (params.flairText) body.set('flair_text', params.flairText);
  if (params.nsfw) body.set('nsfw', 'true');
  if (params.spoiler) body.set('spoiler', 'true');

  const res = await fetchWithTimeout(
    REDDIT_SUBMIT_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': REDDIT_USER_AGENT,
      },
      body,
    },
    PUBLISH_TIMEOUT_MS
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Reddit submit failed: ${res.status} ${text}`);
  }
  const json = (await res.json()) as {
    json?: { errors?: unknown[]; data?: { name?: string; url?: string } };
  };
  const errors = json.json?.errors ?? [];
  if (errors.length > 0) {
    const first = errors[0];
    const message = Array.isArray(first) ? first.join(' ') : String(first);
    throw new Error(`Reddit submit failed: ${message}`);
  }
  const data = json.json?.data;
  if (!data?.name || !data?.url) {
    throw new Error('Reddit submit returned no post id or url');
  }
  return { postId: data.name, postUrl: data.url };
}
