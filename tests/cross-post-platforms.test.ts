/**
 * Cross-posting module registry tests: the platform registry is the
 * single source of truth for what each platform can actually do.
 * These tests pin the honest availability table — no platform may
 * silently flip to operational, and X must stay unavailable with a
 * reason. Reddit, Telegram, Bluesky, Mastodon, Discord, WordPress
 * and Google Business Profile were removed 2026-12-02 (owner order)
 * and must stay out of the registry entirely.
 */

import { describe, expect, it } from 'vitest';
import {
  PLATFORMS,
  isPublishablePlatform,
  platformAcceptsMedia,
  platformDef,
} from '../src/lib/publish/platforms';

describe('platform registry', () => {
  it('lists all 8 platforms', () => {
    expect(PLATFORMS).toHaveLength(8);
    const ids = PLATFORMS.map((p) => p.id);
    for (const id of [
      'facebook',
      'instagram',
      'youtube',
      'linkedin',
      'tiktok',
      'x',
      'threads',
      'pinterest',
    ]) {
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
    for (const id of ['instagram', 'youtube', 'linkedin', 'tiktok', 'threads', 'pinterest']) {
      const def = platformDef(id);
      expect(def?.availability).toBe('gated');
      expect(def?.reason).toBeTruthy();
    }
  });

  it('marks X unavailable with the paid-only reason', () => {
    const def = platformDef('x');
    expect(def?.availability).toBe('unavailable');
    expect(def?.reason).toMatch(/paid/i);
    expect(isPublishablePlatform('x')).toBe(false);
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
  it('Pinterest takes images and video but not text', () => {
    expect(platformAcceptsMedia('pinterest', 'image')).toBe(true);
    expect(platformAcceptsMedia('pinterest', 'video')).toBe(true);
    expect(platformAcceptsMedia('pinterest', 'text')).toBe(false);
  });

  it('the video-only platforms reject image and text posts', () => {
    for (const id of ['facebook', 'instagram', 'youtube', 'linkedin', 'tiktok']) {
      expect(platformAcceptsMedia(id, 'video')).toBe(true);
      expect(platformAcceptsMedia(id, 'image')).toBe(false);
      expect(platformAcceptsMedia(id, 'text')).toBe(false);
    }
  });
});
