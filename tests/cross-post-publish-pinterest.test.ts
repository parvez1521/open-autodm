/**
 * Gated cross-post tests: Pinterest publish flow.
 * fetch is mocked — no Pinterest call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { publishPinterestPin } from '../src/lib/pinterest/publish';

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