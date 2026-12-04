/**
 * LinkedIn removal pins: GET /api/linkedin/callback.
 *
 * LinkedIn was removed from Cross Posting 2026-12-05 (owner order).
 * The callback route file stays in place but is unreachable: the
 * registry guard answers 404 before any OAuth state, token exchange
 * or account upsert runs — so a stale LinkedIn callback can never
 * connect an account. No mocks are needed: the guard runs first.
 */

import { describe, expect, it } from 'vitest';

import { GET } from '../src/app/api/linkedin/callback/route';

describe('LinkedIn callback removal', () => {
  it('GET /api/linkedin/callback answers 404 for any query', async () => {
    const res = await GET(
      new Request('https://opendm.test/api/linkedin/callback?code=abc&state=xyz')
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/no longer available/i);
  });

  it('answers 404 even without query params', async () => {
    const res = await GET(new Request('https://opendm.test/api/linkedin/callback'));
    expect(res.status).toBe(404);
  });
});
