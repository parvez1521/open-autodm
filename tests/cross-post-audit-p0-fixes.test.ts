/**
 * Audit-fix tests (2026-12-01): P0-1 OAuth ownership, P0-2 legacy
 * scheduling, P0-3 stranded-target recovery, P0-4 Pinterest scope,
 * P0-5 Pinterest video flow, P0-6 TikTok creator_info, P0-7 draft
 * edit / reschedule / cancel. No network, no real Supabase.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { FakeSupabase } from './helpers/fakeSupabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PINTEREST_SCOPES } from '../src/lib/pinterest/oauth';
import { publishPinterestPin } from '../src/lib/pinterest/publish';
import { getTikTokCreatorInfo, initTikTokVideoPublish } from '../src/lib/tiktok/publish';
import { isSocialAccountOwnedByAnotherUser } from '../src/lib/publish/socialAccountOwnership';

const fake = new FakeSupabase();
const CALLER_ID = 'caller-user-id';

// ── Mocks shared by the route tests below ──────────────────────────────
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));
vi.mock('@/lib/debugLog', () => ({ debugLog: vi.fn() }));
vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: vi.fn(async () => ({ id: CALLER_ID })),
  unauthorized: () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }),
}));
vi.mock('@/lib/env', () => ({
  getAppUrl: () => 'https://app.opendm.in',
  getEnv: () => ({
    TOKEN_ENCRYPTION_KEY: 'ab'.repeat(32),
    TIKTOK_CLIENT_KEY: 'tt-key',
    TIKTOK_CLIENT_SECRET: 'tt-secret',
  }),
}));
vi.mock('@/lib/instagram/oauth', () => ({
  verifyOAuthState: vi.fn(async () => ({ userId: CALLER_ID })),
}));
vi.mock('@/lib/tiktok/oauth', () => ({
  TIKTOK_SCOPES: 'user.info.basic,video.upload,video.publish',
  exchangeTikTokCodeForTokens: async () => ({
    access_token: 'tt-access',
    refresh_token: 'tt-refresh',
    expires_in: 86400,
    open_id: 'tt-open-1',
  }),
  getTikTokUserInfo: async () => ({
    openId: 'tt-open-1',
    displayName: 'Creator',
    avatarUrl: null,
  }),
}));
vi.mock('@/lib/facebook/routeHelpers', () => ({
  getFacebookPageForRequest: vi.fn(async () => ({
    ok: true,
    page: { id: 'page-1', workspace_id: null },
    workspaceId: null,
  })),
}));
vi.mock('@/lib/tenancy/workspaceFlags', () => ({
  readWorkspaceFlags: () => ({ workspaceRuntimeEnabled: false }),
}));

import { createServiceClient } from '@/lib/supabase/service';
import { GET as tiktokCallbackGET } from '@/app/api/tiktok/callback/route';
import { POST as publishPOST } from '@/app/api/publish/route';
import { PATCH as draftPATCH, DELETE as draftDELETE } from '@/app/api/publish/[draftId]/route';
import { failCrossPostTargetOnExhaustion } from '@/lib/publish/processCrossPostJob';

beforeEach(() => {
  fake.calls.length = 0;
  for (const table of ['social_accounts', 'cross_post_drafts', 'cross_post_targets', 'cross_post_attempts', 'job_queue', 'facebook_pages']) {
    fake.replaceRows(table, []);
  }
  vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
  // P1-7: the publish route stats the object in Storage — the fake has
  // no storage client, so stub one that returns the uploaded file.
  (fake as unknown as Record<string, unknown>)['storage'] = {
    from: () => ({
      list: async (_folder: string, opts: { search?: string }) => ({
        data: [{ name: opts.search, metadata: { size: 1000, mimetype: 'video/mp4' } }],
        error: null,
      }),
    }),
  };
  process.env['NEXT_PUBLIC_SUPABASE_URL'] = 'https://example.supabase.co';
});

afterEach(() => {
  vi.restoreAllMocks();
});

function location(res: Response): string {
  return res.headers.get('location') ?? '';
}

// ── P0-1 ───────────────────────────────────────────────────────────────
describe('P0-1 OAuth callback ownership guard', () => {
  it('helper: foreign-owned row is owned by another user', async () => {
    fake.seed('social_accounts', [
      { id: 'row-1', user_id: 'someone-else', platform: 'tiktok', platform_user_id: 'tt-open-1' },
    ]);
    await expect(
      isSocialAccountOwnedByAnotherUser(fake as unknown as SupabaseClient, 'tiktok', 'tt-open-1', CALLER_ID)
    ).resolves.toBe(true);
  });

  it('helper: own row and missing row are not owned by another user', async () => {
    fake.seed('social_accounts', [
      { id: 'row-1', user_id: CALLER_ID, platform: 'tiktok', platform_user_id: 'tt-open-1' },
    ]);
    await expect(
      isSocialAccountOwnedByAnotherUser(fake as unknown as SupabaseClient, 'tiktok', 'tt-open-1', CALLER_ID)
    ).resolves.toBe(false);
    await expect(
      isSocialAccountOwnedByAnotherUser(fake as unknown as SupabaseClient, 'tiktok', 'tt-open-2', CALLER_ID)
    ).resolves.toBe(false);
  });

  it('TikTok callback rejects a foreign-owned account with already_connected and zero writes', async () => {
    fake.seed('social_accounts', [
      { id: 'row-foreign', user_id: 'someone-else', platform: 'tiktok', platform_user_id: 'tt-open-1' },
    ]);
    const res = await tiktokCallbackGET(
      new Request('https://app.opendm.in/api/tiktok/callback?code=auth-code&state=state-jwt')
    );
    expect(res.status).toBe(302);
    expect(location(res)).toContain('tiktok_error=already_connected');
    expect(fake.callsFor('social_accounts', 'upsert')).toHaveLength(0);
    expect(fake.callsFor('social_accounts', 'insert')).toHaveLength(0);
    expect(fake.callsFor('social_accounts', 'update')).toHaveLength(0);
    expect(fake.rows('social_accounts')[0]!['user_id']).toBe('someone-else');
  });

  it('TikTok callback connects a first-time account for the caller', async () => {
    const res = await tiktokCallbackGET(
      new Request('https://app.opendm.in/api/tiktok/callback?code=auth-code&state=state-jwt')
    );
    expect(res.status).toBe(302);
    expect(location(res)).toContain('tiktok_connected=true');
    expect(fake.rows('social_accounts')).toHaveLength(1);
    expect(fake.rows('social_accounts')[0]!['user_id']).toBe(CALLER_ID);
  });
});

// ── P0-2 ───────────────────────────────────────────────────────────────
describe('P0-2 legacy Facebook path keeps the schedule', () => {
  it('a scheduled legacy post is status scheduled with scheduled_at and a deferred job', async () => {
    const scheduledAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const res = await publishPOST(
      new Request('https://app.opendm.in/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Legacy scheduled',
          description: 'desc',
          hashtags: ['travel'],
          facebookPageId: 'page-1',
          storagePath: `${CALLER_ID}/clip.mp4`,
          fileSizeBytes: 1000,
          scheduledAt,
        }),
      })
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { draft: Record<string, unknown> };
    expect(body.draft['status']).toBe('scheduled');
    expect(body.draft['scheduled_at']).toBe(scheduledAt);
    const jobs = fake.rows('job_queue');
    expect(jobs).toHaveLength(1);
    expect(new Date(jobs[0]!['run_after'] as string).getTime()).toBe(new Date(scheduledAt).getTime());
  });

  it('an unscheduled legacy post still publishes immediately', async () => {
    const res = await publishPOST(
      new Request('https://app.opendm.in/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Legacy now',
          description: 'desc',
          facebookPageId: 'page-1',
          storagePath: `${CALLER_ID}/clip.mp4`,
          fileSizeBytes: 1000,
        }),
      })
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { draft: Record<string, unknown> };
    expect(body.draft['status']).toBe('publishing');
    expect(body.draft['scheduled_at']).toBeNull();
  });
});

// ── P0-3 ───────────────────────────────────────────────────────────────
describe('P0-3 exhausted job fails the stranded target', () => {
  it('marks the processing target failed, logs the attempt, rolls the draft up', async () => {
    fake.seed('cross_post_drafts', [
      { id: 'draft-1', user_id: CALLER_ID, status: 'publishing', title: 'T' },
    ]);
    fake.seed('cross_post_targets', [
      { id: 'target-1', draft_id: 'draft-1', platform: 'tiktok', status: 'processing', attempts: 2 },
      { id: 'target-2', draft_id: 'draft-1', platform: 'threads', status: 'published', attempts: 0 },
    ]);
    await failCrossPostTargetOnExhaustion(fake as unknown as SupabaseClient, {
      kind: 'cross_post',
      targetId: 'target-1',
      draftId: 'draft-1',
    } as never, 'network timeout');
    const target = fake.rows('cross_post_targets').find((r) => r['id'] === 'target-1')!;
    expect(target['status']).toBe('failed');
    expect(String(target['error_message'])).toContain('network timeout');
    expect(fake.rows('cross_post_attempts')).toHaveLength(1);
    expect(fake.rows('cross_post_attempts')[0]!['outcome']).toBe('failed');
    const draft = fake.rows('cross_post_drafts')[0]!;
    expect(draft['status']).toBe('partial');
  });

  it('leaves an already-terminal target alone', async () => {
    fake.seed('cross_post_drafts', [{ id: 'draft-1', user_id: CALLER_ID, status: 'failed', title: 'T' }]);
    fake.seed('cross_post_targets', [
      { id: 'target-1', draft_id: 'draft-1', platform: 'tiktok', status: 'failed', attempts: 2, error_message: 'old' },
    ]);
    await failCrossPostTargetOnExhaustion(fake as unknown as SupabaseClient, {
      kind: 'cross_post',
      targetId: 'target-1',
      draftId: 'draft-1',
    } as never, 'network timeout');
    expect(fake.rows('cross_post_targets')[0]!['error_message']).toBe('old');
    expect(fake.rows('cross_post_attempts')).toHaveLength(0);
  });
});

// ── P0-4 ───────────────────────────────────────────────────────────────
describe('P0-4 Pinterest scopes', () => {
  it('includes user_accounts:read for the callback user_account call', () => {
    expect(PINTEREST_SCOPES.split(',')).toContain('user_accounts:read');
  });
});

// ── P0-5 ───────────────────────────────────────────────────────────────
describe('P0-5 Pinterest video pins use the /v5/media flow', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  const videoParams = {
    accessToken: 'pin-at',
    boardId: 'board-123',
    mediaUrl: 'https://example.com/clip.mp4',
    mediaKind: 'video' as const,
    title: 'Clip',
    description: 'A clip.',
  };

  it('registers, uploads to S3, polls, then pins with source_type video_id', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          media_id: 'media-1',
          upload_url: 'https://s3.example/upload',
          upload_parameters: { key: 'k', policy: 'p' },
        }),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'video/mp4' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, text: async () => '' } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'succeeded' }) } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: '987654321' }) } as never);
    const result = await publishPinterestPin(videoParams);
    expect(result).toEqual({ pinId: '987654321', postUrl: 'https://www.pinterest.com/pin/987654321/' });
    expect(String(fetchMock.mock.calls[0]![0])).toBe('https://api.pinterest.com/v5/media/register');
    expect(String(fetchMock.mock.calls[1]![0])).toBe('https://example.com/clip.mp4');
    expect(String(fetchMock.mock.calls[2]![0])).toBe('https://s3.example/upload');
    expect(String(fetchMock.mock.calls[3]![0])).toBe('https://api.pinterest.com/v5/media/media-1');
    const pinBody = JSON.parse(String(fetchMock.mock.calls[4]![1]?.body));
    expect(pinBody.media_source).toEqual({ source_type: 'video_id', media_id: 'media-1' });
    expect(JSON.stringify(pinBody)).not.toContain('video_url');
  });

  it('fails terminally when video processing fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          media_id: 'media-1',
          upload_url: 'https://s3.example/upload',
          upload_parameters: {},
        }),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
        headers: new Headers({ 'content-type': 'video/mp4' }),
      } as never)
      .mockResolvedValueOnce({ ok: true, text: async () => '' } as never)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'failed' }) } as never);
    await expect(publishPinterestPin(videoParams)).rejects.toThrow('processing failed');
  });
});

// ── P0-6 ───────────────────────────────────────────────────────────────
describe('P0-6 TikTok creator_info/query gates the privacy level', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('queries creator_info first and sends a returned option (not a default)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: { privacy_level_options: ['SELF_ONLY', 'PUBLIC_TO_EVERYONE'], max_video_duration_sec: 600 },
        }),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { publish_id: 'pub-1', upload_url: 'https://upload.example/v' } }),
      } as never)
      .mockResolvedValueOnce({ ok: true, status: 201 } as never);
    const result = await initTikTokVideoPublish({
      accessToken: 'tt-at',
      videoUrl: 'https://example.com/clip.mp4',
      title: 'Clip',
    });
    expect(result).toEqual({ publishId: 'pub-1' });
    expect(String(fetchMock.mock.calls[0]![0])).toContain('creator_info/query');
    const initBody = JSON.parse(String(fetchMock.mock.calls[2]![1]?.body));
    expect(initBody.post_info.privacy_level).toBe('SELF_ONLY');
  });

  it('rejects a requested level TikTok did not return, falling back to a returned option', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { privacy_level_options: ['SELF_ONLY'] } }),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      } as never)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { publish_id: 'pub-2', upload_url: 'https://upload.example/v' } }),
      } as never)
      .mockResolvedValueOnce({ ok: true, status: 201 } as never);
    await initTikTokVideoPublish({
      accessToken: 'tt-at',
      videoUrl: 'https://example.com/clip.mp4',
      title: 'Clip',
      privacyLevel: 'PUBLIC_TO_EVERYONE',
    });
    const initBody = JSON.parse(String(fetchMock.mock.calls[2]![1]?.body));
    expect(initBody.post_info.privacy_level).toBe('SELF_ONLY');
  });

  it('getTikTokCreatorInfo throws when no options are returned', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { privacy_level_options: [] } }),
    } as never);
    await expect(getTikTokCreatorInfo('tt-at')).rejects.toThrow('no privacy options');
  });
});

// ── P0-7 ───────────────────────────────────────────────────────────────
describe('P0-7 scheduled-post edit / reschedule / cancel', () => {
  const draftParams = { params: Promise.resolve({ draftId: 'draft-1' }) };

  function seedScheduledDraft() {
    fake.seed('cross_post_drafts', [
      {
        id: 'draft-1',
        user_id: CALLER_ID,
        title: 'Old title',
        global_caption: 'Old caption',
        status: 'scheduled',
        scheduled_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        post_kind: 'video',
      },
    ]);
    fake.seed('cross_post_targets', [
      { id: 'target-1', draft_id: 'draft-1', platform: 'tiktok', status: 'pending', attempts: 0 },
    ]);
    fake.seed('job_queue', [
      {
        id: 'job-1',
        job_type: 'cross_post',
        status: 'pending',
        payload: { kind: 'cross_post', targetId: 'target-1', draftId: 'draft-1' },
        run_after: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        attempts: 0,
        max_attempts: 3,
      },
    ]);
  }

  it('PATCH edits title/caption and reschedules the draft + pending job', async () => {
    seedScheduledDraft();
    const newAt = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();
    const res = await draftPATCH(
      new Request('https://app.opendm.in/api/publish/draft-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New title', globalCaption: 'New caption', scheduledAt: newAt }),
      }),
      draftParams
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { draft: Record<string, unknown>; jobsMoved: number };
    expect(body.draft['title']).toBe('New title');
    expect(body.draft['global_caption']).toBe('New caption');
    expect(body.draft['scheduled_at']).toBe(newAt);
    expect(body.jobsMoved).toBe(1);
    const job = fake.rows('job_queue')[0]!;
    expect(new Date(job['run_after'] as string).getTime()).toBe(new Date(newAt).getTime());
  });

  it('PATCH refuses a draft that is already publishing', async () => {
    seedScheduledDraft();
    const draft = fake.rows('cross_post_drafts')[0]!;
    draft['status'] = 'publishing';
    const res = await draftPATCH(
      new Request('https://app.opendm.in/api/publish/draft-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Nope' }),
      }),
      draftParams
    );
    expect(res.status).toBe(409);
  });

  it('PATCH refuses a past scheduled time', async () => {
    seedScheduledDraft();
    const res = await draftPATCH(
      new Request('https://app.opendm.in/api/publish/draft-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledAt: new Date(Date.now() - 1000).toISOString() }),
      }),
      draftParams
    );
    expect(res.status).toBe(400);
  });

  it('DELETE cancels the draft: jobs + targets + draft are gone', async () => {
    seedScheduledDraft();
    const res = await draftDELETE(
      new Request('https://app.opendm.in/api/publish/draft-1', { method: 'DELETE' }),
      draftParams
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { cancelled: boolean; jobsCancelled: number };
    expect(body.cancelled).toBe(true);
    expect(body.jobsCancelled).toBe(1);
    expect(fake.rows('cross_post_drafts')).toHaveLength(0);
    expect(fake.rows('cross_post_targets')).toHaveLength(0);
    expect(fake.rows('job_queue')).toHaveLength(0);
  });

  it('DELETE refuses a publishing draft and a foreign draft', async () => {
    seedScheduledDraft();
    const draft = fake.rows('cross_post_drafts')[0]!;
    draft['status'] = 'publishing';
    const res = await draftDELETE(
      new Request('https://app.opendm.in/api/publish/draft-1', { method: 'DELETE' }),
      draftParams
    );
    expect(res.status).toBe(409);
    draft['status'] = 'scheduled';
    draft['user_id'] = 'someone-else';
    const res2 = await draftDELETE(
      new Request('https://app.opendm.in/api/publish/draft-1', { method: 'DELETE' }),
      draftParams
    );
    expect(res2.status).toBe(404);
    expect(fake.rows('cross_post_drafts')).toHaveLength(1);
  });
});
