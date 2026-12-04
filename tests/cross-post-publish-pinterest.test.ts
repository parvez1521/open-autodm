/**
 * Pinterest removal pins (platform removed 2026-12-05, owner order).
 * The Pinterest publish path is gone from the registry and the
 * processor; the underlying src/lib/pinterest/* helpers are kept
 * (the route files still import them) but the connect and boards
 * routes now 404 behind a registry guard. These tests pin the
 * removal: no registry entry, no publishable flag, no fields
 * validators, and both routes answer 404.
 */

import { describe, expect, it, vi } from 'vitest';

import { isPublishablePlatform, platformDef } from '../src/lib/publish/platforms';

vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: async () => ({ id: 'user-1' }),
  unauthorized: () => Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));

describe('Pinterest removal — registry', () => {
  it('has no registry entry for Pinterest', () => {
    expect(platformDef('pinterest')).toBeNull();
  });

  it('is not a publishable platform', () => {
    expect(isPublishablePlatform('pinterest')).toBe(false);
  });
});

describe('Pinterest removal — fields validators', () => {
  it('the fields module exports no Pinterest validators', async () => {
    const fields = (await import('../src/lib/publish/fields')) as Record<string, unknown>;
    expect('validatePinterestFields' in fields).toBe(false);
  });
});

describe('Pinterest removal — routes 404', () => {
  it('GET /api/pinterest/connect answers 404', async () => {
    const { GET } = await import('../src/app/api/pinterest/connect/route');
    const res = await GET(new Request('https://opendm.test/api/pinterest/connect'));
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/no longer available/i);
  });

  it('GET /api/pinterest/boards answers 404', async () => {
    const { GET } = await import('../src/app/api/pinterest/boards/route');
    const res = await GET(new Request('https://opendm.test/api/pinterest/boards'));
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/no longer available/i);
  });
});
