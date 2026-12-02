/**
 * Publish module UI — platform selector availability pins
 * (2026-11-30).
 *
 * The selector must render availability from the registry
 * (src/lib/publish/platforms.ts), never hard-coded labels: X and
 * Google Business Profile are unavailable, Telegram/Bluesky/Mastodon/
 * Discord/WordPress are operational, and the gated platforms show
 * "Coming Soon" with the registry reason.
 *
 * The repo's vitest config has tsconfig jsx: preserve, so a .tsx
 * component cannot be imported directly — same pattern as
 * tests/admin-panel.test.ts: esbuild-transform the component source
 * to a temp .mjs and import it, then renderToStaticMarkup (node env,
 * no DOM).
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { readFileSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformSync } from 'esbuild';

type PlatformSelectorModule = {
  PlatformSelector: (props: { postKind: 'video' | 'image' | 'text'; selected: string[]; onToggle: (id: string) => void }) => React.ReactElement;
  AvailabilityBadge: (props: { availability: 'operational' | 'gated' | 'unavailable' }) => React.ReactElement;
};

const TMP_DIR = path.resolve(process.cwd(), 'tests/.selector-tmp');
let selectorModule: PlatformSelectorModule;

async function loadSelector(): Promise<PlatformSelectorModule> {
  const src = readFileSync(
    path.resolve(process.cwd(), 'src/components/publish/PlatformSelector.tsx'),
    'utf8'
  );
  const { code } = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' });
  mkdirSync(TMP_DIR, { recursive: true });
  const name = `selector-${Math.random().toString(36).slice(2)}.mjs`;
  const file = path.join(TMP_DIR, name);
  writeFileSync(file, code);
  try {
    return (await import(`./.selector-tmp/${name}`)) as PlatformSelectorModule;
  } finally {
    unlinkSync(file);
  }
}

function renderSelector(postKind: 'video' | 'image' | 'text', selected: string[] = []) {
  return renderToStaticMarkup(
    React.createElement(selectorModule.PlatformSelector, { postKind, selected, onToggle: vi.fn() })
  );
}

describe('PlatformSelector availability comes from the registry', () => {
  beforeAll(async () => {
    selectorModule = await loadSelector();
  });

  afterAll(() => {
    try {
      rmdirSync(TMP_DIR);
    } catch {
      // Temp dir may already be gone; nothing to do.
    }
  });

  it('renders all 15 platforms', () => {
    const html = renderSelector('text');
    for (const name of [
      'Facebook',
      'Instagram',
      'YouTube',
      'LinkedIn',
      'TikTok',
      'X',
      'Threads',
      'Pinterest',
      'Reddit',
      'Telegram',
      'Bluesky',
      'Mastodon',
      'Discord',
      'WordPress',
      'Google Business Profile',
    ]) {
      expect(html).toContain(name);
    }
  });

  it('X shows Not available with name + badge only and is disabled', () => {
    const html = renderSelector('text');
    expect(html).toContain('Not available');
    expect(html).not.toContain('X posting is paid-only');
    const xIndex = html.indexOf('aria-label="Post to X"');
    expect(xIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, xIndex - 200), xIndex + 60)).toContain('disabled');
  });

  it('Google Business Profile shows Not available and is disabled', () => {
    const html = renderSelector('text');
    expect(html).toContain('Google Business Profile');
    expect(html).not.toContain('per-project Google approval');
    const gbpIndex = html.indexOf('aria-label="Post to Google Business Profile"');
    expect(gbpIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, gbpIndex - 200), gbpIndex + 60)).toContain('disabled');
  });

  it('Telegram, Bluesky, Mastodon, Discord and WordPress show Operational', () => {
    const html = renderSelector('text');
    for (const platform of ['Telegram', 'Bluesky', 'Mastodon', 'Discord', 'WordPress']) {
      const idx = html.indexOf(`>${platform}<`);
      expect(idx).toBeGreaterThan(-1);
      expect(html.slice(idx, idx + 200)).toContain('Operational');
    }
  });

  it('gated platforms show Coming Soon with name + badge only (no internal reason)', () => {
    const html = renderSelector('video');
    expect(html).toContain('Coming Soon');
    expect(html).not.toContain('instagram_business_content_publish');
    expect(html).not.toContain('threads_content_publish');
    expect(html).not.toContain('GOOGLE_CLIENT_ID');
    expect(html).not.toContain('App Review');
  });

  it('X and Google Business Profile never show Coming Soon', () => {
    const html = renderSelector('text');
    for (const platform of ['X', 'Google Business Profile']) {
      const idx = html.indexOf(`>${platform}<`);
      expect(idx).toBeGreaterThan(-1);
      const slice = html.slice(idx, idx + 200);
      expect(slice).toContain('Not available');
      expect(slice).not.toContain('Coming Soon');
    }
  });

  it('AccountsTab offers no Connect button for gated platforms', () => {
    // Source-level pin: a gated branch renders badge only (name +
    // badge, no internal reason) with no connect action and sits
    // before the OAuth branch, so a gated platform never reaches the
    // live "Connect" button (the OAuth
    // route would only 409 with *_not_configured until the gate lifts).
    const src = readFileSync(
      path.resolve(process.cwd(), 'src/components/publish/AccountsTab.tsx'),
      'utf8'
    );
    const gatedIdx = src.indexOf("def.availability === 'gated'");
    expect(gatedIdx).toBeGreaterThan(-1);
    const oauthIdx = src.indexOf('// OAuth platforms.');
    expect(oauthIdx).toBeGreaterThan(gatedIdx);
    const gatedBlock = src.slice(gatedIdx, oauthIdx);
    expect(gatedBlock).toContain('AvailabilityBadge');
    expect(gatedBlock).not.toContain('onConnectOAuth');
  });

  it('a platform that cannot take the post kind is disabled with the reason', () => {
    const html = renderSelector('video');
    expect(html).toContain('Does not support video posts.');
    const blueskyIndex = html.indexOf('aria-label="Post to Bluesky"');
    expect(blueskyIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, blueskyIndex - 200), blueskyIndex + 60)).toContain('disabled');
  });

  it('the same platform is enabled for a kind it supports', () => {
    const html = renderSelector('text');
    const blueskyIndex = html.indexOf('aria-label="Post to Bluesky"');
    expect(blueskyIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, blueskyIndex - 200), blueskyIndex + 60)).not.toContain('disabled');
  });

  it('selected platforms render checked', () => {
    const html = renderSelector('text', ['telegram']);
    const tgIndex = html.indexOf('aria-label="Post to Telegram"');
    expect(tgIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, tgIndex - 200), tgIndex + 60)).toContain('checked');
  });
});

describe('AvailabilityBadge', () => {
  beforeAll(async () => {
    if (!selectorModule) selectorModule = await loadSelector();
  });

  it('labels each availability state', () => {
    expect(renderToStaticMarkup(React.createElement(selectorModule.AvailabilityBadge, { availability: 'operational' }))).toContain('Operational');
    expect(renderToStaticMarkup(React.createElement(selectorModule.AvailabilityBadge, { availability: 'gated' }))).toContain('Coming Soon');
    expect(renderToStaticMarkup(React.createElement(selectorModule.AvailabilityBadge, { availability: 'unavailable' }))).toContain('Not available');
  });
});
