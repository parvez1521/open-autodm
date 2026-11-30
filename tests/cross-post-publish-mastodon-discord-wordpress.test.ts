/**
 * Cross-post tests: Mastodon + Discord + WordPress publishers. fetch is
 * mocked — no platform call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { publishMastodonPost, verifyMastodonCredentials } from '../src/lib/mastodon/publish';
import { publishDiscordPost, verifyDiscordWebhook } from '../src/lib/discord/publish';
import {
  plainTextToWordPressHtml,
  publishWordPressPost,
  verifyWordPressCredentials,
} from '../src/lib/wordpress/publish';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

function jsonOk(body: unknown): never {
  return { ok: true, json: async () => body } as never;
}

function httpError(status: number, body: string): never {
  return { ok: false, status, text: async () => body } as never;
}

const WEBHOOK_URL = 'https://discord.com/api/webhooks/111222333/test-token-abc';

describe('publishMastodonPost', () => {
  const base = {
    instanceUrl: 'https://mastodon.social',
    accessToken: 'test-token',
    text: 'Hello Mastodon',
  };

  it('posts a text-only status', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      jsonOk({ id: '112233', url: 'https://mastodon.social/@alice/112233' })
    );
    const result = await publishMastodonPost(base);
    expect(result).toEqual({ statusId: '112233', postUrl: 'https://mastodon.social/@alice/112233' });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://mastodon.social/api/v1/statuses');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers as HeadersInit).get('Authorization')).toBe('Bearer test-token');
    expect(JSON.parse(String(init?.body))).toEqual({ status: 'Hello Mastodon' });
  });

  it('strips a trailing slash from the instance URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '1', url: 'https://example.social/@a/1' }));
    await publishMastodonPost({ ...base, instanceUrl: 'https://example.social/' });
    expect(String(fetchMock.mock.calls[0]![0])).toBe('https://example.social/api/v1/statuses');
  });

  it('passes visibility and spoiler text through', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '2', url: 'https://mastodon.social/@alice/2' }));
    await publishMastodonPost({ ...base, visibility: 'unlisted', spoilerText: 'spoiler' });
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      status: 'Hello Mastodon',
      visibility: 'unlisted',
      spoiler_text: 'spoiler',
    });
  });

  it('uploads media first, then posts with the media ids', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/jpeg' }),
      } as never)
      .mockResolvedValueOnce(jsonOk({ id: 'media-1', url: 'https://mastodon.social/media/pic.jpg' }))
      .mockResolvedValueOnce(jsonOk({ id: '3', url: 'https://mastodon.social/@alice/3' }));

    const result = await publishMastodonPost({
      ...base,
      mediaUrls: ['https://example.com/pic.jpg'],
      mediaAltText: 'A photo',
    });
    expect(result.statusId).toBe('3');

    const [mediaUrl, mediaInit] = fetchMock.mock.calls[1]!;
    expect(String(mediaUrl)).toBe('https://mastodon.social/api/v2/media');
    expect(mediaInit?.method).toBe('POST');
    expect(mediaInit?.body).toBeInstanceOf(FormData);

    const [, statusInit] = fetchMock.mock.calls[2]!;
    expect(JSON.parse(String(statusInit?.body))).toEqual({
      status: 'Hello Mastodon',
      media_ids: ['media-1'],
    });
  });

  it('polls GET /api/v1/media/:id after a 202 video upload until the URL appears', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'video/mp4' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, status: 202, json: async () => ({ id: 'media-9', url: null }) } as never)
      .mockResolvedValueOnce(jsonOk({ id: 'media-9', url: null }))
      .mockResolvedValueOnce(jsonOk({ id: 'media-9', url: 'https://mastodon.social/media/clip.mp4' }))
      .mockResolvedValueOnce(jsonOk({ id: '4', url: 'https://mastodon.social/@alice/4' }));
    const result = await publishMastodonPost({ ...base, mediaUrls: ['https://example.com/clip.mp4'] });
    expect(result.statusId).toBe('4');
    const pollUrls = fetchMock.mock.calls
      .map((c) => String(c[0]))
      .filter((u) => u.includes('/api/v1/media/media-9'));
    expect(pollUrls).toHaveLength(2);
    const [, statusInit] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]!;
    expect(JSON.parse(String(statusInit?.body)).media_ids).toEqual(['media-9']);
  });

  it('throws for a non-https instance URL', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(publishMastodonPost({ ...base, instanceUrl: 'http://mastodon.social' })).rejects.toThrow(
      'Mastodon instance URL must use https'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws for text over 500 chars', async () => {
    await expect(publishMastodonPost({ ...base, text: 'x'.repeat(501) })).rejects.toThrow(
      'Mastodon text exceeds 500 characters'
    );
  });

  it('throws the exact error format when the status post fails with 422', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(422, '{"error":"Validation failed"}'));
    await expect(publishMastodonPost(base)).rejects.toThrow(
      'Mastodon post failed: 422 {"error":"Validation failed"}'
    );
  });

  it('throws the exact error format when the media upload fails with 500', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/jpeg' }),
      } as never)
      .mockResolvedValueOnce(httpError(500, 'storage error'));
    await expect(publishMastodonPost({ ...base, mediaUrls: ['https://example.com/pic.jpg'] })).rejects.toThrow(
      'Mastodon media upload failed: 500 storage error'
    );
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new Error('fetch failed'));
    await expect(publishMastodonPost(base)).rejects.toThrow('fetch failed');
  });
});

describe('verifyMastodonCredentials', () => {
  it('returns the account id and username', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '109', username: 'alice' }));
    await expect(verifyMastodonCredentials('https://mastodon.social', 'test-token')).resolves.toEqual({
      id: '109',
      username: 'alice',
    });
    expect(String(fetchMock.mock.calls[0]![0])).toBe(
      'https://mastodon.social/api/v1/accounts/verify_credentials'
    );
  });

  it('throws the exact error format on a 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, 'The access token is invalid'));
    await expect(verifyMastodonCredentials('https://mastodon.social', 'bad')).rejects.toThrow(
      'Mastodon verify failed: 401 The access token is invalid'
    );
  });
});

describe('publishDiscordPost', () => {
  const base = { webhookUrl: WEBHOOK_URL, text: 'Hello Discord' };

  it('posts with ?wait=true and builds the message URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '999888777', channel_id: '555444333' }));
    const result = await publishDiscordPost(base);
    expect(result).toEqual({
      messageId: '999888777',
      postUrl: 'https://discord.com/channels/@me/555444333/999888777',
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(`${WEBHOOK_URL}?wait=true`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ content: 'Hello Discord', username: 'OpenDM' });
  });

  it('uses a custom username when given', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '1', channel_id: '2' }));
    await publishDiscordPost({ ...base, username: 'OpenDM Bot' });
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body)).username).toBe('OpenDM Bot');
  });

  it('sends an image as an embed', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '1', channel_id: '2' }));
    await publishDiscordPost({ ...base, mediaUrl: 'https://example.com/pic.jpg', mediaKind: 'image' });
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      content: 'Hello Discord',
      username: 'OpenDM',
      embeds: [{ image: { url: 'https://example.com/pic.jpg' } }],
    });
  });

  it('appends a video URL to the content instead of embedding it', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '1', channel_id: '2' }));
    await publishDiscordPost({ ...base, mediaUrl: 'https://example.com/clip.mp4', mediaKind: 'video' });
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body));
    expect(body.content).toBe('Hello Discord\nhttps://example.com/clip.mp4');
    expect(body.embeds).toBeUndefined();
  });

  it('returns a null post URL when the response has no channel id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '1' }));
    const result = await publishDiscordPost(base);
    expect(result).toEqual({ messageId: '1', postUrl: null });
  });

  it('rejects a webhook URL on the wrong host', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(
      publishDiscordPost({ ...base, webhookUrl: 'https://example.com/api/webhooks/1/token' })
    ).rejects.toThrow('Discord webhook URL must point to discord.com');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a webhook URL with the wrong path', async () => {
    await expect(
      publishDiscordPost({ ...base, webhookUrl: 'https://discord.com/api/channels/1/messages' })
    ).rejects.toThrow('Discord webhook URL must have the form /api/webhooks/{id}/{token}');
  });

  it('rejects a non-https webhook URL', async () => {
    await expect(
      publishDiscordPost({ ...base, webhookUrl: 'http://discord.com/api/webhooks/1/token' })
    ).rejects.toThrow('Discord webhook URL must use https');
  });

  it('throws for text over 2000 chars', async () => {
    await expect(publishDiscordPost({ ...base, text: 'x'.repeat(2001) })).rejects.toThrow(
      'Discord text exceeds 2000 characters'
    );
  });

  it('throws the exact error format on a 404', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(404, '{"message": "Unknown Webhook"}'));
    await expect(publishDiscordPost(base)).rejects.toThrow(
      'Discord post failed: 404 {"message": "Unknown Webhook"}'
    );
  });

  it('throws the exact error format on a 500', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(500, 'Internal Server Error'));
    await expect(publishDiscordPost(base)).rejects.toThrow('Discord post failed: 500 Internal Server Error');
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new Error('fetch failed'));
    await expect(publishDiscordPost(base)).rejects.toThrow('fetch failed');
  });
});

describe('verifyDiscordWebhook', () => {
  it('returns the webhook id, name and channel id from a GET', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: '111222333', name: 'OpenDM', channel_id: '555444333' }));
    await expect(verifyDiscordWebhook(WEBHOOK_URL)).resolves.toEqual({
      id: '111222333',
      name: 'OpenDM',
      channelId: '555444333',
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(WEBHOOK_URL);
    expect(init?.method).toBe('GET');
  });

  it('rejects a bad webhook URL before any fetch', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(verifyDiscordWebhook('https://example.com/hook')).rejects.toThrow(
      'Discord webhook URL must point to discord.com'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws the exact error format on a 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, '{"message": "401: Unauthorized"}'));
    await expect(verifyDiscordWebhook(WEBHOOK_URL)).rejects.toThrow(
      'Discord verify failed: 401 {"message": "401: Unauthorized"}'
    );
  });
});

describe('plainTextToWordPressHtml', () => {
  it('escapes HTML and wraps paragraphs in <p>', () => {
    expect(plainTextToWordPressHtml('Hello <b>world</b> & friends\n\nSecond para')).toBe(
      '<p>Hello &lt;b&gt;world&lt;/b&gt; &amp; friends</p>\n<p>Second para</p>'
    );
  });

  it('turns single newlines into line breaks inside a paragraph', () => {
    expect(plainTextToWordPressHtml('Line one\nLine two')).toBe('<p>Line one<br />Line two</p>');
  });
});

describe('publishWordPressPost', () => {
  const base = {
    siteUrl: 'https://example.com',
    username: 'editor',
    appPassword: 'abcd efgh ijkl mnop',
    title: 'My post',
    content: 'Hello world',
  };
  const expectedAuth = `Basic ${Buffer.from('editor:abcdefghijklmnop').toString('base64')}`;

  it('creates a post with Basic auth and <p>-wrapped content', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 55, link: 'https://example.com/my-post/' }));
    const result = await publishWordPressPost(base);
    expect(result).toEqual({ postId: 55, postUrl: 'https://example.com/my-post/' });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.com/wp-json/wp/v2/posts');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers as HeadersInit).get('Authorization')).toBe(expectedAuth);
    expect(JSON.parse(String(init?.body))).toEqual({
      title: 'My post',
      content: '<p>Hello world</p>',
      status: 'publish',
    });
  });

  it('strips spaces from the app password in the auth header', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 1, link: 'https://example.com/1/' }));
    await publishWordPressPost(base);
    const headers = new Headers(fetchMock.mock.calls[0]![1]?.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe(expectedAuth);
  });

  it('uploads media first and sets it as featured_media', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/jpeg' }),
      } as never)
      .mockResolvedValueOnce(jsonOk({ id: 77 }))
      .mockResolvedValueOnce(jsonOk({ id: 56, link: 'https://example.com/with-image/' }));

    const result = await publishWordPressPost({ ...base, mediaUrl: 'https://example.com/pic.jpg' });
    expect(result).toEqual({ postId: 56, postUrl: 'https://example.com/with-image/' });

    const [mediaUrl, mediaInit] = fetchMock.mock.calls[1]!;
    expect(String(mediaUrl)).toBe('https://example.com/wp-json/wp/v2/media');
    const mediaHeaders = new Headers(mediaInit?.headers as HeadersInit);
    expect(mediaHeaders.get('Authorization')).toBe(expectedAuth);
    expect(mediaHeaders.get('Content-Type')).toBe('image/jpeg');
    expect(mediaHeaders.get('Content-Disposition')).toBe('attachment; filename=pic.jpg');

    const [, postInit] = fetchMock.mock.calls[2]!;
    expect(JSON.parse(String(postInit?.body)).featured_media).toBe(77);
  });

  it('passes status, categories and tags through', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 1, link: 'https://example.com/1/' }));
    await publishWordPressPost({ ...base, status: 'draft', categories: [3], tags: ['news'] });
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body));
    expect(body.status).toBe('draft');
    expect(body.categories).toEqual([3]);
    expect(body.tags).toEqual(['news']);
  });

  it('strips a trailing slash from the site URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 1, link: 'https://example.com/1/' }));
    await publishWordPressPost({ ...base, siteUrl: 'https://example.com/' });
    expect(String(fetchMock.mock.calls[0]![0])).toBe('https://example.com/wp-json/wp/v2/posts');
  });

  it('rejects a non-https site URL', async () => {
    const fetchMock = vi.mocked(fetch);
    await expect(publishWordPressPost({ ...base, siteUrl: 'http://example.com' })).rejects.toThrow(
      'WordPress site URL must use https'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('allows http for localhost', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 1, link: 'http://localhost/1/' }));
    await publishWordPressPost({ ...base, siteUrl: 'http://localhost' });
    expect(String(fetchMock.mock.calls[0]![0])).toBe('http://localhost/wp-json/wp/v2/posts');
  });

  it('throws for a missing title', async () => {
    await expect(publishWordPressPost({ ...base, title: '   ' })).rejects.toThrow(
      'WordPress post failed: missing title'
    );
  });

  it('throws for a title over 200 chars', async () => {
    await expect(publishWordPressPost({ ...base, title: 'x'.repeat(201) })).rejects.toThrow(
      'WordPress title exceeds 200 characters'
    );
  });

  it('throws for missing content', async () => {
    await expect(publishWordPressPost({ ...base, content: '  ' })).rejects.toThrow(
      'WordPress post failed: missing content'
    );
  });

  it('throws the exact error format when the post fails with 403', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(403, '{"code":"rest_forbidden"}'));
    await expect(publishWordPressPost(base)).rejects.toThrow(
      'WordPress post failed: 403 {"code":"rest_forbidden"}'
    );
  });

  it('throws the exact error format when the media upload fails with 500', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'image/jpeg' }),
      } as never)
      .mockResolvedValueOnce(httpError(500, 'upload failed'));
    await expect(publishWordPressPost({ ...base, mediaUrl: 'https://example.com/pic.jpg' })).rejects.toThrow(
      'WordPress media upload failed: 500 upload failed'
    );
  });

  it('throws on a network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new Error('fetch failed'));
    await expect(publishWordPressPost(base)).rejects.toThrow('fetch failed');
  });
});

describe('verifyWordPressCredentials', () => {
  it('returns the user id and name from /users/me', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(jsonOk({ id: 2, name: 'Editor' }));
    await expect(
      verifyWordPressCredentials('https://example.com', 'editor', 'abcd efgh')
    ).resolves.toEqual({ id: 2, name: 'Editor' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://example.com/wp-json/wp/v2/users/me');
    expect(new Headers(init?.headers as HeadersInit).get('Authorization')).toBe(
      `Basic ${Buffer.from('editor:abcdefgh').toString('base64')}`
    );
  });

  it('throws the exact error format on a 401', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(httpError(401, '{"code":"rest_not_logged_in"}'));
    await expect(verifyWordPressCredentials('https://example.com', 'editor', 'bad')).rejects.toThrow(
      'WordPress verify failed: 401 {"code":"rest_not_logged_in"}'
    );
  });
});
