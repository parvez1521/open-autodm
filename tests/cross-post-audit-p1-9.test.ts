/**
 * P1-9 tests: POST /api/publish?saveDraft creates a bare 'draft' row
 * (no targets, no jobs) and validates media server-side.
 * No network, no real Supabase.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FakeSupabase } from './helpers/fakeSupabase';
import type { SupabaseClient } from '@supabase/supabase-js';

const fake = new FakeSupabase();

vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));
vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: vi.fn(async () => ({ id: 'user-1' })),
  unauthorized: () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }),
}));
vi.mock('@/lib/env', () => ({
  getAppUrl: () => 'https://app.opendm.in',
  getEnv: () => ({ TOKEN_ENCRYPTION_KEY: 'ab'.repeat(32) }),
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
import { POST } from '@/app/api/publish/route';

beforeEach(() => {
  fake.calls.length = 0;
  for (const table of ['cross_post_drafts', 'cross_post_targets', 'job_queue']) {
    fake.replaceRows(table, []);
  }
  vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
  // P1-7 storage stub: the caller's file exists (size 1000, video).
  (fake as unknown as Record<string, unknown>)['storage'] = {
    from: () => ({
      list: async (_folder: string, opts: { search?: string }) => ({
        data:
          opts.search === 'clip.mp4'
            ? [{ name: 'clip.mp4', metadata: { size: 1000, mimetype: 'video/mp4' } }]
            : [],
        error: null,
      }),
    }),
  };
  process.env['NEXT_PUBLIC_SUPABASE_URL'] = 'https://example.supabase.co';
});

function post(body: Record<string, unknown>): Promise<Response> {
  return POST(
    new Request('https://app.opendm.in/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  );
}

describe('POST /api/publish saveDraft (P1-9)', () => {
  it('creates a bare draft row with no targets and no jobs', async () => {
    const res = await post({ saveDraft: true, title: 'My draft', postKind: 'text', globalCaption: 'hello' });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { draft: Record<string, unknown> };
    expect(body.draft['status']).toBe('draft');
    expect(body.draft['title']).toBe('My draft');
    expect(body.draft['global_caption']).toBe('hello');
    expect(fake.rows('cross_post_targets')).toHaveLength(0);
    expect(fake.rows('job_queue')).toHaveLength(0);
  });

  it('saves an image draft without requiring platform targets', async () => {
    const res = await post({ saveDraft: true, title: 'Pic draft', postKind: 'image' });
    expect(res.status).toBe(201);
    expect(fake.rows('cross_post_drafts')[0]!['status']).toBe('draft');
  });

  it('records the real server-side size for a draft with media', async () => {
    const res = await post({
      saveDraft: true,
      title: 'Clip draft',
      postKind: 'video',
      storagePath: 'user-1/clip.mp4',
      fileSizeBytes: 999999,
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { draft: Record<string, unknown> };
    // The lying client size (999999) is ignored; the stat says 1000.
    expect(body.draft['file_size_bytes']).toBe(1000);
  });

  it('rejects a draft whose media path does not exist', async () => {
    const res = await post({
      saveDraft: true,
      title: 'Ghost draft',
      postKind: 'video',
      storagePath: 'user-1/missing.mp4',
    });
    expect(res.status).toBe(400);
    expect(fake.rows('cross_post_drafts')).toHaveLength(0);
  });

  it('rejects a draft without a title', async () => {
    const res = await post({ saveDraft: true, title: '   ', postKind: 'text' });
    expect(res.status).toBe(400);
  });
});
