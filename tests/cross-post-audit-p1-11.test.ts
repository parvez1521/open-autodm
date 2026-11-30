/**
 * P1-11 tests: per-platform image/video validation (duration,
 * resolution, aspect, size) and the picker hint text.
 */
import { describe, expect, it } from 'vitest';
import {
  mediaLimitHint,
  validateMediaForPlatform,
  validateMediaForPlatforms,
  type MediaMeta,
} from '@/lib/publish/fields';

const vertical90s: MediaMeta = { sizeBytes: 10_000_000, durationSec: 90, width: 1080, height: 1920 };
const landscape120s: MediaMeta = { sizeBytes: 10_000_000, durationSec: 120, width: 1920, height: 1080 };
const bigImage: MediaMeta = { sizeBytes: 2_000_000, durationSec: null, width: 800, height: 1200 };
const smallImage: MediaMeta = { sizeBytes: 500_000, durationSec: null, width: 400, height: 600 };

describe('validateMediaForPlatform (P1-11)', () => {
  it('passes a 90s vertical video for Instagram', () => {
    expect(validateMediaForPlatform('instagram', 'video', vertical90s)).toEqual([]);
  });

  it('rejects a landscape video for Instagram Reels', () => {
    const errors = validateMediaForPlatform('instagram', 'video', landscape120s);
    expect(errors.some((e) => e.includes('landscape'))).toBe(true);
  });

  it('rejects a 120s video for Bluesky (60s cap)', () => {
    const errors = validateMediaForPlatform('bluesky', 'video', landscape120s);
    expect(errors.some((e) => e.includes('1 min'))).toBe(true);
  });

  it('rejects a video shorter than the TikTok 3s minimum', () => {
    const errors = validateMediaForPlatform('tiktok', 'video', {
      ...vertical90s,
      durationSec: 2,
    });
    expect(errors.some((e) => e.includes('at least 3s'))).toBe(true);
  });

  it('rejects a 2 MB image for Bluesky (1 MB cap)', () => {
    const errors = validateMediaForPlatform('bluesky', 'image', bigImage);
    expect(errors.some((e) => e.includes('1.0 MB'))).toBe(true);
  });

  it('rejects a narrow image for Pinterest (600px minimum width)', () => {
    const errors = validateMediaForPlatform('pinterest', 'image', smallImage);
    expect(errors.some((e) => e.includes('600px'))).toBe(true);
  });

  it('skips unknown metadata instead of failing it', () => {
    const unknown: MediaMeta = { sizeBytes: null, durationSec: null, width: null, height: null };
    expect(validateMediaForPlatform('instagram', 'video', unknown)).toEqual([]);
  });

  it('does nothing for text posts or unlisted platforms', () => {
    expect(validateMediaForPlatform('instagram', 'text', vertical90s)).toEqual([]);
    expect(validateMediaForPlatform('youtube', 'video', landscape120s)).toEqual([]);
  });
});

describe('validateMediaForPlatforms (P1-11)', () => {
  it('reports only the failing platforms', () => {
    const out = validateMediaForPlatforms(['instagram', 'bluesky', 'youtube'], 'video', landscape120s);
    expect(Object.keys(out).sort()).toEqual(['bluesky', 'instagram']);
  });
});

describe('mediaLimitHint (P1-11)', () => {
  it('names the strictest limits of the selected platforms', () => {
    const hint = mediaLimitHint(['instagram', 'bluesky'], 'video');
    expect(hint).toContain('instagram: 3s–15 min, vertical');
    expect(hint).toContain('bluesky: 0–1 min');
  });

  it('is empty for text posts or unlimited selections', () => {
    expect(mediaLimitHint(['instagram'], 'text')).toBe('');
    expect(mediaLimitHint(['youtube'], 'video')).toBe('');
  });
});
