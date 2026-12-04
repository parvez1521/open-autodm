/**
 * P1-10 tests: per-platform preview text composition, truncation at
 * the platform limit, and media aspect.
 */
import { describe, expect, it } from 'vitest';
import {
  previewAspectFor,
  previewKindLabel,
  previewTextFor,
} from '@/lib/publish/preview';

describe('previewTextFor (P1-10)', () => {
  it('appends hashtags to the Instagram caption', () => {
    const p = previewTextFor('instagram', { caption: 'New tool', hashtags: ['ai', 'tools'] }, '', true);
    expect(p.text).toContain('New tool');
    expect(p.text).toContain('#ai #tools');
    expect(p.truncated).toBe(false);
  });

  it('appends hashtags to the Facebook description', () => {
    const p = previewTextFor('facebook', { description: 'Check this out', hashtags: ['tech'] }, 'Title', true);
    expect(p.text).toBe('Check this out\n\n#tech');
    expect(p.title).toBe('Title');
  });


  it('truncates a TikTok title at 2200 chars', () => {
    const p = previewTextFor('tiktok', { title: 'y'.repeat(2500) }, '', true);
    expect(p.title.length).toBeLessThanOrEqual(2201);
    expect(p.truncated).toBe(true);
  });


  it('keeps YouTube tags on their own line', () => {
    const p = previewTextFor('youtube', { title: 'T', description: 'desc', tags: ['a', 'b'] }, 'T', true);
    expect(p.text).toBe('desc');
    expect(p.tags).toEqual(['a', 'b']);
  });
});

describe('previewAspectFor (P1-10)', () => {
  it('uses 9:16 for Instagram and TikTok video', () => {
    expect(previewAspectFor('instagram', 'video')).toBe('aspect-[9/16]');
    expect(previewAspectFor('tiktok', 'video')).toBe('aspect-[9/16]');
  });

  it('falls back to the default aspect for a removed platform, square for Threads', () => {
    expect(previewAspectFor('pinterest', 'image')).toBe('aspect-video');
    expect(previewAspectFor('threads', 'image')).toBe('aspect-square');
  });

  it('uses 16:9 by default', () => {
    expect(previewAspectFor('youtube', 'video')).toBe('aspect-video');
    expect(previewAspectFor('facebook', 'video')).toBe('aspect-video');
  });
});

describe('previewKindLabel (P1-10)', () => {
  it('labels an Instagram video a Reel', () => {
    expect(previewKindLabel('instagram', 'video')).toBe('Reel');
    expect(previewKindLabel('pinterest', 'image')).toBe('Image post');
    expect(previewKindLabel('threads', 'text')).toBe('Text post');
  });
});
