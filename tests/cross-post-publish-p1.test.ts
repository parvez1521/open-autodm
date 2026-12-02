/**
 * P1 cross-post Publish tests: Instagram field validation, Reel
 * container → poll → publish payload, and the content_publish
 * permission gate.
 *
 * No Supabase, no Meta — fetch is stubbed.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  INSTAGRAM_MANUAL_STEPS_NOTE,
  INSTAGRAM_PUBLISH_GATE_NOTE,
  MAX_INSTAGRAM_CAPTION_CHARS,
  buildInstagramCaption,
  validateInstagramFields,
} from '../src/lib/publish/fields';
import {
  IG_CONTENT_PUBLISH_PERMISSION,
  INSTAGRAM_PUBLISH_GATE_MESSAGE,
  createInstagramReelContainer,
  getInstagramContainerStatus,
  getInstagramMediaPermalink,
  isInstagramPublishPermissionError,
  publishInstagramContainer,
} from '../src/lib/instagram/publish';
import {
  MetaApiTimeoutError,
  NonRetryableMetaError,
} from '../src/lib/instagram/errors';

describe('buildInstagramCaption', () => {
  it('appends hashtags on a blank line', () => {
    expect(buildInstagramCaption('My reel', ['travel', 'food'])).toBe('My reel\n\n#travel #food');
  });

  it('returns only the tag line when the caption is empty', () => {
    expect(buildInstagramCaption('', ['travel'])).toBe('#travel');
  });

  it('returns the caption unchanged with no hashtags', () => {
    expect(buildInstagramCaption('  hello  ', [])).toBe('hello');
  });
});

describe('validateInstagramFields', () => {
  it('accepts a caption within 2,200 chars', () => {
    expect(validateInstagramFields({ caption: 'hello', hashtags: ['a', 'b'] })).toEqual({});
  });

  it('accepts an empty caption when hashtags carry the post', () => {
    expect(validateInstagramFields({ caption: '', hashtags: ['travel'] })).toEqual({});
  });

  it('rejects a combined caption over 2,200 chars', () => {
    const errors = validateInstagramFields({ caption: 'x'.repeat(2200), hashtags: ['travel'] });
    expect(errors.caption).toContain('2200');
  });

  it('rejects more than 30 hashtags', () => {
    const tags = Array.from({ length: 31 }, (_, i) => `tag${i}`);
    expect(validateInstagramFields({ caption: '', hashtags: tags }).hashtags).toContain('30');
  });

  it('uses the 2,200-char constant', () => {
    expect(MAX_INSTAGRAM_CAPTION_CHARS).toBe(2200);
  });
});

describe('Instagram gate notes', () => {
  it('names the content_publish permission (server-side gate message only)', () => {
    expect(IG_CONTENT_PUBLISH_PERMISSION).toBe('instagram_business_content_publish');
    expect(INSTAGRAM_PUBLISH_GATE_MESSAGE).toContain('instagram_business_content_publish');
    expect(INSTAGRAM_PUBLISH_GATE_MESSAGE).toContain('App Review');
  });

  it('keeps the user-visible gate note free of internal copy', () => {
    expect(INSTAGRAM_PUBLISH_GATE_NOTE).toContain('coming soon');
    expect(INSTAGRAM_PUBLISH_GATE_NOTE).not.toContain('instagram_business_content_publish');
    expect(INSTAGRAM_PUBLISH_GATE_NOTE).not.toContain('App Review');
  });

  it('says song/collaborator/location are manual post-publish steps', () => {
    expect(INSTAGRAM_MANUAL_STEPS_NOTE).toContain('Song');
    expect(INSTAGRAM_MANUAL_STEPS_NOTE).toContain('collaborator');
    expect(INSTAGRAM_MANUAL_STEPS_NOTE).toContain('location');
  });
});

describe('isInstagramPublishPermissionError', () => {
  it('detects code 200 with the permission wording', () => {
    expect(
      isInstagramPublishPermissionError(
        new NonRetryableMetaError('Requires instagram_business_content_publish permission', 200, undefined)
      )
    ).toBe(true);
  });

  it('detects code 10 (application lacks permission)', () => {
    expect(
      isInstagramPublishPermissionError(
        new NonRetryableMetaError('Application does not have permission for this action', 10, undefined)
      )
    ).toBe(true);
  });

  it('does not flag a bad-token error (code 190)', () => {
    expect(
      isInstagramPublishPermissionError(new NonRetryableMetaError('Invalid OAuth access token', 190, undefined))
    ).toBe(false);
  });

  it('does not flag a generic error', () => {
    expect(isInstagramPublishPermissionError(new Error('socket hang up'))).toBe(false);
  });
});

// ── Instagram publish API (fetch stubbed) ───────────────────────────────────

const IG_USER_ID = '17841400008460056';

function metaErrorResponse(code: number, message: string) {
  return {
    ok: false,
    status: 400,
    json: async () => ({ error: { message, type: 'OAuthException', code } }),
  };
}

function okResponse(body: Record<string, unknown>) {
  return { ok: true, status: 200, json: async () => body };
}

describe('createInstagramReelContainer', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POSTs a REELS container with the video URL and caption, returns the container id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(okResponse({ id: 'container-1' }) as never);

    const result = await createInstagramReelContainer(IG_USER_ID, 'ig-token', {
      videoUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u/d/clip.mp4',
      caption: 'My reel\n\n#travel',
    });

    expect(result).toEqual({ containerId: 'container-1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toContain(`/17841400008460056/media`);
    expect(init?.method).toBe('POST');
    const body = new URLSearchParams(init?.body as string);
    expect(body.get('media_type')).toBe('REELS');
    expect(body.get('video_url')).toContain('clip.mp4');
    expect(body.get('caption')).toBe('My reel\n\n#travel');
  });

  it('throws the gate message when Meta reports the missing content_publish permission', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      metaErrorResponse(200, 'Requires instagram_business_content_publish permission') as never
    );

    await expect(
      createInstagramReelContainer(IG_USER_ID, 'ig-token', { videoUrl: 'https://x/y.mp4', caption: 'hi' })
    ).rejects.toThrow(INSTAGRAM_PUBLISH_GATE_MESSAGE);
  });

  it('throws a NonRetryable error for a bad token (code 190)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(metaErrorResponse(190, 'Invalid OAuth access token') as never);

    await expect(
      createInstagramReelContainer(IG_USER_ID, 'ig-token', { videoUrl: 'https://x/y.mp4', caption: 'hi' })
    ).rejects.toBeInstanceOf(NonRetryableMetaError);
  });

  it('throws MetaApiTimeoutError when the request hangs', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(
      (_input: Parameters<typeof fetch>[0], init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }) as never
    );

    // The container-create timeout is 15s, past vitest's 5s default.
    await expect(
      createInstagramReelContainer(IG_USER_ID, 'ig-token', { videoUrl: 'https://x/y.mp4', caption: 'hi' })
    ).rejects.toBeInstanceOf(MetaApiTimeoutError);
  }, 20_000);
});

describe('getInstagramContainerStatus', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['FINISHED', 'FINISHED'],
    ['IN_PROGRESS', 'IN_PROGRESS'],
    ['ERROR', 'ERROR'],
    ['EXPIRED', 'EXPIRED'],
    ['PUBLISHED', 'PUBLISHED'],
    ['SOMETHING_ELSE', 'unknown'],
  ])('maps status_code %s to %s', async (raw, expected) => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(okResponse({ status_code: raw, id: 'container-1' }) as never);

    const result = await getInstagramContainerStatus('container-1', 'ig-token');
    expect(result).toEqual({ status: expected });
    const [url] = fetchMock.mock.calls[0]!;
    expect(url).toContain('/container-1?fields=status_code');
  });

  it('throws a NonRetryable error for a bad token', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(metaErrorResponse(190, 'Invalid OAuth access token') as never);
    await expect(getInstagramContainerStatus('container-1', 'ig-token')).rejects.toBeInstanceOf(
      NonRetryableMetaError
    );
  });
});

describe('publishInstagramContainer', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POSTs media_publish with the container id, returns the media id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(okResponse({ id: 'media-1' }) as never);

    const result = await publishInstagramContainer(IG_USER_ID, 'ig-token', 'container-1');
    expect(result).toEqual({ mediaId: 'media-1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toContain(`/17841400008460056/media_publish`);
    const body = new URLSearchParams(init?.body as string);
    expect(body.get('creation_id')).toBe('container-1');
  });

  it('throws the gate message when the publish call lacks the permission', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      metaErrorResponse(10, 'Application does not have permission for this action') as never
    );

    await expect(publishInstagramContainer(IG_USER_ID, 'ig-token', 'container-1')).rejects.toThrow(
      INSTAGRAM_PUBLISH_GATE_MESSAGE
    );
  });
});

describe('getInstagramMediaPermalink', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the permalink', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      okResponse({ permalink: 'https://www.instagram.com/reel/ABC123/', id: 'media-1' }) as never
    );

    const result = await getInstagramMediaPermalink('media-1', 'ig-token');
    expect(result).toEqual({ permalinkUrl: 'https://www.instagram.com/reel/ABC123/' });
  });

  it('returns null when Meta returns no permalink', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(okResponse({ id: 'media-1' }) as never);
    const result = await getInstagramMediaPermalink('media-1', 'ig-token');
    expect(result).toEqual({ permalinkUrl: null });
  });
});
