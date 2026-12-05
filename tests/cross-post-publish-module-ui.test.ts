/**
 * Publish module UI — platform selector availability pins
 * (2026-11-30).
 *
 * The selector must render availability from the registry
 * (src/lib/publish/platforms.ts), never hard-coded labels:
 * Facebook is operational, and the gated platforms show
 * "Coming Soon" with the registry reason. The seven platforms
 * removed 2026-12-02 (Reddit, Telegram, Bluesky, Mastodon, Discord,
 * WordPress, Google Business Profile) and the three removed
 * 2026-12-05 (LinkedIn, X, Pinterest) are not rendered at all.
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
  PlatformSelector: (props: { postKind: 'video' | 'image' | 'text'; selected: string[]; onToggle: (id: string) => void; connectedPlatforms?: ReadonlySet<string> }) => React.ReactElement;
  AvailabilityBadge: (props: { availability: 'operational' | 'gated' | 'unavailable'; connected?: boolean; onFill?: boolean }) => React.ReactElement;
};

const TMP_DIR = path.resolve(process.cwd(), 'tests/.selector-tmp');
let selectorModule: PlatformSelectorModule;

async function loadSelector(): Promise<PlatformSelectorModule> {
  const transformComponent = (rel: string): string => {
    const src = readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    return transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' }).code;
  };
  mkdirSync(TMP_DIR, { recursive: true });
  const rand = Math.random().toString(36).slice(2);
  // The temp files live in tests/.selector-tmp, so every import the
  // selector pulls in must be rewritten to a temp file too: vite-node
  // cannot parse raw JSX under this repo's tsconfig jsx: preserve,
  // and a relative './PlatformLogo' would resolve against the temp
  // dir and fail. esbuild-transform each nested component first.
  const logoFile = path.join(TMP_DIR, `platform-logo-${rand}.mjs`);
  writeFileSync(logoFile, transformComponent('src/components/publish/PlatformLogo.tsx'));
  const primitivesFile = path.join(TMP_DIR, `primitives-${rand}.mjs`);
  writeFileSync(primitivesFile, transformComponent('src/components/motion/primitives.tsx'));
  const code = transformComponent('src/components/publish/PlatformSelector.tsx')
    .replace(/from\s+['"]\.\/PlatformLogo['"]/g, `from './platform-logo-${rand}.mjs'`)
    .replace(
      /from\s+['"]@\/components\/motion\/primitives['"]/g,
      `from './primitives-${rand}.mjs'`,
    );
  const name = `selector-${rand}.mjs`;
  const file = path.join(TMP_DIR, name);
  writeFileSync(file, code);
  try {
    return (await import(`./.selector-tmp/${name}`)) as PlatformSelectorModule;
  } finally {
    unlinkSync(file);
    unlinkSync(logoFile);
    unlinkSync(primitivesFile);
  }
}

function renderSelector(
  postKind: 'video' | 'image' | 'text',
  selected: string[] = [],
  connectedPlatforms?: ReadonlySet<string>,
) {
  return renderToStaticMarkup(
    React.createElement(selectorModule.PlatformSelector, {
      postKind,
      selected,
      onToggle: vi.fn(),
      ...(connectedPlatforms ? { connectedPlatforms } : {}),
    })
  );
}

/** The slice of rendered HTML for one platform's tile, from its name
 * to the end of its badge — the badge sits right after the name. */
function tileBlock(html: string, name: string): string {
  const idx = html.indexOf(`>${name}<`);
  expect(idx).toBeGreaterThan(-1);
  return html.slice(idx, idx + 500);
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

  it('renders all 5 platforms', () => {
    const html = renderSelector('text');
    for (const name of ['Facebook', 'Instagram', 'YouTube', 'TikTok', 'Threads']) {
      expect(html).toContain(name);
    }
    for (const name of [
      'Reddit',
      'Telegram',
      'Bluesky',
      'Mastodon',
      'Discord',
      'WordPress',
      'Google Business Profile',
      'LinkedIn',
      'X',
      'Pinterest',
    ]) {
      expect(html).not.toContain(name);
    }
  });

  it('Facebook shows Operational', () => {
    const html = renderSelector('text');
    const idx = html.indexOf('>Facebook<');
    expect(idx).toBeGreaterThan(-1);
    expect(html.slice(idx, idx + 200)).toContain('Operational');
  });

  it('gated platforms show Coming Soon with name + badge only (no internal reason)', () => {
    const html = renderSelector('video');
    expect(html).toContain('Coming Soon');
    expect(html).not.toContain('instagram_business_content_publish');
    expect(html).not.toContain('threads_content_publish');
    expect(html).not.toContain('GOOGLE_CLIENT_ID');
    expect(html).not.toContain('App Review');
  });

  it('a connected gated platform shows Connected instead of Coming Soon', () => {
    const html = renderSelector('video', [], new Set(['youtube']));
    expect(tileBlock(html, 'YouTube')).toContain('Connected');
    expect(tileBlock(html, 'YouTube')).not.toContain('Coming Soon');
  });

  it('an unconnected gated platform still shows Coming Soon', () => {
    const html = renderSelector('video', [], new Set(['youtube']));
    expect(tileBlock(html, 'TikTok')).toContain('Coming Soon');
    expect(tileBlock(html, 'Instagram')).toContain('Coming Soon');
    expect(tileBlock(html, 'Threads')).toContain('Coming Soon');
  });

  it('a connected + selected tile keeps the brand fill with a readable badge', () => {
    // The YouTube tile fills red (#FF0000) when selected and the
    // badge turns white-on-fill (bg-white/25) instead of the tinted
    // emerald — the "Connected" label must stay readable on the
    // brand colour. Toggleability is unchanged: the tile is still a
    // checkbox, not disabled.
    const html = renderSelector('video', ['youtube'], new Set(['youtube']));
    const block = tileBlock(html, 'YouTube');
    expect(block).toContain('Connected');
    expect(block).toContain('bg-white/25');
    expect(html).toContain('#FF0000');
    const youtubeIndex = html.indexOf('aria-label="Post to YouTube"');
    expect(youtubeIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, youtubeIndex - 200), youtubeIndex + 60)).not.toContain('disabled');
  });

  it('AccountsTab offers no Connect button for an unconfigured gated platform', () => {
    // Source-level pin: a gated branch renders badge only (name +
    // badge, no internal reason) while the platform app is not set
    // up — the OAuth route would only 409 with *_not_configured
    // until the gate lifts. The Connect button inside the gated
    // block sits strictly behind the configured check, so an
    // unconfigured gated platform never reaches it.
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
    expect(gatedBlock).toContain('configured[def.id] === true');
    const configuredIdx = gatedBlock.indexOf('configured[def.id] === true');
    const connectIdx = gatedBlock.indexOf('onConnectOAuth');
    expect(connectIdx).toBeGreaterThan(-1);
    expect(connectIdx).toBeGreaterThan(configuredIdx);
  });

  it('a platform that cannot take the post kind is disabled with the reason', () => {
    const html = renderSelector('image');
    expect(html).toContain('Does not support image posts.');
    const youtubeIndex = html.indexOf('aria-label="Post to YouTube"');
    expect(youtubeIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, youtubeIndex - 200), youtubeIndex + 60)).toContain('disabled');
  });

  it('the same platform is enabled for a kind it supports', () => {
    const html = renderSelector('video');
    const youtubeIndex = html.indexOf('aria-label="Post to YouTube"');
    expect(youtubeIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, youtubeIndex - 200), youtubeIndex + 60)).not.toContain('disabled');
  });

  it('selected platforms render checked', () => {
    const html = renderSelector('text', ['threads']);
    const threadsIndex = html.indexOf('aria-label="Post to Threads"');
    expect(threadsIndex).toBeGreaterThan(-1);
    expect(html.slice(Math.max(0, threadsIndex - 200), threadsIndex + 60)).toContain('checked');
  });

  it('each platform row renders its real brand mark, not a generic icon', () => {
    // PlatformLogo inlines the simple-icons brand path on a
    // brand-colour tile — no Lucide, no generic icon.
    const html = renderSelector('text');
    expect(html).toContain('<svg');
    expect(html).toContain('#0866FF'); // Facebook tile
    expect(html).toContain('#FF0069'); // Instagram tile
    expect(html).toContain('#FF0000'); // YouTube tile
    expect(html).toContain('#000000'); // TikTok / Threads black tiles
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
    // A connected account overrides the registry label — even a
    // gated platform reads "Connected" once an account exists.
    expect(renderToStaticMarkup(React.createElement(selectorModule.AvailabilityBadge, { availability: 'gated', connected: true }))).toContain('Connected');
    expect(renderToStaticMarkup(React.createElement(selectorModule.AvailabilityBadge, { availability: 'gated', connected: true }))).not.toContain('Coming Soon');
  });
});

describe('redesign motion + platform logos (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('PublishModule tab panels fade-slide on switch via AnimatePresence', () => {
    const src = readSrc('components/publish/PublishModule.tsx');
    expect(src).toContain('import { motion, AnimatePresence } from \'motion/react\'');
    expect(src).toContain('import { pageVariants } from \'@/lib/motion/presets\'');
    expect(src).toContain('<AnimatePresence mode="wait">');
    expect(src).toContain('key={tab}');
    expect(src).toContain('variants={pageVariants}');
  });

  it('PlatformSelector tiles stagger in on mount', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).toContain(
      "import { Stagger, StaggerItem } from '@/components/motion/primitives'",
    );
    expect(src).toContain('<Stagger className="flex flex-wrap gap-2 sm:gap-3">');
    expect(src).toContain('<StaggerItem key={def.id}');
  });

  it('PlatformSelector is one horizontal logo row, not a vertical list', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).toContain('flex flex-wrap');
    expect(src).not.toContain('space-y-2');
    // One tile per platform in the row: logo + name + badge.
    expect(src).toContain('<PlatformLogo platform={def.id} size={40} />');
    expect(src).toContain('{def.name}');
    expect(src).toContain('<AvailabilityBadge');
    expect(src).toContain('connected={connectedPlatforms.has(def.id)}');
  });

  it('selected platform tile fills with its brand colour', () => {
    // Fill, never outline-only and never a glow: the selected tile
    // gets a brand-colour fill layer behind the logo + name, and
    // the name + badge turn white on it.
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).toContain("import { PlatformLogo, platformBrandColor } from './PlatformLogo'");
    expect(src).toContain('platformBrandColor(def.id)');
    expect(src).toContain("style={{ backgroundColor: brand }}");
    expect(src).toContain("animate={{ opacity: isSelected ? 1 : 0 }}");
    expect(src).toContain("isSelected ? 'text-white' : 'text-foreground'");
    expect(src).not.toContain('shadow');
    // The fill is a plain background-colour layer — no shadow or
    // glow utility on it.
    expect(src).toContain('className="absolute inset-0"');
  });

  it('PlatformSelector has no hover animation', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).not.toContain('hover:');
    // Press feedback only, on the shared PRESS spring.
    expect(src).toContain("import { EASE_OUT, PRESS_TAP, SPRING_PRESS } from '@/lib/motion/presets'");
    expect(src).toContain('whileTap={disabledReason ? undefined : PRESS_TAP}');
  });

  it('ComposeTab orders upload first, then the logo row, then title and caption', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    const mediaIdx = src.indexOf('id="compose-media"');
    const rowIdx = src.indexOf('<PlatformSelector');
    const titleIdx = src.indexOf('id="compose-title"');
    const captionIdx = src.indexOf('id="compose-caption"');
    const panelsIdx = src.indexOf('<AnimatePresence initial={false}>');
    expect(mediaIdx).toBeGreaterThan(-1);
    expect(rowIdx).toBeGreaterThan(mediaIdx);
    expect(titleIdx).toBeGreaterThan(rowIdx);
    expect(captionIdx).toBeGreaterThan(titleIdx);
    expect(panelsIdx).toBeGreaterThan(captionIdx);
  });

  it('ComposeTab passes the connected platforms to the selector', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('connectedPlatforms={connectedPlatforms}');
    // Derived from the same accountOptions the per-platform panels
    // and the publish validation use — no new fetch, so the badge
    // can never disagree with the gate.
    expect(src).toContain('accountOptions(def.id).length > 0');
  });

  it('ComposeTab selected-platform panels expand/collapse with a height animation', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain("import { AnimatePresence, motion } from 'motion/react'");
    expect(src).toContain("import { SPRING_SOFT } from '@/lib/motion/presets'");
    expect(src).toContain('<AnimatePresence initial={false}>');
    expect(src).toContain("animate={{ height: 'auto', opacity: 1 }}");
    expect(src).toContain("exit={{ height: 0, opacity: 0 }}");
    expect(src).toContain('transition={SPRING_SOFT}');
  });

  it('AccountsTab animates connect-state changes and shows real logos', () => {
    const src = readSrc('components/publish/AccountsTab.tsx');
    expect(src).toContain("import { motion, AnimatePresence } from 'motion/react'");
    expect(src).toContain("import { EASE_OUT } from '@/lib/motion/presets'");
    // Disconnect warning fades in/out; account rows fade in on load
    // and out on disconnect.
    expect(src).toContain('<AnimatePresence>');
    expect(src).toContain('exit={{ opacity: 0 }}');
    // Platform cards stagger in; every card header carries the logo.
    expect(src).toContain('<Stagger className="space-y-4">');
    expect(src).toContain('<PlatformLogo platform={def.id} size={24} />');
    expect(src).toContain('<PlatformLogo platform={account.platform} size={28} />');
  });

  it('PlatformPreview fades in on mount and shows the platform logo', () => {
    const src = readSrc('components/publish/PlatformPreview.tsx');
    expect(src).toContain("import { FadeIn } from '@/components/motion/primitives'");
    expect(src).toContain('<FadeIn>');
    expect(src).toContain('<PlatformLogo platform={platform} size={16} />');
  });

  it('ComposeTab per-platform editors fade in and show the platform logo', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain("import { FadeIn } from '@/components/motion/primitives'");
    expect(src).toContain('<FadeIn>');
    expect(src).toContain('<PlatformLogo platform={platform} size={22} />');
  });

  it('target rows in the classic publisher, Posts and Activity show the logo', () => {
    expect(readSrc('components/publish/PublishClient.tsx')).toContain(
      '<PlatformLogo platform={target.platform} size={20} />',
    );
    expect(readSrc('components/publish/PostsTab.tsx')).toContain(
      '<PlatformLogo platform={target.platform} size={20} />',
    );
    expect(readSrc('components/publish/ActivityTab.tsx')).toContain(
      '<PlatformLogo platform={item.platform} size={20} />',
    );
  });

  it('no new animation dependency — motion/react only', () => {
    // The redesign uses the repo's existing motion system (shared
    // presets + primitives, root MotionConfig reducedMotion="user").
    // No framer-motion, no other animation package is imported.
    for (const rel of [
      'components/automations/new-flow/steps/ConfigureStep.tsx',
      'components/publish/PublishModule.tsx',
      'components/publish/PlatformSelector.tsx',
      'components/publish/AccountsTab.tsx',
      'components/publish/PlatformPreview.tsx',
      'components/publish/ComposeTab.tsx',
    ]) {
      const src = readSrc(rel);
      expect(src).not.toContain('framer-motion');
      expect(src).not.toContain('react-spring');
    }
  });
});

describe('add another account (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('AccountsTab shows "Add another" once a platform has a connected account', () => {
    const src = readSrc('components/publish/AccountsTab.tsx');
    // The count comes from the same data the Compose picker lists:
    // social_accounts for OAuth platforms, the FB/IG option hooks
    // for Pages/accounts.
    expect(src).toContain('connectedCount');
    expect(src).toContain('useFacebookPageOptions');
    expect(src).toContain('useInstagramAccountOptions');
    expect(src).toContain('accounts.filter((a) => a.platform === platform && a.is_active)');
    // Gated + operational OAuth cards relabel the button once an
    // account exists; Facebook/Instagram keep their Settings route,
    // relabelled. First connect keeps the old labels.
    expect(src).toContain('Add another ${def.name} account');
    expect(src).toContain('Add another account in Settings');
    expect(src).toContain('Connect ${def.name}');
    expect(src).toContain('Connect in Settings');
    // The connected card says how many accounts exist (one line).
    expect(src).toContain('account${count === 1 ? \'\' : \'s\'} connected.');
  });

  it('starting "add another" calls the same OAuth connect route as a first connect', () => {
    const src = readSrc('components/publish/AccountsTab.tsx');
    // One handler for both labels — the add-another button starts
    // the platform's normal OAuth connect flow, so the callback
    // upserts a second row instead of needing a new route.
    expect(src).toContain('Add another ${def.name} account');
    expect(src).toContain('onClick={() => onConnectOAuth(def.id)}');
    // Disconnect / reconnect behaviour is untouched.
    expect(src).toContain('onDisconnect(account.id)');
    expect(src).toContain('onReconnect(account.platform)');
  });

  it('a second connected account appears in the Accounts list and the Compose picker', () => {
    const tabSrc = readSrc('components/publish/AccountsTab.tsx');
    // The list renders every connected row, not just the first.
    expect(tabSrc).toContain('accounts.map((account)');
    const composeSrc = readSrc('components/publish/ComposeTab.tsx');
    // The per-platform picker lists ALL active accounts for the
    // platform — a second account is pickable, not hidden.
    expect(composeSrc).toContain('.filter((a) => a.platform === platform && a.is_active)');
    // Backend: every OAuth callback upserts on
    // (platform, platform_user_id), so a second distinct account
    // is a new row instead of overwriting the first.
    for (const platform of ['youtube', 'tiktok', 'threads']) {
      const cb = readSrc(`app/api/${platform}/callback/route.ts`);
      expect(cb).toContain("onConflict: 'platform,platform_user_id'");
    }
    // The ownership check only blocks ANOTHER user's account.
    expect(readSrc('lib/publish/socialAccountOwnership.ts')).toContain('data.user_id !== userId');
    // YouTube lets you pick a different Google account on the
    // second connect (prompt=consent, no login_hint pinning).
    const ytOAuth = readSrc('lib/youtube/oauth.ts');
    expect(ytOAuth).toContain("prompt: 'consent'");
    expect(ytOAuth).not.toContain('login_hint');
  });

  it('the Connected badge follows the add-another state', () => {
    const src = readSrc('components/publish/AccountsTab.tsx');
    // A connected platform reads "Connected" on its card (same
    // override the Compose tiles use), not "Coming Soon".
    expect(src).toContain('<AvailabilityBadge availability={def.availability} connected />');
    expect(src).toContain('<AvailabilityBadge availability={def.availability} connected={count > 0} />');
  });
});
