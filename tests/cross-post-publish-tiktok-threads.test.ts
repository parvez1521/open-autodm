/**
 * Gated cross-post tests: TikTok + Threads publish flows.
 * fetch is mocked — no TikTok/Threads call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { initTikTokVideoPublish, getTikTokPublishStatus, computeTikTokUploadChunks, uploadTikTokVideoBytes } from '../src/lib/tiktok/publish';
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

  /** The download step: initTikTokVideoPublish fetches the video bytes
   * from the public cross-post URL before video/init. */
  function mockVideoDownload(
    fetchMock: ReturnType<typeof vi.mocked<typeof fetch>>,
    byteLength = 8
  ) {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(byteLength),
    } as never);
  }

  /** The chunk PUT step: init returns an upload_url and the bytes go
   * up in one (or more) PUTs. */
  function mockChunkUpload(
    fetchMock: ReturnType<typeof vi.mocked<typeof fetch>>,
    status = 201
  ) {
    fetchMock.mockResolvedValueOnce({ ok: true, status } as never);
  }

  it('inits a Direct Post with FILE_UPLOAD and PUTs the bytes', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    mockVideoDownload(fetchMock);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { publish_id: 'v_pub_123', upload_url: 'https://upload.example/video?upload_id=1' } }),
    } as never);
    mockChunkUpload(fetchMock);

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
    // Call 1 downloads the video bytes from the cross-post URL.
    expect(String(fetchMock.mock.calls[1]![0])).toBe(VIDEO_URL);
    const [url, init] = fetchMock.mock.calls[2]!;
    expect(String(url)).toBe('https://open.tiktokapis.com/v2/post/publish/video/init/');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe('Bearer tt-at');
    const body = JSON.parse(String(init?.body));
    expect(body.source_info).toEqual({
      source: 'FILE_UPLOAD',
      video_size: 8,
      chunk_size: 8,
      total_chunk_count: 1,
    });
    expect(body.post_info).toEqual({
      title: 'How to automate your DMs',
      privacy_level: 'PUBLIC_TO_EVERYONE',
      disable_duet: true,
      disable_stitch: false,
      disable_comment: true,
    });
    // Call 3 PUTs the whole 8-byte video in one chunk.
    const [putUrl, putInit] = fetchMock.mock.calls[3]!;
    expect(String(putUrl)).toBe('https://upload.example/video?upload_id=1');
    expect(putInit?.method).toBe('PUT');
    const putHeaders = new Headers(putInit?.headers as HeadersInit);
    expect(putHeaders.get('Content-Type')).toBe('video/mp4');
    expect(putHeaders.get('Content-Length')).toBe('8');
    expect(putHeaders.get('Content-Range')).toBe('bytes 0-7/8');
  });

  it('uses the first creator_info privacy option when the caller passes none (no PUBLIC_TO_EVERYONE default)', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock, ['SELF_ONLY', 'PUBLIC_TO_EVERYONE']);
    mockVideoDownload(fetchMock);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { publish_id: 'v_pub_1', upload_url: 'https://upload.example/v' } }),
    } as never);
    mockChunkUpload(fetchMock);
    await initTikTokVideoPublish(baseParams);
    const [, init] = fetchMock.mock.calls[2]!;
    const body = JSON.parse(String(init?.body));
    expect(body.post_info.privacy_level).toBe('SELF_ONLY');
    expect(body.post_info.disable_duet).toBe(false);
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    mockVideoDownload(fetchMock);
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
    mockVideoDownload(fetchMock);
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
    mockVideoDownload(fetchMock);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ data: {} }) } as never);
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow('no publish_id');
  });

  it('throws when init returns no upload_url', async () => {
    const fetchMock = vi.mocked(fetch);
    mockCreatorInfo(fetchMock);
    mockVideoDownload(fetchMock);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { publish_id: 'v_pub_1' } }),
    } as never);
    await expect(initTikTokVideoPublish(baseParams)).rejects.toThrow('no upload_url');
  });
});

describe('computeTikTokUploadChunks', () => {
  it('uploads videos under 5 MB as a whole in one chunk', () => {
    expect(computeTikTokUploadChunks(4_194_304)).toEqual({ chunkSize: 4_194_304, totalChunkCount: 1 });
    expect(computeTikTokUploadChunks(1)).toEqual({ chunkSize: 1, totalChunkCount: 1 });
  });

  it('uploads a video of exactly 5 MB as a whole', () => {
    expect(computeTikTokUploadChunks(5_000_000)).toEqual({ chunkSize: 5_000_000, totalChunkCount: 1 });
  });

  it('uses 5 MB chunks just above 5 MB so the single final chunk stays valid', () => {
    expect(computeTikTokUploadChunks(6_000_000)).toEqual({ chunkSize: 5_000_000, totalChunkCount: 1 });
    expect(computeTikTokUploadChunks(10_000_000)).toEqual({ chunkSize: 5_000_000, totalChunkCount: 2 });
  });

  it('uses 10 MB chunks above 10 MB', () => {
    expect(computeTikTokUploadChunks(10_000_001)).toEqual({ chunkSize: 10_000_000, totalChunkCount: 1 });
    expect(computeTikTokUploadChunks(50_000_000)).toEqual({ chunkSize: 10_000_000, totalChunkCount: 5 });
    expect(computeTikTokUploadChunks(50_000_123)).toEqual({ chunkSize: 10_000_000, totalChunkCount: 5 });
  });

  it('keeps the 50 MB cap to 5 chunks', () => {
    expect(computeTikTokUploadChunks(52_428_800)).toEqual({ chunkSize: 10_000_000, totalChunkCount: 5 });
  });

  it('throws on a non-positive size', () => {
    expect(() => computeTikTokUploadChunks(0)).toThrow('positive number');
    expect(() => computeTikTokUploadChunks(-1)).toThrow('positive number');
  });
});

describe('uploadTikTokVideoBytes', () => {
  const UPLOAD_URL = 'https://upload.example/video?upload_id=1&upload_token=t';

  it('uploads a sub-5 MB video whole in one PUT', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, status: 201 } as never);
    await uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(4_194_304));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(UPLOAD_URL);
    expect(init?.method).toBe('PUT');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Content-Type')).toBe('video/mp4');
    expect(headers.get('Content-Length')).toBe('4194304');
    expect(headers.get('Content-Range')).toBe('bytes 0-4194303/4194304');
    expect((init?.body as Uint8Array).byteLength).toBe(4_194_304);
  });

  it('uploads a 20 MB video in two sequential chunks (206 then 201)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 206 } as never)
      .mockResolvedValueOnce({ ok: true, status: 201 } as never);
    await uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(20_000_000));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const headers0 = new Headers(fetchMock.mock.calls[0]![1]?.headers as HeadersInit);
    expect(headers0.get('Content-Range')).toBe('bytes 0-9999999/20000000');
    expect(headers0.get('Content-Length')).toBe('10000000');
    expect((fetchMock.mock.calls[0]![1]?.body as Uint8Array).byteLength).toBe(10_000_000);
    const headers1 = new Headers(fetchMock.mock.calls[1]![1]?.headers as HeadersInit);
    expect(headers1.get('Content-Range')).toBe('bytes 10000000-19999999/20000000');
    expect(headers1.get('Content-Length')).toBe('10000000');
    expect((fetchMock.mock.calls[1]![1]?.body as Uint8Array).byteLength).toBe(10_000_000);
  });

  it('uploads a 12 MB video in one chunk — the final chunk may exceed chunk_size', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, status: 201 } as never);
    await uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(12_000_000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const headers = new Headers(fetchMock.mock.calls[0]![1]?.headers as HeadersInit);
    expect(headers.get('Content-Range')).toBe('bytes 0-11999999/12000000');
    expect(headers.get('Content-Length')).toBe('12000000');
  });

  it('sends the given video MIME type', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, status: 201 } as never);
    await uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(8), 'video/quicktime');
    const headers = new Headers(fetchMock.mock.calls[0]![1]?.headers as HeadersInit);
    expect(headers.get('Content-Type')).toBe('video/quicktime');
  });

  it('throws a clear retry message when the upload_url expired (403)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'expired' } as never);
    await expect(uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(8))).rejects.toThrow(
      'upload URL expired'
    );
  });

  it('throws the exact error format on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'internal' } as never);
    await expect(uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(8))).rejects.toThrow(
      'TikTok video upload failed: 500'
    );
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(uploadTikTokVideoBytes(UPLOAD_URL, new Uint8Array(8))).rejects.toThrow('network down');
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
