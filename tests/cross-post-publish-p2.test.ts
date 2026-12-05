/**
 * P2 cross-post tests: YouTube fields, OAuth, resumable upload and
 * the per-user daily cap. fetch is mocked — no Google call leaves
 * this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  DEFAULT_YOUTUBE_CATEGORY_ID,
  MAX_YOUTUBE_DESCRIPTION_CHARS,
  MAX_YOUTUBE_TAGS_CHARS,
  MAX_YOUTUBE_TITLE_CHARS,
  YOUTUBE_DAILY_UPLOADS_PER_USER,
  buildYouTubeDescription,
  isShortsVideo,
  mimeTypeForVideoPath,
  validateYouTubeFields,
} from '../src/lib/publish/fields';
import {
  buildYouTubeOAuthUrl,
  exchangeYouTubeCodeForTokens,
  getYouTubeChannel,
  refreshYouTubeAccessToken,
} from '../src/lib/youtube/oauth';
import { countYouTubeUploadsToday, assertYouTubeDailyCap, uploadYouTubeVideo } from '../src/lib/youtube/publish';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

const validFields = {
  title: 'How to automate your DMs',
  description: 'A quick guide.',
  tags: ['tech', 'automation'],
  categoryId: '28',
  privacy: 'public',
};

describe('validateYouTubeFields', () => {
  it('accepts a valid set of fields', () => {
    expect(validateYouTubeFields(validFields)).toEqual({});
  });

  it('rejects a missing title', () => {
    expect(validateYouTubeFields({ ...validFields, title: '  ' }).title).toContain('required');
  });

  it(`rejects a title over ${MAX_YOUTUBE_TITLE_CHARS} chars`, () => {
    expect(validateYouTubeFields({ ...validFields, title: 'x'.repeat(101) }).title).toContain('100');
  });

  it(`rejects a description over ${MAX_YOUTUBE_DESCRIPTION_CHARS} chars`, () => {
    expect(validateYouTubeFields({ ...validFields, description: 'x'.repeat(5001) }).description).toContain('5000');
  });

  it(`rejects tags totalling over ${MAX_YOUTUBE_TAGS_CHARS} chars`, () => {
    expect(validateYouTubeFields({ ...validFields, tags: ['x'.repeat(501)] }).tags).toContain('500');
  });

  it('rejects an unknown category', () => {
    expect(validateYouTubeFields({ ...validFields, categoryId: '999' }).categoryId).toContain('category');
  });

  it('rejects an unknown privacy value', () => {
    expect(validateYouTubeFields({ ...validFields, privacy: 'everyone' }).privacy).toContain('public');
  });

  it('defaults to the Science & Technology category id', () => {
    expect(DEFAULT_YOUTUBE_CATEGORY_ID).toBe('28');
  });
});

describe('isShortsVideo', () => {
  it('is a Short when vertical and 60s or less', () => {
    expect(isShortsVideo({ width: 1080, height: 1920, durationSec: 45 })).toBe(true);
    expect(isShortsVideo({ width: 1080, height: 1920, durationSec: 60 })).toBe(true);
  });

  it('is not a Short when horizontal', () => {
    expect(isShortsVideo({ width: 1920, height: 1080, durationSec: 30 })).toBe(false);
  });

  it('is not a Short when longer than 60s', () => {
    expect(isShortsVideo({ width: 1080, height: 1920, durationSec: 61 })).toBe(false);
  });

  it('is not a Short when dimensions are unknown', () => {
    expect(isShortsVideo({ width: null, height: null, durationSec: 30 })).toBe(false);
  });
});

describe('buildYouTubeDescription', () => {
  it('appends #Shorts for Shorts', () => {
    expect(buildYouTubeDescription('A guide.', true)).toBe('A guide.\n\n#Shorts');
  });

  it('does not duplicate #Shorts', () => {
    expect(buildYouTubeDescription('A guide. #Shorts', true)).toBe('A guide. #Shorts');
  });

  it('leaves a long-form description alone', () => {
    expect(buildYouTubeDescription('A guide.', false)).toBe('A guide.');
  });
});

describe('mimeTypeForVideoPath', () => {
  it('maps common extensions', () => {
    expect(mimeTypeForVideoPath('a/b.mp4')).toBe('video/mp4');
    expect(mimeTypeForVideoPath('a/b.mov')).toBe('video/quicktime');
    expect(mimeTypeForVideoPath('a/b.webm')).toBe('video/webm');
    expect(mimeTypeForVideoPath('a/b.avi')).toBe('video/x-msvideo');
    expect(mimeTypeForVideoPath('a/b.unknown')).toBe('video/mp4');
  });
});

describe('YouTube OAuth', () => {
  it('builds a consent URL with offline access for the upload + readonly scopes', () => {
    const url = new URL(buildYouTubeOAuthUrl('cid', 'https://opendm.in/api/youtube/callback', 'state-1'));
    expect(url.hostname).toBe('accounts.google.com');
    expect(url.searchParams.get('client_id')).toBe('cid');
    expect(url.searchParams.get('scope')).toBe(
      'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'
    );
    expect(url.searchParams.get('access_type')).toBe('offline');
    expect(url.searchParams.get('prompt')).toBe('consent');
    expect(url.searchParams.get('redirect_uri')).toBe('https://opendm.in/api/youtube/callback');
    expect(url.searchParams.get('state')).toBe('state-1');
  });

  it('requests BOTH youtube.upload and youtube.readonly (2026-12-05: callback needs readonly for channels.list)', () => {
    const url = new URL(buildYouTubeOAuthUrl('cid', 'https://opendm.in/api/youtube/callback', 'state-1'));
    const scopes = url.searchParams.get('scope')?.split(' ') ?? [];
    expect(scopes).toContain('https://www.googleapis.com/auth/youtube.upload');
    expect(scopes).toContain('https://www.googleapis.com/auth/youtube.readonly');
  });

  it('exchanges a code for access + refresh tokens', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, token_type: 'Bearer' }),
    } as never);
    const tokens = await exchangeYouTubeCodeForTokens('code-1', 'cid', 'csecret', 'https://opendm.in/api/youtube/callback');
    expect(tokens.access_token).toBe('at');
    expect(tokens.refresh_token).toBe('rt');
    const [, init] = fetchMock.mock.calls[0]!;
    expect(String(init?.body)).toContain('grant_type=authorization_code');
    expect(String(init?.body)).toContain('code=code-1');
  });

  it('throws when the token exchange fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid_grant' } as never);
    await expect(exchangeYouTubeCodeForTokens('bad', 'cid', 'csecret', 'https://x/cb')).rejects.toThrow('400');
  });

  it('refreshes an access token from a refresh token', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'at-2', expires_in: 3600, token_type: 'Bearer' }),
    } as never);
    const out = await refreshYouTubeAccessToken('rt', 'cid', 'csecret');
    expect(out.accessToken).toBe('at-2');
    expect(out.expiresIn).toBe(3600);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(String(init?.body)).toContain('grant_type=refresh_token');
  });

  it('fetches the channel for the account card', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [{ id: 'UC123', snippet: { title: 'Tech Hacks AI', thumbnails: { default: { url: 'https://x/t.jpg' } } } }],
      }),
    } as never);
    const channel = await getYouTubeChannel('at');
    expect(channel).toEqual({ channelId: 'UC123', title: 'Tech Hacks AI', thumbnailUrl: 'https://x/t.jpg' });
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/youtube/v3/channels');
    expect(String(url)).toContain('mine=true');
  });

  it('throws when no channel exists', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ items: [] }) } as never);
    await expect(getYouTubeChannel('at')).rejects.toThrow('No YouTube channel');
  });
});

describe('uploadYouTubeVideo (resumable)', () => {
  const baseParams = {
    accessToken: 'at',
    videoUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u1/d1.mp4',
    fileSizeBytes: 12345,
    mimeType: 'video/mp4',
    title: 'How to automate your DMs',
    description: 'A guide.',
    tags: ['tech'],
    categoryId: '28',
    privacy: 'public' as const,
  };

  it('inits a session then PUTs the bytes, returning the video id', async () => {
    const fetchMock = vi.mocked(fetch);
    const videoStream = new ReadableStream();
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ Location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=abc' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, body: videoStream } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'yt-123' }) } as never);

    const result = await uploadYouTubeVideo(baseParams);
    expect(result).toEqual({ videoId: 'yt-123', videoUrl: 'https://www.youtube.com/watch?v=yt-123' });

    const [initUrl, init] = fetchMock.mock.calls[0]!;
    expect(String(initUrl)).toContain('uploadType=resumable');
    expect(String(initUrl)).toContain('part=snippet,status');
    const initHeaders = new Headers(init?.headers as HeadersInit);
    expect(initHeaders.get('X-Upload-Content-Length')).toBe('12345');
    expect(initHeaders.get('X-Upload-Content-Type')).toBe('video/mp4');
    const initBody = JSON.parse(String(init?.body));
    expect(initBody.snippet.title).toBe('How to automate your DMs');
    expect(initBody.snippet.categoryId).toBe('28');
    expect(initBody.status.privacyStatus).toBe('public');

    const [putUrl, put] = fetchMock.mock.calls[2]!;
    expect(putUrl).toBe('https://www.googleapis.com/upload/youtube/v3/videos?upload_id=abc');
    expect(put?.method).toBe('PUT');
  });

  it('throws when the init call fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'quotaExceeded' } as never);
    await expect(uploadYouTubeVideo(baseParams)).rejects.toThrow('403');
  });

  it('throws when the init returns no session URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, headers: new Headers() } as never);
    await expect(uploadYouTubeVideo(baseParams)).rejects.toThrow('no session URL');
  });

  it('throws when the PUT fails', async () => {
    const fetchMock = vi.mocked(fetch);
    const videoStream = new ReadableStream();
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ Location: 'https://www.googleapis.com/upload/session' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, body: videoStream } as never)
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'backendError' } as never);
    await expect(uploadYouTubeVideo(baseParams)).rejects.toThrow('500');
  });
});

describe('YouTube daily cap', () => {
  // Minimal fake db: drafts created today + targets counted.
  function fakeDb(draftIds: string[], targetCount: number) {
    return {
      from: (table: string) => ({
        select: (..._args: unknown[]) => ({
          eq: (..._args: unknown[]) => ({
            gte: async () => ({ data: draftIds.map((id) => ({ id })), error: null }),
            in: (..._args: unknown[]) => ({
              in: async () => ({ count: targetCount, error: null }),
            }),
          }),
        }),
      }),
    } as never;
  }

  it('counts 0 when the user has no drafts today', async () => {
    expect(await countYouTubeUploadsToday(fakeDb([], 0), 'user-1')).toBe(0);
  });

  it('counts published + pending targets from today’s drafts', async () => {
    expect(await countYouTubeUploadsToday(fakeDb(['d1', 'd2'], 2), 'user-1')).toBe(2);
  });

  it('throws when the cap is reached', async () => {
    expect(YOUTUBE_DAILY_UPLOADS_PER_USER).toBe(2);
    await expect(assertYouTubeDailyCap(fakeDb(['d1'], 2), 'user-1')).rejects.toThrow('daily limit');
  });

  it('passes when under the cap', async () => {
    await expect(assertYouTubeDailyCap(fakeDb(['d1'], 1), 'user-1')).resolves.toBeUndefined();
  });
});
