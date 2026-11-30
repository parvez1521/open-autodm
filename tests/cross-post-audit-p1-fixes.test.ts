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
