/**
 * Cross-posting module registry tests: the platform registry is the
 * single source of truth for what each platform can actually do.
 * These tests pin the honest availability table — no platform may
 * silently flip to operational, and X / Google Business Profile
 * must stay unavailable with a reason.
 */

import { describe, expect, it } from 'vitest';
import {
  PLATFORMS,
  isPublishablePlatform,
  platformAcceptsMedia,
  platformDef,
} from '../src/lib/publish/platforms';

describe('platform registry', () => {
  it('lists all 15 platforms', () => {
    expect(PLATFORMS).toHaveLength(15);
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
      'reddit',
      'telegram',
      'bluesky',
      'mastodon',
      'discord',
      'google_business',
      'wordpress',
    ]) {
      expect(ids).toContain(id);
    }
  });

  it('marks the free, no-review platforms operational', () => {
    // Facebook is operational too: the P0 Page publish path is live
    // (the pending FB App Review covers extra permissions, not the
    // publish path itself).
    for (const id of ['facebook', 'telegram', 'bluesky', 'mastodon', 'discord', 'wordpress']) {
      const def = platformDef(id);
      expect(def?.availability).toBe('operational');
      expect(def?.reason).toBeNull();
    }
  });

  it('marks the approval-gated platforms gated with a reason', () => {
    for (const id of ['instagram', 'youtube', 'linkedin', 'tiktok', 'threads', 'pinterest', 'reddit']) {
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

  it('marks Google Business Profile unavailable with a reason', () => {
    const def = platformDef('google_business');
    expect(def?.availability).toBe('unavailable');
    expect(def?.reason).toBeTruthy();
    expect(isPublishablePlatform('google_business')).toBe(false);
  });

  it('returns null for an unknown platform', () => {
    expect(platformDef('myspace')).toBeNull();
    expect(isPublishablePlatform('myspace')).toBe(false);
    expect(platformAcceptsMedia('myspace', 'video')).toBe(false);
  });
});

describe('platform media kinds', () => {
  it('Bluesky takes text and images but not video', () => {
    expect(platformAcceptsMedia('bluesky', 'text')).toBe(true);
    expect(platformAcceptsMedia('bluesky', 'image')).toBe(true);
    expect(platformAcceptsMedia('bluesky', 'video')).toBe(false);
  });

  it('Pinterest takes images and video but not text', () => {
    expect(platformAcceptsMedia('pinterest', 'image')).toBe(true);
    expect(platformAcceptsMedia('pinterest', 'video')).toBe(true);
    expect(platformAcceptsMedia('pinterest', 'text')).toBe(false);
  });

  it('Telegram takes all three kinds', () => {
    for (const kind of ['video', 'image', 'text'] as const) {
      expect(platformAcceptsMedia('telegram', kind)).toBe(true);
    }
  });

  it('the video-only platforms reject image and text posts', () => {
    for (const id of ['facebook', 'instagram', 'youtube', 'linkedin', 'tiktok']) {
      expect(platformAcceptsMedia(id, 'video')).toBe(true);
      expect(platformAcceptsMedia(id, 'image')).toBe(false);
      expect(platformAcceptsMedia(id, 'text')).toBe(false);
    }
  });
});
