/**
 * Audit-fix tests (2026-12-01), P1 batch.
 * No network, no real Supabase.
 */
import { describe, expect, it, vi } from 'vitest';

const mockSendWorkspaceRequest = vi.hoisted(() => vi.fn());
vi.mock('@/lib/tenancy/clientRequest', () => ({
  sendWorkspaceRequest: mockSendWorkspaceRequest,
  workspaceRequestScopeFromSelection: () => ({ kind: 'legacy' as const }),
}));
vi.mock('@/components/workspace/WorkspaceProvider', () => ({
  useWorkspace: () => ({ workspaceRuntimeEnabled: false, selectedWorkspaceId: null }),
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
