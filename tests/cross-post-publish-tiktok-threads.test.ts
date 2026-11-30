/**
 * Gated cross-post tests: TikTok + Threads publish flows.
 * fetch is mocked — no TikTok/Threads call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { initTikTokVideoPublish, getTikTokPublishStatus } from '../src/lib/tiktok/publish';
import {
  createThreadsContainer,
  getThreadsContainerStatus,
  publishThreadsContainer,
} from '../src/lib/threads/publish';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

const VIDEO_URL = 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u1/d1.mp4';

describe('initTikTokVideoPublish', () => {
  const baseParams = {
    accessToken: 'tt-at',
    videoUrl: VIDEO_URL,
    title: 'How to automate your DMs',
  };

  /** P0-6: initTikTokVideoPublish calls creator_info/query first — every
   * init test must answer that call before the video/init response. */
  function mockCreatorInfo(
    fetchMock: ReturnType<typeof vi.mocked<typeof fetch>>,
    options: string[] = ['PUBLIC_TO_EVERYONE', 'SELF_ONLY']
  ) {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { privacy_level_options: options } }),
    } as never);
  }

  it('inits a Direct Post from a pull-from-URL source', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { publish_id: 'v_pub_123' } }),
    } as never);

    const result = await initTikTokVideoPublish({
      ...baseParams,
      privacyLevel: 'PUBLIC_TO_EVERYONE',
      disableDuet: true,
      disableStitch: false,
      disableComment: true,
    });
    expect(result).toEqual({ publishId: 'v_pub_123' });

    expect(String(fetchMock.mock.calls[0]![0])).toBe(
      'https://open.tiktokapis.com/v2/post/publish/creator_info/query/'
    );
    const [url, init] = fetchMock.mock.calls[1]!;
    expect(String(url)).toBe('https://open.tiktokapis.com/v2/post/publish/video/init/');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe('Bearer tt-at');
    const body = JSON.parse(String(init?.body));
    expect(body.source_info).toEqual({ source: 'PULL_FROM_URL', video_url: VIDEO_URL });
    expect(body.post_info).toEqual({
      title: 'How to automate your DMs',
      privacy_level: 'PUBLIC_TO_EVERYONE',
      disable_duet: true,
      disable_stitch: false,
      disable_comment: true,
    });
  });

  it('uses the first creator_info privacy option when the caller passes none (no PUBLIC_TO_EVERYONE default)', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock, ['SELF_ONLY', 'PUBLIC_TO_EVERYONE']);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { publish_id: 'v_pub_1' } }),
    } as never);
    await initTikTokVideoPublish(baseParams);
    const [, init] = fetchMock.mock.calls[1]!;
    const body = JSON.parse(String(init?.body));
    expect(body.post_info.privacy_level).toBe('SELF_ONLY');
    expect(body.post_info.disable_duet).toBe(false);
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => 'access token expired',
    } as never);
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow(
      'TikTok video publish init failed: 401 access token expired'
    );
  });

  it('throws on a 5xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'internal' } as never);
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow(
      'TikTok video publish init failed: 500'
    );
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow('network down');
  });

  it('throws when init returns no publish_id', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ data: {} }) } as never);
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow('no publish_id');
  });
});

describe('getTikTokPublishStatus', () => {
  it('returns PROCESSING while TikTok works on the post', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { status: 'PROCESSING' } }),
    } as never);
    const result = await getTikTokPublishStatus('v_pub_123', 'tt-at');
    expect(result).toEqual({ status: 'PROCESSING', failReason: undefined });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://open.tiktokapis.com/v2/post/publish/status/fetch/');
    expect(JSON.parse(String(init?.body))).toEqual({ publish_id: 'v_pub_123' });
  });

  it('returns PUBLISH_COMPLETE on success', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { status: 'PUBLISH_COMPLETE' } }),
    } as never);
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).resolves.toEqual({
      status: 'PUBLISH_COMPLETE',
      failReason: undefined,
    });
  });

  it('returns FAILED with the fail reason', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { status: 'FAILED', fail_reason: 'video_too_long' } }),
    } as never);
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).resolves.toEqual({
      status: 'FAILED',
      failReason: 'video_too_long',
    });
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'forbidden' } as never);
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).rejects.toThrow(
      'TikTok publish status fetch failed: 403 forbidden'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, text: async () => 'unavailable' } as never);
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).rejects.toThrow('503');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).rejects.toThrow('network down');
  });

  it('throws when status returns no status', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ data: {} }) } as never);
    await expect(getTikTokPublishStatus('v_pub_123', 'tt-at')).rejects.toThrow('no status');
  });
});

describe('createThreadsContainer', () => {
  const baseParams = { accessToken: 'th-at', userId: 'th-user-1', text: 'Hello Threads' };

  it('creates a TEXT container with no media', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'cont-1' }) } as never);
    const result = await createThreadsContainer(baseParams);
    expect(result).toEqual({ containerId: 'cont-1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://graph.threads.net/v1.0/th-user-1/threads');
    expect(JSON.parse(String(init?.body))).toEqual({ media_type: 'TEXT', text: 'Hello Threads' });
  });

  it('creates an IMAGE container with image_url', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'cont-2' }) } as never);
    await createThreadsContainer({
      ...baseParams,
      mediaUrl: 'https://example.com/img.jpg',
      mediaKind: 'image',
    });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(JSON.parse(String(init?.body))).toEqual({
      media_type: 'IMAGE',
      text: 'Hello Threads',
      image_url: 'https://example.com/img.jpg',
    });
  });

  it('creates a VIDEO container with video_url', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'cont-3' }) } as never);
    await createThreadsContainer({ ...baseParams, mediaUrl: VIDEO_URL, mediaKind: 'video' });
    const [, init] = fetchMock.mock.calls[0]!;
    const body = JSON.parse(String(init?.body));
    expect(body.media_type).toBe('VIDEO');
    expect(body.video_url).toBe(VIDEO_URL);
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'bad request' } as never);
    await expect(createThreadsContainer(baseParams)).rejects.toThrow(
      'Threads container creation failed: 400 bad request'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(createThreadsContainer(baseParams)).rejects.toThrow('500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(createThreadsContainer(baseParams)).rejects.toThrow('network down');
  });

  it('throws when creation returns no container id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) } as never);
    await expect(createThreadsContainer(baseParams)).rejects.toThrow('no container id');
  });
});

describe('getThreadsContainerStatus', () => {
  it('returns FINISHED when the container is ready', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'FINISHED' }) } as never);
    await expect(getThreadsContainerStatus('cont-1', 'th-at')).resolves.toEqual({
      status: 'FINISHED',
    });
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://graph.threads.net/v1.0/cont-1?fields=status');
  });

  it('returns IN_PROGRESS / ERROR / EXPIRED / PUBLISHED as-is', async () => {
    const fetchMock = vi.mocked(fetch);
    for (const status of ['IN_PROGRESS', 'ERROR', 'EXPIRED', 'PUBLISHED'] as const) {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ status }) } as never);
      await expect(getThreadsContainerStatus('cont-1', 'th-at')).resolves.toEqual({ status });
    }
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => 'unauthorized' } as never);
    await expect(getThreadsContainerStatus('cont-1', 'th-at')).rejects.toThrow(
      'Threads container status fetch failed: 401 unauthorized'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 502, text: async () => 'bad gateway' } as never);
    await expect(getThreadsContainerStatus('cont-1', 'th-at')).rejects.toThrow('502');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(getThreadsContainerStatus('cont-1', 'th-at')).rejects.toThrow('network down');
  });
});

describe('publishThreadsContainer', () => {
  it('publishes a finished container and returns only the media id (no permalink)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'media-123' }) } as never);
    const result = await publishThreadsContainer('th-user-1', 'th-at', 'cont-1');
    expect(result).toEqual({ mediaId: 'media-123' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://graph.threads.net/v1.0/th-user-1/threads_publish');
    expect(JSON.parse(String(init?.body))).toEqual({ creation_id: 'cont-1' });
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'forbidden' } as never);
    await expect(publishThreadsContainer('th-user-1', 'th-at', 'cont-1')).rejects.toThrow(
      'Threads container publish failed: 403 forbidden'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(publishThreadsContainer('th-user-1', 'th-at', 'cont-1')).rejects.toThrow('500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(publishThreadsContainer('th-user-1', 'th-at', 'cont-1')).rejects.toThrow(
      'network down'
    );
  });

  it('throws when publish returns no media id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) } as never);
    await expect(publishThreadsContainer('th-user-1', 'th-at', 'cont-1')).rejects.toThrow(
      'no media id'
    );
  });
});
