/**
 * LinkedIn removal pins (platform removed 2026-12-05, owner order).
 * The LinkedIn fields validators, LinkedIn OAuth URL builder and
 * LinkedIn publish path are gone from the publish registry; the
 * underlying src/lib/linkedin/* helpers are kept (the route files
 * still import them) but are unreachable from the UI or the
 * processor. These tests pin the removal: no registry entry, no
 * publishable flag, no fields validators, no brand mark.
 */

import { describe, expect, it } from 'vitest';

import { isPublishablePlatform, platformDef } from '../src/lib/publish/platforms';

describe('LinkedIn removal — registry', () => {
  it('has no registry entry for LinkedIn', () => {
    expect(platformDef('linkedin')).toBeNull();
  });

  it('is not a publishable platform', () => {
    expect(isPublishablePlatform('linkedin')).toBe(false);
  });
});

describe('LinkedIn removal — fields validators', () => {
  it('the fields module exports no LinkedIn validators', async () => {
    const fields = (await import('../src/lib/publish/fields')) as Record<string, unknown>;
    expect('validateLinkedInFields' in fields).toBe(false);
    expect('validateLinkedInCommentary' in fields).toBe(false);
  });
});

describe('LinkedIn removal — brand mark', () => {
  it('PlatformLogo has no LinkedIn mark entry', async () => {
    // The header comment documents the removal; the pin is on the
    // BRAND_MARKS record key, which is what renders a tile.
    const fs = await import('node:fs');
    const path = await import('node:path');
    const source = fs.readFileSync(
      path.resolve(__dirname, '../src/components/publish/PlatformLogo.tsx'),
      'utf8'
    );
    expect(source).not.toContain('linkedin:');
  });
});
