/**
 * P0 cross-post Publish tests: field validation, Facebook video
 * publish payload + status polling, and job enqueue.
 *
 * No Supabase, no Meta — fetch is stubbed, the queue db is a fake.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CROSS_POST_BUCKET,
  MAX_VIDEO_BYTES,
  buildFacebookDescription,
  crossPostPublicUrl,
  crossPostStoragePath,
  isDraftVideoExpired,
  normalizeHashtags,
  validateFacebookFields,
  validateVideoFile,
} from '../src/lib/publish/fields';
import {
  facebookVideoUrl,
  getFacebookVideoStatus,
  uploadFacebookVideo,
} from '../src/lib/facebook/publish';
import {
  AccountPausedMetaError,
  MetaApiError,
  MetaApiTimeoutError,
  NonRetryableMetaError,
} from '../src/lib/instagram/errors';
import { crossPostDedupeKey, enqueueCrossPostTarget } from '../src/lib/publish/queue';

describe('normalizeHashtags', () => {
  it('strips #, splits on commas/spaces, dedupes case-insensitively', () => {
    expect(normalizeHashtags('travel, #food  Tech, travel')).toEqual(['travel', 'food', 'Tech']);
  });

  it('drops non-word characters and empties', () => {
    expect(normalizeHashtags('#hello-world! , , #2026')).toEqual(['helloworld', '2026']);
  });

  it('caps at 30 tags', () => {
    const input = Array.from({ length: 40 }, (_, i) => `tag${i}`).join(' ');
    expect(normalizeHashtags(input)).toHaveLength(30);
  });

  it('returns [] for empty input', () => {
    expect(normalizeHashtags('')).toEqual([]);
    expect(normalizeHashtags(null)).toEqual([]);
    expect(normalizeHashtags(undefined)).toEqual([]);
  });
});

describe('buildFacebookDescription', () => {
  it('appends hashtags on a blank line', () => {
    expect(buildFacebookDescription('My video', ['travel', 'food'])).toBe('My video\n\n#travel #food');
  });

  it('returns only the tag line when the description is empty', () => {
    expect(buildFacebookDescription('  ', ['travel'])).toBe('#travel');
  });

  it('returns the description unchanged with no hashtags', () => {
    expect(buildFacebookDescription('My video', [])).toBe('My video');
  });
});

describe('validateVideoFile', () => {
  const base = { type: 'video/mp4', name: 'clip.mp4' };

  it('accepts a 50 MB mp4 exactly at the cap', () => {
    expect(validateVideoFile({ ...base, size: MAX_VIDEO_BYTES })).toBeNull();
  });

  it('rejects a file 1 byte over the 50 MB cap', () => {
    const err = validateVideoFile({ ...base, size: MAX_VIDEO_BYTES + 1 });
    expect(err).toMatch(/50 MB/);
  });

  it('rejects an empty file', () => {
    expect(validateVideoFile({ ...base, size: 0 })).toMatch(/empty/);
  });

  it('rejects a non-video type and extension', () => {
    expect(validateVideoFile({ size: 100, type: 'image/png', name: 'pic.png' })).toMatch(/MP4, MOV, WebM or AVI/);
  });

  it('accepts by extension when the browser reports an empty MIME type', () => {
    expect(validateVideoFile({ size: 100, type: '', name: 'clip.mov' })).toBeNull();
  });
});

describe('validateFacebookFields', () => {
  it('requires a title', () => {
    expect(validateFacebookFields({ title: '  ', description: '', hashtags: [] }).title).toBeDefined();
  });

  it('rejects a title over 255 chars', () => {
    expect(validateFacebookFields({ title: 'x'.repeat(256), description: '', hashtags: [] }).title).toMatch(/255/);
  });

  it('rejects a description over 63206 chars', () => {
    expect(
      validateFacebookFields({ title: 'ok', description: 'x'.repeat(63207), hashtags: [] }).description
    ).toMatch(/63206/);
  });

  it('passes a valid set', () => {
    expect(validateFacebookFields({ title: 'ok', description: 'd', hashtags: ['a'] })).toEqual({});
  });
});

describe('storage paths', () => {
  it('builds an owner-scoped path with a sanitized filename', () => {
    expect(crossPostStoragePath('user-1', 'draft-1', 'My Clip (final).mp4')).toBe(
      'user-1/draft-1/My_Clip__final_.mp4'
    );
  });

  it('falls back to video.mp4 for an empty name', () => {
    expect(crossPostStoragePath('u', 'd', '')).toBe('u/d/video.mp4');
  });

  it('builds the public URL from NEXT_PUBLIC_SUPABASE_URL', () => {
    process.env['NEXT_PUBLIC_SUPABASE_URL'] = 'https://example.supabase.co';
    expect(crossPostPublicUrl('user-1/draft-1/clip.mp4')).toBe(
      `https://example.supabase.co/storage/v1/object/public/${CROSS_POST_BUCKET}/user-1/draft-1/clip.mp4`
    );
  });

  it('throws when the Supabase URL is not configured', () => {
    delete process.env['NEXT_PUBLIC_SUPABASE_URL'];
    expect(() => crossPostPublicUrl('u/d/c.mp4')).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    process.env['NEXT_PUBLIC_SUPABASE_URL'] = 'https://example.supabase.co';
  });

  it('isDraftVideoExpired honours delete_after', () => {
    expect(isDraftVideoExpired(new Date(Date.now() - 1000).toISOString())).toBe(true);
    expect(isDraftVideoExpired(new Date(Date.now() + 1000).toISOString())).toBe(false);
    expect(isDraftVideoExpired(null)).toBe(false);
  });
});

// ── Facebook publish (fetch stubbed) ─────────────────────────────────────

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return { ok, status, json: async () => body } as Response;
}

describe('uploadFacebookVideo', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POSTs file_url + title + description to /{page-id}/videos and returns the video id', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: '123456789' }));
    const result = await uploadFacebookVideo('999', 'tok', {
      fileUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u/d/c.mp4',
      title: 'My title',
      description: 'Desc\n\n#travel',
    });
    expect(result).toEqual({ videoId: '123456789' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v23.0/999/videos?access_token=tok');
    expect(init.method).toBe('POST');
    const body = JSON.parse(String(init.body));
    expect(body).toEqual({
      file_url: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u/d/c.mp4',
      title: 'My title',
      description: 'Desc\n\n#travel',
    });
  });

  it('truncates title to 255 and description to 63206 before sending', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: '1' }));
    await uploadFacebookVideo('999', 'tok', {
      fileUrl: 'https://x/y.mp4',
      title: 't'.repeat(300),
      description: 'd'.repeat(70000),
    });
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1].body));
    expect(body.title).toHaveLength(255);
    expect(body.description).toHaveLength(63206);
  });

  it('maps Meta code 190 to NonRetryableMetaError (bad token — never retry)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: 'Invalid OAuth access token', code: 190, type: 'OAuthException' } }, false, 400)
    );
    await expect(
      uploadFacebookVideo('999', 'tok', { fileUrl: 'https://x/y.mp4', title: 't', description: '' })
    ).rejects.toBeInstanceOf(NonRetryableMetaError);
  });

  it('maps Meta code 368 to AccountPausedMetaError (policy block)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: 'Temporarily blocked', code: 368, type: 'OAuthException' } }, false, 400)
    );
    await expect(
      uploadFacebookVideo('999', 'tok', { fileUrl: 'https://x/y.mp4', title: 't', description: '' })
    ).rejects.toBeInstanceOf(AccountPausedMetaError);
  });

  it('maps a rate-limit code to a plain retryable MetaApiError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: 'Rate limit', code: 4, type: 'OAuthException' } }, false, 429)
    );
    const err = await uploadFacebookVideo('999', 'tok', {
      fileUrl: 'https://x/y.mp4',
      title: 't',
      description: '',
    }).catch((e) => e);
    expect(err).toBeInstanceOf(MetaApiError);
    expect(err).not.toBeInstanceOf(NonRetryableMetaError);
    expect(err).not.toBeInstanceOf(AccountPausedMetaError);
  });

  it('maps an abort to MetaApiTimeoutError (transient)', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    fetchMock.mockRejectedValue(abortError);
    await expect(
      uploadFacebookVideo('999', 'tok', { fileUrl: 'https://x/y.mp4', title: 't', description: '' })
    ).rejects.toBeInstanceOf(MetaApiTimeoutError);
  });
});

describe('getFacebookVideoStatus', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns ready + permalink when Meta says ready', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: { video_status: 'ready' }, permalink_url: 'https://www.facebook.com/123/posts/456' })
    );
    await expect(getFacebookVideoStatus('123', 'tok')).resolves.toEqual({
      status: 'ready',
      permalinkUrl: 'https://www.facebook.com/123/posts/456',
    });
  });

  it('returns processing while Meta is still transcoding', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: { video_status: 'processing' } }));
    await expect(getFacebookVideoStatus('123', 'tok')).resolves.toEqual({
      status: 'processing',
      permalinkUrl: null,
    });
  });

  it('returns error when Meta failed the transcode', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: { video_status: 'error' } }));
    await expect(getFacebookVideoStatus('123', 'tok')).resolves.toMatchObject({ status: 'error' });
  });

  it('falls back to the video URL helper when no permalink is returned', () => {
    expect(facebookVideoUrl('123')).toBe('https://www.facebook.com/123');
  });
});

// ── Job enqueue (fake db) ────────────────────────────────────────────────

function fakeInsertDb(result: { data: unknown; error: unknown }): SupabaseClient {
  return {
    from: () => ({
      insert: () => ({
        select: () => ({ maybeSingle: async () => result }),
      }),
    }),
  } as unknown as SupabaseClient;
}

describe('enqueueCrossPostTarget', () => {
  it('builds the cross_post dedupe key and payload, returns the job id', async () => {
    const db = fakeInsertDb({ data: { id: 'job-1' }, error: null });
    const jobId = await enqueueCrossPostTarget(
      db,
      { id: 'target-1', draft_id: 'draft-1', attempts: 0 },
      'ws-1'
    );
    expect(jobId).toBe('job-1');
    expect(crossPostDedupeKey('target-1', 0)).toBe('cross-post:target-1:0');
    expect(crossPostDedupeKey('target-1', 1)).toBe('cross-post:target-1:1');
  });

  it('returns null on a duplicate dedupe key (23505) instead of throwing', async () => {
    const db = fakeInsertDb({ data: null, error: { code: '23505', message: 'duplicate key' } });
    await expect(
      enqueueCrossPostTarget(db, { id: 'target-1', draft_id: 'draft-1', attempts: 0 }, null)
    ).resolves.toBeNull();
  });

  it('returns null on a real insert error', async () => {
    const db = fakeInsertDb({ data: null, error: { code: '42501', message: 'permission denied' } });
    await expect(
      enqueueCrossPostTarget(db, { id: 'target-1', draft_id: 'draft-1', attempts: 0 }, null)
    ).resolves.toBeNull();
  });
});
