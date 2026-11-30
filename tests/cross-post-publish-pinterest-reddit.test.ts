/**
 * Gated cross-post tests: Pinterest + Reddit publish flows.
 * fetch is mocked — no Pinterest/Reddit call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { publishPinterestPin } from '../src/lib/pinterest/publish';
import { publishRedditPost } from '../src/lib/reddit/publish';
import { REDDIT_USER_AGENT } from '../src/lib/reddit/oauth';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

describe('publishPinterestPin', () => {
  const baseParams = {
    accessToken: 'pin-at',
    boardId: 'board-123',
    mediaUrl: 'https://example.com/img.jpg',
    mediaKind: 'image' as const,
    title: 'Automate your DMs',
    description: 'A quick guide to auto DMs.',
  };

  it('creates an image pin and builds the pin URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ id: '987654321' }) } as never);
    const result = await publishPinterestPin({ ...baseParams, link: 'https://opendm.in', altText: 'Guide cover' });
    expect(result).toEqual({
      pinId: '987654321',
      postUrl: 'https://www.pinterest.com/pin/987654321/',
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.pinterest.com/v5/pins');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe('Bearer pin-at');
    const body = JSON.parse(String(init?.body));
    expect(body).toEqual({
      board_id: 'board-123',
      media_source: { source_type: 'image_url', url: 'https://example.com/img.jpg' },
      title: 'Automate your DMs',
      description: 'A quick guide to auto DMs.',
      link: 'https://opendm.in',
      alt_text: 'Guide cover',
    });
  });

  it('creates a video pin via the /v5/media flow (no video_url source) and omits optional fields', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          media_id: 'media-9',
          upload_url: 'https://s3.example/upload',
          upload_parameters: { key: 'k' },
        }),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'video/mp4' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, text: async () => '' } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'succeeded' }) } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: '555' }) } as never);
    await publishPinterestPin({
      ...baseParams,
      mediaKind: 'video',
      mediaUrl: 'https://example.com/clip.mp4',
    });
    const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]!;
    const body = JSON.parse(String(lastCall[1]?.body));
    expect(body.media_source).toEqual({ source_type: 'video_id', media_id: 'media-9' });
    expect(body.link).toBeUndefined();
    expect(body.alt_text).toBeUndefined();
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid board' } as never);
    await expect(publishPinterestPin(baseParams)).rejects.toThrow(
      'Pinterest pin failed: 400 invalid board'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'oops' } as never);
    await expect(publishPinterestPin(baseParams)).rejects.toThrow('Pinterest pin failed: 500');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(publishPinterestPin(baseParams)).rejects.toThrow('network down');
  });

  it('throws when pin creation returns no pin id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) } as never);
    await expect(publishPinterestPin(baseParams)).rejects.toThrow('no pin id');
  });
});

describe('publishRedditPost', () => {
  const baseParams = {
    accessToken: 'rd-at',
    subreddit: 'socialmedia',
    title: 'How I automate my DMs',
    kind: 'self' as const,
    text: 'A quick guide.',
  };

  it('submits a self post with api_type=json and the User-Agent header', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        json: {
          errors: [],
          data: { name: 't3_abc123', url: 'https://www.reddit.com/r/socialmedia/comments/abc123/how_i_automate_my_dms/' },
        },
      }),
    } as never);
    const result = await publishRedditPost(baseParams);
    expect(result).toEqual({
      postId: 't3_abc123',
      postUrl: 'https://www.reddit.com/r/socialmedia/comments/abc123/how_i_automate_my_dms/',
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://oauth.reddit.com/api/submit');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe('Bearer rd-at');
    expect(headers.get('User-Agent')).toBe(REDDIT_USER_AGENT);
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('api_type')).toBe('json');
    expect(body.get('kind')).toBe('self');
    expect(body.get('sr')).toBe('socialmedia');
    expect(body.get('title')).toBe('How I automate my DMs');
    expect(body.get('text')).toBe('A quick guide.');
  });

  it('submits a link post with url + flair + nsfw + spoiler', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        json: { errors: [], data: { name: 't3_def456', url: 'https://www.reddit.com/r/x/comments/def456/t/' } },
      }),
    } as never);
    await publishRedditPost({
      accessToken: 'rd-at',
      subreddit: 'videos',
      title: 'Watch this',
      kind: 'link',
      url: 'https://example.com/watch',
      flairId: 'flair-1',
      flairText: 'Video',
      nsfw: true,
      spoiler: true,
    });
    const [, init] = fetchMock.mock.calls[0]!;
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('kind')).toBe('link');
    expect(body.get('url')).toBe('https://example.com/watch');
    expect(body.get('flair_id')).toBe('flair-1');
    expect(body.get('flair_text')).toBe('Video');
    expect(body.get('nsfw')).toBe('true');
    expect(body.get('spoiler')).toBe('true');
    expect(body.get('text')).toBeNull();
  });

  it('throws on json.errors instead of reporting success', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        json: {
          errors: [['SUBREDDIT_NOTALLOWED', 'you are not allowed to post to this subreddit', 'sr']],
          data: {},
        },
      }),
    } as never);
    await expect(publishRedditPost(baseParams)).rejects.toThrow(
      'Reddit submit failed: SUBREDDIT_NOTALLOWED you are not allowed to post to this subreddit sr'
    );
  });

  it('throws the exact error format on a 4xx rejection', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => 'unauthorized' } as never);
    await expect(publishRedditPost(baseParams)).rejects.toThrow(
      'Reddit submit failed: 401 unauthorized'
    );
  });

  it('throws on a 5xx rejection and on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, text: async () => 'unavailable' } as never);
    await expect(publishRedditPost(baseParams)).rejects.toThrow('Reddit submit failed: 503');
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    await expect(publishRedditPost(baseParams)).rejects.toThrow('network down');
  });

  it('throws when submit returns no post id or url', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ json: { errors: [], data: {} } }),
    } as never);
    await expect(publishRedditPost(baseParams)).rejects.toThrow('no post id or url');
  });
});
