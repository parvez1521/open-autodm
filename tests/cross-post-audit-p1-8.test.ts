/**
 * P1-8 tests: disconnect warns about scheduled drafts (409 first),
 * disconnect-anyway leaves them, disconnect-and-cancel removes them.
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
vi.mock('@/lib/publish/workspaceRoleGate', () => ({
  requirePublishAccountRole: vi.fn(async () => null),
}));

import { createServiceClient } from '@/lib/supabase/service';
import { DELETE } from '@/app/api/publish/accounts/[id]/route';

const params = { params: Promise.resolve({ id: 'acct-1' }) };

beforeEach(() => {
  fake.calls.length = 0;
  for (const table of ['social_accounts', 'cross_post_drafts', 'cross_post_targets', 'job_queue']) {
    fake.replaceRows(table, []);
  }
  vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
});

function seedAffected() {
  fake.seed('social_accounts', [
    { id: 'acct-1', user_id: 'user-1', platform: 'telegram', display_name: 'Bot', is_active: true },
  ]);
  fake.seed('cross_post_drafts', [
    { id: 'draft-1', user_id: 'user-1', title: 'Scheduled post', status: 'scheduled', scheduled_at: new Date(Date.now() + 3600_000).toISOString() },
  ]);
  fake.seed('cross_post_targets', [
    { id: 'target-1', draft_id: 'draft-1', platform: 'telegram', social_account_id: 'acct-1', status: 'pending', attempts: 0 },
  ]);
  fake.seed('job_queue', [
    { id: 'job-1', job_type: 'cross_post', status: 'pending', payload: { kind: 'cross_post', targetId: 'target-1', draftId: 'draft-1' }, attempts: 0, max_attempts: 3 },
  ]);
}

describe('DELETE /api/publish/accounts/[id] — P1-8 disconnect warning', () => {
  it('without confirm, a scheduled draft blocks the disconnect with a 409 listing it', async () => {
    seedAffected();
    const res = await DELETE(new Request('https://app.opendm.in/api/publish/accounts/acct-1', { method: 'DELETE' }), params);
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string; affectedDrafts: { draftId: string; title: string }[] };
    expect(body.error).toBe('has_scheduled_posts');
    expect(body.affectedDrafts).toHaveLength(1);
    expect(body.affectedDrafts[0]).toMatchObject({ draftId: 'draft-1', title: 'Scheduled post' });
    expect(fake.rows('social_accounts')[0]!['is_active']).toBe(true);
    expect(fake.rows('cross_post_drafts')).toHaveLength(1);
  });

  it('with ?confirm=true it disconnects and leaves the scheduled post in place', async () => {
    seedAffected();
    const res = await DELETE(
      new Request('https://app.opendm.in/api/publish/accounts/acct-1?confirm=true', { method: 'DELETE' }),
      params
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { disconnected: boolean; cancelledDrafts: string[] };
    expect(body.disconnected).toBe(true);
    expect(body.cancelledDrafts).toEqual([]);
    expect(fake.rows('social_accounts')[0]!['is_active']).toBe(false);
    expect(fake.rows('cross_post_drafts')).toHaveLength(1);
    expect(fake.rows('job_queue')).toHaveLength(1);
  });

  it('with ?confirm=true&cancelScheduled=true it cancels the draft, target and job, then disconnects', async () => {
    seedAffected();
    const res = await DELETE(
      new Request('https://app.opendm.in/api/publish/accounts/acct-1?confirm=true&cancelScheduled=true', {
        method: 'DELETE',
      }),
      params
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { disconnected: boolean; cancelledDrafts: string[] };
    expect(body.disconnected).toBe(true);
    expect(body.cancelledDrafts).toEqual(['draft-1']);
    expect(fake.rows('cross_post_drafts')).toHaveLength(0);
    expect(fake.rows('cross_post_targets')).toHaveLength(0);
    expect(fake.rows('job_queue')).toHaveLength(0);
  });

  it('disconnects directly when nothing is scheduled on the account', async () => {
    fake.seed('social_accounts', [
      { id: 'acct-1', user_id: 'user-1', platform: 'telegram', display_name: 'Bot', is_active: true },
    ]);
    const res = await DELETE(new Request('https://app.opendm.in/api/publish/accounts/acct-1', { method: 'DELETE' }), params);
    expect(res.status).toBe(200);
    expect(fake.rows('social_accounts')[0]!['is_active']).toBe(false);
  });

  it('cancelScheduled on a mixed draft removes only this account target and keeps the draft', async () => {
    seedAffected();
    fake.seed('cross_post_targets', [
      { id: 'target-2', draft_id: 'draft-1', platform: 'bluesky', social_account_id: 'acct-2', status: 'pending', attempts: 0 },
    ]);
    const res = await DELETE(
      new Request('https://app.opendm.in/api/publish/accounts/acct-1?confirm=true&cancelScheduled=true', {
        method: 'DELETE',
      }),
      params
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { cancelledDrafts: string[] };
    expect(body.cancelledDrafts).toEqual([]);
    expect(fake.rows('cross_post_drafts')).toHaveLength(1);
    expect(fake.rows('cross_post_targets')).toHaveLength(1);
    expect(fake.rows('cross_post_targets')[0]!['platform']).toBe('bluesky');
    expect(fake.rows('job_queue')).toHaveLength(0);
  });
});
