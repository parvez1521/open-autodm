/**
 * Billing auto-provision (2026-12-02): a fresh customer has zero
 * workspace memberships because signup never creates a workspace,
 * so every billing surface dead-ended with 403 not-a-member. When
 * the caller supplies a provision callback, resolveBillingWorkspace
 * creates the first workspace via the create_workspace RPC and
 * re-resolves against it; any failure falls closed to the original
 * not-a-member result.
 *
 * Uses the in-memory fake Supabase (no network, no database). The
 * provision stubs simulate the RPC by inserting the membership row
 * the real RPC would create atomically.
 */

import { describe, it, expect, vi } from 'vitest';
import { createFakeSupabase } from './helpers/fake-supabase';
import { resolveBillingWorkspace } from '@/lib/billing/access';
import type { SupabaseClient } from '@supabase/supabase-js';

const OWNER = { id: 'user-owner' };
const MEMBER = { id: 'user-member' };
const NEW_USER = { id: 'user-new' };
const WS1 = 'ws-1';
const WS2 = 'ws-2';
const WS_NEW = 'ws-new';

function seed() {
  return createFakeSupabase({
    workspace_memberships: [
      { workspace_id: WS1, user_id: OWNER.id, role: 'owner' },
      { workspace_id: WS1, user_id: MEMBER.id, role: 'member' },
      { workspace_id: WS2, user_id: OWNER.id, role: 'owner' },
    ],
  });
}

describe('resolveBillingWorkspace — first-workspace auto-provision', () => {
  it('zero memberships + provision creates → resolves the new workspace as owner', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const createFirstWorkspace = vi.fn(async () => {
      fake.rows('workspace_memberships').push({
        workspace_id: WS_NEW,
        user_id: NEW_USER.id,
        role: 'owner',
      });
      return WS_NEW;
    });
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null, {
      createFirstWorkspace,
    });
    expect(createFirstWorkspace).toHaveBeenCalledTimes(1);
    expect(resolved.ok).toBe(true);
    if (resolved.ok) {
      expect(resolved.ctx.workspaceId).toBe(WS_NEW);
      expect(resolved.ctx.role).toBe('owner');
      expect(resolved.ctx.userId).toBe(NEW_USER.id);
    }
  });

  it('zero memberships + provision returns null → 403 not-a-member', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null, {
      createFirstWorkspace: async () => null,
    });
    expect(resolved).toEqual({
      ok: false,
      status: 403,
      code: 'not-a-member',
      message: 'The user does not belong to any workspace.',
    });
    expect(fake.rows('workspace_memberships')).toHaveLength(3);
  });

  it('zero memberships + provision throws → 403 not-a-member', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null, {
      createFirstWorkspace: async () => {
        throw new Error('rpc down (stub)');
      },
    });
    expect(resolved.ok).toBe(false);
    if (!resolved.ok) {
      expect(resolved.status).toBe(403);
      expect(resolved.code).toBe('not-a-member');
    }
  });

  it('zero memberships + provision returns a blank id → 403 not-a-member', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null, {
      createFirstWorkspace: async () => '   ',
    });
    expect(resolved.ok).toBe(false);
    if (!resolved.ok) expect(resolved.code).toBe('not-a-member');
  });

  it('zero memberships + no provision → 403 not-a-member (unchanged behaviour)', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null);
    expect(resolved).toEqual({
      ok: false,
      status: 403,
      code: 'not-a-member',
      message: 'The user does not belong to any workspace.',
    });
  });

  it('provision returns an id but no membership row appears → 403 not-a-member', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    // The stub returns an id WITHOUT inserting the membership row:
    // the re-resolve must still fail closed.
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, null, {
      createFirstWorkspace: async () => WS_NEW,
    });
    expect(resolved.ok).toBe(false);
    if (!resolved.ok) {
      expect(resolved.status).toBe(403);
      expect(resolved.code).toBe('not-a-member');
    }
  });

  it('one membership → resolves the existing workspace, provision never called', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const createFirstWorkspace = vi.fn(async () => WS_NEW);
    const resolved = await resolveBillingWorkspace(db, MEMBER.id, null, {
      createFirstWorkspace,
    });
    expect(createFirstWorkspace).not.toHaveBeenCalled();
    expect(resolved.ok).toBe(true);
    if (resolved.ok) {
      expect(resolved.ctx.workspaceId).toBe(WS1);
      expect(resolved.ctx.role).toBe('member');
    }
  });

  it('several memberships → 400 workspace-context-required, provision never called', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const createFirstWorkspace = vi.fn(async () => WS_NEW);
    const resolved = await resolveBillingWorkspace(db, OWNER.id, null, {
      createFirstWorkspace,
    });
    expect(createFirstWorkspace).not.toHaveBeenCalled();
    expect(resolved.ok).toBe(false);
    if (!resolved.ok) {
      expect(resolved.status).toBe(400);
      expect(resolved.code).toBe('workspace-context-required');
    }
  });

  it('explicit selector + zero memberships → provision never called, 403 not-a-member', async () => {
    const fake = seed();
    const db = fake.client as unknown as SupabaseClient;
    const createFirstWorkspace = vi.fn(async () => WS_NEW);
    const resolved = await resolveBillingWorkspace(db, NEW_USER.id, WS1, {
      createFirstWorkspace,
    });
    expect(createFirstWorkspace).not.toHaveBeenCalled();
    expect(resolved.ok).toBe(false);
    if (!resolved.ok) {
      expect(resolved.status).toBe(403);
      expect(resolved.code).toBe('not-a-member');
    }
  });
});
