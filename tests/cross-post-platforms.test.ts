/**
 * Cross-posting module registry tests: the platform registry is the
 * single source of truth for what each platform can actually do.
 * These tests pin the honest availability table — no platform may
 * silently flip to operational. Reddit, Telegram, Bluesky, Mastodon,
 * Discord, WordPress and Google Business Profile were removed
 * 2026-12-02 (owner order); LinkedIn, X and Pinterest were removed
 * 2026-12-05 (owner order) — all must stay out of the registry
 * entirely.
 */

import { describe, expect, it } from 'vitest';
import {
  PLATFORMS,
  isPublishablePlatform,
  platformAcceptsMedia,
  platformDef,
} from '../src/lib/publish/platforms';

describe('platform registry', () => {
  it('lists all 5 platforms', () => {
    expect(PLATFORMS).toHaveLength(5);
    const ids = PLATFORMS.map((p) => p.id);
    for (const id of ['facebook', 'instagram', 'youtube', 'tiktok', 'threads']) {
      expect(ids).toContain(id);
    }
  });

  it('marks the free, no-review platform operational', () => {
    // Facebook is operational: the P0 Page publish path is live
    // (the pending FB App Review covers extra permissions, not the
    // publish path itself).
    const def = platformDef('facebook');
    expect(def?.availability).toBe('operational');
    expect(def?.reason).toBeNull();
  });

  it('marks the approval-gated platforms gated with a reason', () => {
    for (const id of ['instagram', 'youtube', 'tiktok', 'threads']) {
      const def = platformDef(id);
      expect(def?.availability).toBe('gated');
      expect(def?.reason).toBeTruthy();
    }
  });

  it('has no entry for the removed platforms', () => {
    for (const id of [
      'reddit',
      'telegram',
      'bluesky',
      'mastodon',
      'discord',
      'wordpress',
      'google_business',
      'linkedin',
      'x',
      'pinterest',
    ]) {
      expect(platformDef(id)).toBeNull();
      expect(isPublishablePlatform(id)).toBe(false);
      expect(platformAcceptsMedia(id, 'video')).toBe(false);
    }
  });

  it('returns null for an unknown platform', () => {
    expect(platformDef('myspace')).toBeNull();
    expect(isPublishablePlatform('myspace')).toBe(false);
    expect(platformAcceptsMedia('myspace', 'video')).toBe(false);
  });
});

describe('platform media kinds', () => {
  it('the video-only platforms reject image and text posts', () => {
    for (const id of ['facebook', 'instagram', 'youtube', 'tiktok']) {
      expect(platformAcceptsMedia(id, 'video')).toBe(true);
      expect(platformAcceptsMedia(id, 'image')).toBe(false);
      expect(platformAcceptsMedia(id, 'text')).toBe(false);
    }
  });
});
