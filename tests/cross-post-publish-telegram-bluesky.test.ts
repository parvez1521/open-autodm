/**
 * Cross-post tests: Telegram + Bluesky publishers. fetch is mocked —
 * no Telegram or Bluesky call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { publishTelegramPost, verifyTelegramBot } from '../src/lib/telegram/publish';
import {
  buildBlueskyFacets,
  publishBlueskyPost,
  verifyBlueskyCredentials,
} from '../src/lib/bluesky/publish';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

function jsonOk(body: unknown): never {
  return { ok: true, json: async () => body } as never;
}

function httpError(status: number, body: string): never {
  return { ok: false, status, text: async () => body } as never;
}

describe('publishTelegramPost', () => {
  const base = { botToken: 'test-token', chatId: '-1001234567890', text: 'Hello channel' };

  it('sends a text message via sendMessage', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      jsonOk({ ok: true, result: { message_id: 42 } })
    );
    const result = await publishTelegramPost(base);
    expect(result).toEqual({ messageId: 42, postUrl: null });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.telegram.org/bottest-token/sendMessage');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ chat_id: '-1001234567890', text: 'Hello channel' });
  });

  it('builds a t.me post URL for @channel chat ids', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ ok: true, result: { message_id: 7 } }));
    const result = await publishTelegramPost({ ...base, chatId: '@mychannel' });
    expect(result).toEqual({ messageId: 7, postUrl: 'https://t.me/mychannel/7' });
  });

  it('sends an image via sendPhoto with the text as caption', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ ok: true, result: { message_id: 8 } }));
    const result = await publishTelegramPost({
      ...base,
      mediaUrl: 'https://example.com/pic.jpg',
      mediaKind: 'image',
    });
    expect(result.messageId).toBe(8);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/sendPhoto');
    expect(JSON.parse(String(init?.body))).toEqual({
      chat_id: '-1001234567890',
      photo: 'https://example.com/pic.jpg',
      caption: 'Hello channel',
    });
  });

  it('sends a video via sendVideo with the text as caption', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ ok: true, result: { message_id: 9 } }));
    await publishTelegramPost({ ...base, mediaUrl: 'https://example.com/clip.mp4', mediaKind: 'video' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/sendVideo');
    expect(JSON.parse(String(init?.body)).video).toBe('https://example.com/clip.mp4');
  });

  it('throws instead of truncating a caption over 1024 chars', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(
      publishTelegramPost({
        ...base,
        text: 'x'.repeat(1025),
        mediaUrl: 'https://example.com/pic.jpg',
        mediaKind: 'image',
      })
    ).rejects.toThrow('Telegram caption exceeds 1024 characters');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws for a text message over 4096 chars', async () => {
    await expect(publishTelegramPost({ ...base, text: 'x'.repeat(4097) })).rejects.toThrow(
      'Telegram text exceeds 4096 characters'
    );
  });

  it('throws the exact error format on a 4xx response', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(403, 'Forbidden: bot was blocked by the user'));
    await expect(publishTelegramPost(base)).rejects.toThrow(
      'Telegram send failed: 403 Forbidden: bot was blocked by the user'
    );
  });

  it('throws the exact error format on a 5xx response', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(500, 'Internal Server Error'));
    await expect(publishTelegramPost(base)).rejects.toThrow('Telegram send failed: 500 Internal Server Error');
  });

  it('throws when the Telegram API returns ok:false', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      jsonOk({ ok: false, description: 'Bad Request: chat not found' })
    );
    await expect(publishTelegramPost(base)).rejects.toThrow(
      'Telegram send failed: Bad Request: chat not found'
    );
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new Error('fetch failed'));
    await expect(publishTelegramPost(base)).rejects.toThrow('fetch failed');
  });
});

describe('verifyTelegramBot', () => {
  it('returns the bot username from getMe', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      jsonOk({ ok: true, result: { id: 123, username: 'opendm_bot' } })
    );
    await expect(verifyTelegramBot('test-token')).resolves.toEqual({ username: 'opendm_bot' });
    expect(String(fetchMock.mock.calls[0]![0])).toBe('https://api.telegram.org/bottest-token/getMe');
  });

  it('throws the exact error format on a 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, 'Unauthorized'));
    await expect(verifyTelegramBot('bad-token')).rejects.toThrow('Telegram verify failed: 401 Unauthorized');
  });
});

describe('buildBlueskyFacets', () => {
  it('returns no facets when there is no link', () => {
    expect(buildBlueskyFacets('Just some text')).toEqual([]);
  });

  it('builds byte offsets for a link', () => {
    const facets = buildBlueskyFacets('Read https://example.com/a now');
    expect(facets).toEqual([
      {
        index: { byteStart: 5, byteEnd: 26 },
        features: [{ $type: 'app.bsky.richtext.facet#link', uri: 'https://example.com/a' }],
      },
    ]);
  });

  it('counts multibyte characters in UTF-8 bytes, not chars', () => {
    // 'café ' is 6 bytes (é = 2 bytes), so the link starts at byte 6.
    const facets = buildBlueskyFacets('café https://x.co');
    expect(facets[0]?.index.byteStart).toBe(6);
    expect(facets[0]?.index.byteEnd).toBe(6 + 'https://x.co'.length);
  });
});

describe('publishBlueskyPost', () => {
  const sessionBody = {
    did: 'did:plc:test123',
    handle: 'alice.test',
    accessJwt: 'test-access-jwt',
    refreshJwt: 'test-refresh-jwt',
  };
  const base = { handle: 'alice.test', appPassword: 'test-app-password', text: 'Hello Bluesky' };

  it('creates a session then a text-only post record', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(jsonOk(sessionBody))
      .mockResolvedValueOnce(
        jsonOk({ uri: 'at://did:plc:test123/app.bsky.feed.post/3ltestrkey', cid: 'cid-1' })
      );

    const result = await publishBlueskyPost(base);
    expect(result).toEqual({
      uri: 'at://did:plc:test123/app.bsky.feed.post/3ltestrkey',
      postUrl: 'https://bsky.app/profile/alice.test/post/3ltestrkey',
    });

    const [sessionUrl, sessionInit] = fetchMock.mock.calls[0]!;
    expect(String(sessionUrl)).toBe('https://bsky.social/xrpc/com.atproto.server.createSession');
    expect(JSON.parse(String(sessionInit?.body))).toEqual({
      identifier: 'alice.test',
      password: 'test-app-password',
    });

    const [recordUrl, recordInit] = fetchMock.mock.calls[1]!;
    expect(String(recordUrl)).toBe('https://bsky.social/xrpc/com.atproto.repo.createRecord');
    const recordHeaders = new Headers(recordInit?.headers as HeadersInit);
    expect(recordHeaders.get('Authorization')).toBe('Bearer test-access-jwt');
    const recordBody = JSON.parse(String(recordInit?.body));
    expect(recordBody.repo).toBe('did:plc:test123');
    expect(recordBody.collection).toBe('app.bsky.feed.post');
    expect(recordBody.record.text).toBe('Hello Bluesky');
    expect(recordBody.record.$type).toBe('app.bsky.feed.post');
    expect(recordBody.record.facets).toBeUndefined();
    expect(recordBody.record.embed).toBeUndefined();
  });

  it('adds link facets for URLs in the text', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(jsonOk(sessionBody))
      .mockResolvedValueOnce(jsonOk({ uri: 'at://did:plc:test123/app.bsky.feed.post/3labc', cid: 'c' }));
    await publishBlueskyPost({ ...base, text: 'See https://example.com/a' });
    const [, recordInit] = fetchMock.mock.calls[1]!;
    const recordBody = JSON.parse(String(recordInit?.body));
    expect(recordBody.record.facets).toHaveLength(1);
    expect(recordBody.record.facets[0].index).toEqual({ byteStart: 4, byteEnd: 25 });
  });

  it('uploads each image as a blob and embeds it', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(jsonOk(sessionBody))
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/jpeg' }),
      } as never)
      .mockResolvedValueOnce(
        jsonOk({
          blob: { $type: 'blob', ref: { $link: 'bafkblob1' }, mimeType: 'image/jpeg', size: 8 },
        })
      )
      .mockResolvedValueOnce(jsonOk({ uri: 'at://did:plc:test123/app.bsky.feed.post/3limg', cid: 'c' }));

    const result = await publishBlueskyPost({ ...base, imageUrls: ['https://example.com/pic.jpg'] });
    expect(result.postUrl).toBe('https://bsky.app/profile/alice.test/post/3limg');

    const [uploadUrl, uploadInit] = fetchMock.mock.calls[2]!;
    expect(String(uploadUrl)).toBe('https://bsky.social/xrpc/com.atproto.repo.uploadBlob');
    expect(new Headers(uploadInit?.headers as HeadersInit).get('Content-Type')).toBe('image/jpeg');

    const [, recordInit] = fetchMock.mock.calls[3]!;
    const recordBody = JSON.parse(String(recordInit?.body));
    expect(recordBody.record.embed).toEqual({
      $type: 'app.bsky.embed.images',
      images: [
        { alt: '', image: { $type: 'blob', ref: { $link: 'bafkblob1' }, mimeType: 'image/jpeg', size: 8 } },
      ],
    });
  });

  it('throws for text over 300 graphemes', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(publishBlueskyPost({ ...base, text: 'x'.repeat(301) })).rejects.toThrow(
      'Bluesky text exceeds 300 graphemes'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws for more than 4 images', async () => {
    await expect(
      publishBlueskyPost({
        ...base,
        imageUrls: ['a', 'b', 'c', 'd', 'e'].map((n) => `https://example.com/${n}.jpg`),
      })
    ).rejects.toThrow('Bluesky supports at most 4 images');
  });

  it('throws the exact error format when the session fails with 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, 'Invalid identifier or password'));
    await expect(publishBlueskyPost(base)).rejects.toThrow(
      'Bluesky session failed: 401 Invalid identifier or password'
    );
  });

  it('throws the exact error format when the image upload fails with 500', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(jsonOk(sessionBody))
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/png' }),
      } as never)
      .mockResolvedValueOnce(httpError(500, 'blob storage unavailable'));
    await expect(
      publishBlueskyPost({ ...base, imageUrls: ['https://example.com/pic.png'] })
    ).rejects.toThrow('Bluesky image upload failed: 500 blob storage unavailable');
  });

  it('throws the exact error format when createRecord fails with 400', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(jsonOk(sessionBody))
      .mockResolvedValueOnce(httpError(400, 'InvalidRequest: record too large'));
    await expect(publishBlueskyPost(base)).rejects.toThrow(
      'Bluesky post failed: 400 InvalidRequest: record too large'
    );
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new Error('fetch failed'));
    await expect(publishBlueskyPost(base)).rejects.toThrow('fetch failed');
  });
});

describe('verifyBlueskyCredentials', () => {
  it('returns the session including the JWT expiry', async () => {
    const fetchMock = vi.mocked(fetch);
    const payload = Buffer.from(JSON.stringify({ exp: 1893456000 })).toString('base64url');
    fetchMock.mockResolvedValueOnce(
      jsonOk({
        did: 'did:plc:test123',
        handle: 'alice.test',
        accessJwt: `header.${payload}.sig`,
        refreshJwt: 'test-refresh-jwt',
      })
    );
    const session = await verifyBlueskyCredentials('alice.test', 'test-app-password');
    expect(session.did).toBe('did:plc:test123');
    expect(session.handle).toBe('alice.test');
    expect(session.accessJwt).toBe(`header.${payload}.sig`);
    expect(session.refreshJwt).toBe('test-refresh-jwt');
    expect(session.expiresAt).toBe(new Date(1893456000 * 1000).toISOString());
    expect(fetchMock.mock.calls).toHaveLength(1);
  });

  it('throws the exact error format on a 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, 'Invalid identifier or password'));
    await expect(verifyBlueskyCredentials('alice.test', 'wrong')).rejects.toThrow(
      'Bluesky session failed: 401 Invalid identifier or password'
    );
  });
});
