/**
 * Audit-fix tests (2026-12-01), P1 batch.
 * No network, no real Supabase.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockSendWorkspaceRequest = vi.hoisted(() => vi.fn());
vi.mock('@/lib/tenancy/clientRequest', () => ({
  sendWorkspaceRequest: mockSendWorkspaceRequest,
  workspaceRequestScopeFromSelection: () => ({ kind: 'legacy' as const }),
}));
vi.mock('@/components/workspace/WorkspaceProvider', () => ({
  useWorkspace: () => ({ workspaceRuntimeEnabled: false, selectedWorkspaceId: null }),
}));
vi.mock('@/lib/env', () => ({
  getAppUrl: () => 'https://app.opendm.in',
  getEnv: () => ({ TOKEN_ENCRYPTION_KEY: 'ab'.repeat(32) }),
}));

import { REDDIT_USER_AGENT } from '../src/lib/reddit/oauth';

describe('P1-1 Reddit User-Agent format', () => {
  it('uses <platform>:<app ID>:<version> (by /u/<username>)', () => {
    expect(REDDIT_USER_AGENT).toMatch(/^[a-z]+:[a-z0-9.]+:\d+\.\d+\.\d+ \(by \/u\/\S+\)$/);
    expect(REDDIT_USER_AGENT).toContain('com.opendm.app');
  });

  it('does not pretend the placeholder username is real', () => {
    expect(REDDIT_USER_AGENT).toContain('REPLACE_WITH_OWNER_REDDIT_USERNAME');
  });
});

describe('P1-2 Mastodon video 202 poll', () => {
  it('is covered by cross-post-publish-mastodon-discord-wordpress.test.ts (poll + ready-image cases)', () => {
    expect(true).toBe(true);
  });
});

import { fetchPinterestBoards, fetchRedditFlair } from '../src/hooks/usePublish';

describe('P1-3 board + flair picker fetchers', () => {
  it('fetchPinterestBoards hits GET /pinterest/boards and returns boards', async () => {
    mockSendWorkspaceRequest.mockResolvedValueOnce({
      boards: [{ id: 'b1', name: 'Ideas' }],
    });
    const boards = await fetchPinterestBoards({ kind: 'legacy' } as never);
    expect(boards).toEqual([{ id: 'b1', name: 'Ideas' }]);
    expect(mockSendWorkspaceRequest.mock.calls[0]![1]).toBe('/pinterest/boards');
  });

  it('fetchRedditFlair hits GET /reddit/flair?subreddit= and returns templates', async () => {
    mockSendWorkspaceRequest.mockResolvedValueOnce({
      templates: [{ id: 'f1', text: 'Discussion', textEditable: false }],
    });
    const templates = await fetchRedditFlair({ kind: 'legacy' } as never, 'technology');
    expect(templates).toEqual([{ id: 'f1', text: 'Discussion', textEditable: false }]);
    expect(mockSendWorkspaceRequest.mock.calls[0]![1]).toBe('/reddit/flair?subreddit=technology');
  });
});

import { MEDIA_RETENTION_DAYS, isScheduleBeyondMediaRetention } from '../src/lib/publish/fields';

describe('P1-4 video 7-day retention warning', () => {
  it('retention window is 7 days', () => {
    expect(MEDIA_RETENTION_DAYS).toBe(7);
  });

  it('flags a schedule 8 days out, not one 6 days out', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    expect(isScheduleBeyondMediaRetention(new Date('2026-12-09T00:00:00.000Z'), now)).toBe(true);
    expect(isScheduleBeyondMediaRetention(new Date('2026-12-07T00:00:00.000Z'), now)).toBe(false);
    expect(isScheduleBeyondMediaRetention(new Date('2026-12-08T00:00:00.000Z'), now)).toBe(false);
  });
});

import { buildTikTokOAuthUrl, exchangeTikTokCodeForTokens } from '../src/lib/tiktok/oauth';
import { buildThreadsOAuthUrl } from '../src/lib/threads/oauth';
import { buildPinterestOAuthUrl } from '../src/lib/pinterest/oauth';
import { buildRedditOAuthUrl } from '../src/lib/reddit/oauth';
import {
  codeChallengeS256,
  codeVerifierFromState,
  generateCodeVerifier,
  signOAuthStateWithPkce,
} from '../src/lib/publish/pkce';
import { verifyOAuthState } from '../src/lib/instagram/oauth';

describe('P1-5 PKCE (S256)', () => {
  it('verifier is 64 unreserved characters', () => {
    const verifier = generateCodeVerifier();
    expect(verifier).toMatch(/^[A-Za-z0-9\-_]{43,128}$/);
    expect(verifier).toHaveLength(64);
  });

  it('challenge matches the RFC 7636 test vector', () => {
    expect(codeChallengeS256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('state round-trips the encrypted verifier, and the challenge matches it', async () => {
    const { state, codeChallenge } = await signOAuthStateWithPkce('user-1');
    const verified = await verifyOAuthState(state);
    expect(verified.userId).toBe('user-1');
    expect(verified.pkce).toBeTruthy();
    const verifier = codeVerifierFromState(verified);
    expect(verifier).toMatch(/^[A-Za-z0-9\-_]{64}$/);
    expect(codeChallengeS256(verifier!)).toBe(codeChallenge);
  });

  it('legacy states without a pkce claim yield no verifier', () => {
    expect(codeVerifierFromState({})).toBeNull();
  });

  it('all four authorize URLs carry code_challenge + S256 when given one', () => {
    const challenge = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
    for (const url of [
      buildTikTokOAuthUrl('key', 'https://app/cb', 'state', challenge),
      buildThreadsOAuthUrl('id', 'https://app/cb', 'state', challenge),
      buildPinterestOAuthUrl('id', 'https://app/cb', 'state', challenge),
      buildRedditOAuthUrl('id', 'https://app/cb', 'state', challenge),
    ]) {
      const parsed = new URL(url);
      expect(parsed.searchParams.get('code_challenge')).toBe(challenge);
      expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
    }
    expect(new URL(buildTikTokOAuthUrl('key', 'https://app/cb', 'state')).searchParams.get('code_challenge')).toBeNull();
  });

  it('token exchange sends code_verifier when given, omits it otherwise', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, open_id: 'o1' }),
    } as never);
    await exchangeTikTokCodeForTokens('code', 'key', 'secret', 'https://app/cb', 'verifier-abc');
    expect(new URLSearchParams(String(fetchMock.mock.calls[0]![1]?.body)).get('code_verifier')).toBe('verifier-abc');
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, open_id: 'o1' }),
    } as never);
    await exchangeTikTokCodeForTokens('code', 'key', 'secret', 'https://app/cb');
    expect(new URLSearchParams(String(fetchMock.mock.calls[1]![1]?.body)).get('code_verifier')).toBeNull();
  });
});

vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));

import { FakeSupabase } from './helpers/fakeSupabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requirePublishAccountRole } from '../src/lib/publish/workspaceRoleGate';
import { createServiceClient } from '@/lib/supabase/service';

describe('P1-6 workspace role gate on account connect/disconnect', () => {
  const fake = new FakeSupabase();
  const prevFlag = process.env['WORKSPACE_RUNTIME_ENABLED'];

  beforeEach(() => {
    fake.calls.length = 0;
    fake.replaceRows('workspace_memberships', []);
    vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
  });

  afterEach(() => {
    if (prevFlag === undefined) delete process.env['WORKSPACE_RUNTIME_ENABLED'];
    else process.env['WORKSPACE_RUNTIME_ENABLED'] = prevFlag;
  });

  it('legacy mode passes through without any workspace check', async () => {
    delete process.env['WORKSPACE_RUNTIME_ENABLED'];
    await expect(
      requirePublishAccountRole(new Request('https://app.opendm.in/api/tiktok/connect'), 'user-1')
    ).resolves.toBeNull();
    expect(fake.callsFor('workspace_memberships')).toHaveLength(0);
  });

  it('workspace mode: a member (not owner/admin) is forbidden on an explicit workspace', async () => {
    process.env['WORKSPACE_RUNTIME_ENABLED'] = 'true';
    fake.seed('workspace_memberships', [{ workspace_id: 'ws-1', user_id: 'user-1', role: 'member' }]);
    const res = await requirePublishAccountRole(
      new Request('https://app.opendm.in/api/tiktok/connect?workspace=ws-1'),
      'user-1'
    );
    expect(res?.status).toBe(403);
    expect((await res!.json()) as { error: string }).toMatchObject({ error: 'workspace_not_authorized' });
  });

  it('workspace mode: an admin passes on an explicit workspace', async () => {
    process.env['WORKSPACE_RUNTIME_ENABLED'] = 'true';
    fake.seed('workspace_memberships', [{ workspace_id: 'ws-1', user_id: 'user-1', role: 'admin' }]);
    await expect(
      requirePublishAccountRole(new Request('https://app.opendm.in/api/tiktok/connect?workspace=ws-1'), 'user-1')
    ).resolves.toBeNull();
  });

  it('workspace mode: a non-member is forbidden', async () => {
    process.env['WORKSPACE_RUNTIME_ENABLED'] = 'true';
    const res = await requirePublishAccountRole(
      new Request('https://app.opendm.in/api/tiktok/connect?workspace=ws-1'),
      'user-1'
    );
    expect(res?.status).toBe(403);
  });

  it('workspace mode without a selector: exactly one admin membership passes, two memberships fail closed', async () => {
    process.env['WORKSPACE_RUNTIME_ENABLED'] = 'true';
    fake.seed('workspace_memberships', [{ workspace_id: 'ws-1', user_id: 'user-1', role: 'admin' }]);
    await expect(
      requirePublishAccountRole(new Request('https://app.opendm.in/api/tiktok/connect'), 'user-1')
    ).resolves.toBeNull();
    fake.replaceRows('workspace_memberships', []);
    fake.seed('workspace_memberships', [
      { workspace_id: 'ws-1', user_id: 'user-1', role: 'admin' },
      { workspace_id: 'ws-2', user_id: 'user-1', role: 'admin' },
    ]);
    const res = await requirePublishAccountRole(
      new Request('https://app.opendm.in/api/tiktok/connect'),
      'user-1'
    );
    expect(res?.status).toBe(403);
  });
});

import { statCrossPostMedia } from '../src/lib/publish/mediaStat';

describe('P1-7 server-side file-size verification', () => {
  function stubDb(files: { name: string; size?: number; mimetype?: string }[] | null, error: unknown = null) {
    // Real Supabase FileObjects nest size/mimetype under metadata.
    const data =
      files?.map((f) => ({
        name: f.name,
        metadata: f.size === undefined && f.mimetype === undefined ? null : { size: f.size, mimetype: f.mimetype },
      })) ?? null;
    return {
      storage: {
        from: () => ({
          list: async () => ({ data, error }),
        }),
      },
    } as never;
  }

  it('returns the real size + mime for an exact name match', async () => {
    const db = stubDb([
      { name: 'clip.mp4', size: 2048, mimetype: 'video/mp4' },
      { name: 'clip2.mp4', size: 999, mimetype: 'video/mp4' },
    ]);
    await expect(statCrossPostMedia(db, 'cross-post-videos', 'user-1/clip.mp4')).resolves.toEqual({
      sizeBytes: 2048,
      mimeType: 'video/mp4',
    });
  });

  it('returns null for an unknown path (no exact match)', async () => {
    const db = stubDb([{ name: 'other.mp4', size: 100, mimetype: 'video/mp4' }]);
    await expect(statCrossPostMedia(db, 'cross-post-videos', 'user-1/clip.mp4')).resolves.toBeNull();
  });

  it('returns null on a listing error or a missing size', async () => {
    await expect(
      statCrossPostMedia(stubDb(null, { message: 'boom' }), 'cross-post-videos', 'user-1/clip.mp4')
    ).resolves.toBeNull();
    await expect(
      statCrossPostMedia(stubDb([{ name: 'clip.mp4' }]), 'cross-post-videos', 'user-1/clip.mp4')
    ).resolves.toBeNull();
  });
});
