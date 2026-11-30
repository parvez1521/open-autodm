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

  it('truncates Bluesky text at 300 graphemes', () => {
    const long = 'x'.repeat(400);
    const p = previewTextFor('bluesky', { text: long }, '', false);
    expect(p.truncated).toBe(true);
    expect(p.text).toContain('…');
    expect(p.count).toBe(400);
    expect(p.limit).toBe(300);
  });

  it('truncates a TikTok title at 2200 chars', () => {
    const p = previewTextFor('tiktok', { title: 'y'.repeat(2500) }, '', true);
    expect(p.title.length).toBeLessThanOrEqual(2201);
    expect(p.truncated).toBe(true);
  });

  it('shows Reddit self text and keeps the limit at 300', () => {
    const p = previewTextFor('reddit', { title: 'T', kind: 'self', text: 'body text' }, 'T', false);
    expect(p.text).toBe('body text');
    expect(p.limit).toBe(300);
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

  it('uses 2:3 for Pinterest images and square for Threads', () => {
    expect(previewAspectFor('pinterest', 'image')).toBe('aspect-[2/3]');
    expect(previewAspectFor('threads', 'image')).toBe('aspect-square');
  });

  it('uses 16:9 by default', () => {
    expect(previewAspectFor('bluesky', 'video')).toBe('aspect-video');
    expect(previewAspectFor('facebook', 'video')).toBe('aspect-video');
  });
});

describe('previewKindLabel (P1-10)', () => {
  it('labels an Instagram video a Reel', () => {
    expect(previewKindLabel('instagram', 'video')).toBe('Reel');
    expect(previewKindLabel('pinterest', 'image')).toBe('Pin');
    expect(previewKindLabel('telegram', 'text')).toBe('Text post');
  });
});
