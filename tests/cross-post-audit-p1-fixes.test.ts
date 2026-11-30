/**
 * Audit-fix tests (2026-12-01), P1 batch.
 * No network, no real Supabase.
 */
import { describe, expect, it } from 'vitest';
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

vi.mock('@/lib/tenancy/clientRequest', () => ({
  sendWorkspaceRequest: vi.fn(),
  workspaceRequestScopeFromSelection: () => ({ kind: 'legacy' as const }),
}));
vi.mock('@/components/workspace/WorkspaceProvider', () => ({
  useWorkspace: () => ({ workspaceRuntimeEnabled: false, selectedWorkspaceId: null }),
}));

import { fetchPinterestBoards, fetchRedditFlair } from '../src/hooks/usePublish';
import { sendWorkspaceRequest } from '@/lib/tenancy/clientRequest';

describe('P1-3 board + flair picker fetchers', () => {
  it('fetchPinterestBoards hits GET /pinterest/boards and returns boards', async () => {
    vi.mocked(sendWorkspaceRequest).mockResolvedValueOnce({
      boards: [{ id: 'b1', name: 'Ideas' }],
    });
    const boards = await fetchPinterestBoards({ kind: 'legacy' } as never);
    expect(boards).toEqual([{ id: 'b1', name: 'Ideas' }]);
    expect(vi.mocked(sendWorkspaceRequest).mock.calls[0]![1]).toBe('/pinterest/boards');
  });

  it('fetchRedditFlair hits GET /reddit/flair?subreddit= and returns templates', async () => {
    vi.mocked(sendWorkspaceRequest).mockResolvedValueOnce({
      templates: [{ id: 'f1', text: 'Discussion', textEditable: false }],
    });
    const templates = await fetchRedditFlair({ kind: 'legacy' } as never, 'technology');
    expect(templates).toEqual([{ id: 'f1', text: 'Discussion', textEditable: false }]);
    expect(vi.mocked(sendWorkspaceRequest).mock.calls[0]![1]).toBe('/reddit/flair?subreddit=technology');
  });
});
