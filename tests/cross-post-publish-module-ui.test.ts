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
  PlatformSelector: (props: { postKind: 'video' | 'image' | 'text'; selected: string[]; onToggle: (id: string) => void; connectedPlatforms?: ReadonlySet<string>; onAddAccount?: (id: string) => void; addAccountBusy?: string | null }) => React.ReactElement;
  AvailabilityBadge: (props: { availability: 'operational' | 'gated' | 'unavailable'; connected?: boolean; onFill?: boolean }) => React.ReactElement;
};

type MediaDropzoneModule = {
  MediaDropzone: (props: { postKind: 'video' | 'image'; accept: string; onPickFile: (file: File | null) => void; mediaHint?: string | null; inputRef: React.RefObject<HTMLInputElement | null> }) => React.ReactElement;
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
  onAddAccount?: (id: string) => void,
  addAccountBusy?: string | null,
) {
  return renderToStaticMarkup(
    React.createElement(selectorModule.PlatformSelector, {
      postKind,
      selected,
      onToggle: vi.fn(),
      ...(connectedPlatforms ? { connectedPlatforms } : {}),
      ...(onAddAccount ? { onAddAccount } : {}),
      ...(addAccountBusy ? { addAccountBusy } : {}),
    })
  );
}

let dropzoneModule: MediaDropzoneModule;

async function loadDropzone(): Promise<MediaDropzoneModule> {
  const src = readFileSync(path.resolve(process.cwd(), 'src/components/publish/MediaDropzone.tsx'), 'utf8');
  const code = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' }).code;
  mkdirSync(TMP_DIR, { recursive: true });
  const rand = Math.random().toString(36).slice(2);
  const name = `media-dropzone-${rand}.mjs`;
  const file = path.join(TMP_DIR, name);
  writeFileSync(file, code);
  try {
    return (await import(`./.selector-tmp/${name}`)) as MediaDropzoneModule;
  } finally {
    unlinkSync(file);
  }
}

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.webm,.avi';
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif';

function renderDropzone(
  postKind: 'video' | 'image',
  accept: string = postKind === 'image' ? IMAGE_ACCEPT : VIDEO_ACCEPT,
  mediaHint?: string | null,
) {
  return renderToStaticMarkup(
    React.createElement(dropzoneModule.MediaDropzone, {
      postKind,
      accept,
      onPickFile: vi.fn(),
      ...(mediaHint !== undefined ? { mediaHint } : {}),
      inputRef: { current: null },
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

  it('PlatformSelector has no hover animation on the tiles', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    // Tiles: press feedback only, on the shared PRESS spring — no
    // hover state. The add-account pill button is the one exception
    // (owner, 2026-12-05): it gets hover feedback, pinned in the
    // add-account tests below.
    const labelStart = src.indexOf('<motion.label');
    const labelEnd = src.indexOf('</motion.label>');
    expect(labelStart).toBeGreaterThan(-1);
    expect(src.slice(labelStart, labelEnd)).not.toContain('hover:');
    expect(src).toContain("import { EASE_OUT, PRESS_TAP, SPRING_PRESS } from '@/lib/motion/presets'");
    expect(src).toContain('whileTap={disabledReason ? undefined : PRESS_TAP}');
  });

  it('ComposeTab orders upload first, then the logo row, then title and caption', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    // The upload anchor is the MediaDropzone (owner, 2026-12-05) —
    // the native input it wraps still carries id="compose-media".
    const mediaIdx = src.indexOf('<MediaDropzone');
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
    // account exists; Facebook/Instagram now use the same direct
    // OAuth button (owner, 2026-12-05) — no Settings route left.
    // First connect keeps the old labels.
    expect(src).toContain('Add another ${def.name} account');
    expect(src).toContain('Connect ${def.name}');
    expect(src).not.toContain('Add another account in Settings');
    expect(src).not.toContain('Connect in Settings');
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

describe('Compose add-account affordance (rendered)', () => {
  beforeAll(async () => {
    selectorModule = await loadSelector();
  });

  it('shows "+ Add account" under a connected platform tile — and only there', () => {
    const html = renderSelector('video', [], new Set(['youtube']), vi.fn());
    expect(html).toContain('+ Add account');
    expect(html.split('+ Add account').length - 1).toBe(1);
  });

  it('shows it under every connected tile, never under unconnected gated ones', () => {
    const html = renderSelector('video', [], new Set(['facebook', 'youtube']), vi.fn());
    expect(html.split('+ Add account').length - 1).toBe(2);
    // TikTok / Threads keep "Coming Soon" and no add affordance.
    expect(html).toContain('Coming Soon');
  });

  it('renders as a real pill button with hover feedback, not bare text', () => {
    const html = renderSelector('video', [], new Set(['youtube']), vi.fn());
    const button = html.match(/<button[^>]*>\+ Add account<\/button>/);
    expect(button).not.toBeNull();
    const buttonHtml = button![0];
    expect(buttonHtml).toContain('rounded-full');
    expect(buttonHtml).toContain('cursor-pointer');
    expect(buttonHtml).toContain('hover:border-foreground/40');
    expect(buttonHtml).toContain('hover:bg-muted');
    expect(buttonHtml).toContain('hover:text-foreground');
    // No longer the old bare full-width text style.
    expect(buttonHtml).not.toContain('w-full text-center');
  });

  it('shows no add button at all when the parent passes no handler', () => {
    const html = renderSelector('video', [], new Set(['youtube', 'facebook']));
    expect(html).not.toContain('+ Add account');
  });

  it('shows "Connecting…" on the platform whose add-account is in flight', () => {
    const html = renderSelector('video', [], new Set(['youtube']), vi.fn(), 'youtube');
    expect(html).toContain('Connecting…');
    expect(html).not.toContain('+ Add account');
  });
});

describe('Compose add-account wiring (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('ComposeTab passes the add-account handler to the selector', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('onAddAccount={onAddAccount}');
    expect(src).toContain('addAccountBusy={addAccountBusy}');
  });

  it('the Compose add-account flow is the same OAuth connect route as the Accounts tab', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain(
      "sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, `/${platform}/connect`)",
    );
    expect(src).toContain('window.location.href = res.url;');
    // The Accounts tab uses the identical call — one flow, two doors.
    expect(readSrc('components/publish/AccountsTab.tsx')).toContain(
      "sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, `/${platform}/connect`)",
    );
  });

  it('Facebook/Instagram add-account connects directly — never /settings', () => {
    // Owner, 2026-12-05: tapping + Add account on a Facebook /
    // Instagram tile must open the add-account flow directly, not
    // the global Settings page. Their connect routes return the
    // OAuth URL just like the other platforms, so the tile handler
    // has no platform special-case and no Settings navigation.
    const composeSrc = readSrc('components/publish/ComposeTab.tsx');
    expect(composeSrc).not.toContain("window.location.href = '/settings'");
    expect(composeSrc).not.toContain("if (platform === 'facebook' || platform === 'instagram')");
    // The Accounts tab's Facebook / Instagram card uses the same
    // direct OAuth button — no Settings link left anywhere there.
    const accountsSrc = readSrc('components/publish/AccountsTab.tsx');
    expect(accountsSrc).not.toContain('href="/settings"');
    expect(accountsSrc).not.toContain('Add another account in Settings');
    expect(accountsSrc).not.toContain('Connect in Settings');
    expect(accountsSrc).not.toContain('add another in Settings');
    expect(accountsSrc).toContain("`Add another ${def.name} account`");
  });

  it('the selector renders the tile button only for connected platforms, outside the label', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).toContain('onAddAccount && connectedPlatforms.has(def.id)');
    expect(src).toContain("'+ Add account'");
    // Outside the motion.label, so clicking it never toggles the tile.
    expect(src.indexOf('</motion.label>')).toBeLessThan(src.indexOf("'+ Add account'"));
  });

  it('the add-account button is a motion pill with hover + press feedback', () => {
    const src = readSrc('components/publish/PlatformSelector.tsx');
    expect(src).toContain('<motion.button');
    expect(src).toContain('whileTap={addAccountBusy === def.id ? undefined : PRESS_TAP}');
    expect(src).toContain('hover:border-foreground/40');
    expect(src).toContain('hover:bg-muted');
    expect(src).toContain('hover:text-foreground');
  });
});

describe('Add-media dropzone (rendered)', () => {
  beforeAll(async () => {
    dropzoneModule = await loadDropzone();
  });

  it('renders "Add media" as a dashed dropzone button', () => {
    const html = renderDropzone('video');
    expect(html).toContain('Add media');
    expect(html).toContain('role="button"');
    expect(html).toContain('border-dashed');
  });

  it('shows the real video formats and the 7-day auto-delete note', () => {
    const html = renderDropzone('video');
    expect(html).toContain('MP4, MOV, WebM or AVI — up to 50 MB.');
    expect(html).toContain('deleted automatically 7 days after publishing');
  });

  it('shows the real image formats, with no 7-day note', () => {
    const html = renderDropzone('image');
    expect(html).toContain('JPG, PNG, WebP or GIF — up to 50 MB.');
    expect(html).not.toContain('deleted automatically 7 days');
  });

  it('keeps the hidden input with the same accept list per post kind', () => {
    expect(renderDropzone('video')).toContain(`accept="${VIDEO_ACCEPT}"`);
    expect(renderDropzone('image')).toContain(`accept="${IMAGE_ACCEPT}"`);
  });

  it('never claims audio', () => {
    expect(renderDropzone('video').toLowerCase()).not.toContain('audio');
    expect(renderDropzone('image').toLowerCase()).not.toContain('audio');
  });

  it('appends the media limit hint when present', () => {
    const html = renderDropzone('video', VIDEO_ACCEPT, 'YouTube Shorts need ≤60s.');
    expect(html).toContain('YouTube Shorts need ≤60s.');
  });
});

describe('Add-media dropzone wiring (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('click opens the picker, drop picks the file, keyboard works', () => {
    const src = readSrc('components/publish/MediaDropzone.tsx');
    expect(src).toContain('onClick={() => inputRef.current?.click()}');
    expect(src).toContain('onPickFile(e.dataTransfer.files?.[0] ?? null)');
    expect(src).toContain("e.key === 'Enter' || e.key === ' '");
    expect(src).toContain('onDragOver');
    expect(src).toContain('onDrop');
    expect(src).toContain('e.preventDefault()');
  });

  it('ComposeTab uses the dropzone with the same accept list and handler', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('<MediaDropzone');
    expect(src).toContain('onPickFile={onPickFile}');
    expect(src).toContain('mediaHint={mediaHint}');
    expect(src).toContain('inputRef={fileInputRef}');
    expect(src).toContain(
      'video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.webm,.avi',
    );
    expect(src).toContain(
      'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif',
    );
    // The old native file input is gone — the dropzone owns the picker.
    expect(src).not.toContain('type="file"');
  });

  it('the library pick, media errors and picked-file line are untouched', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('id="compose-library-pick"');
    expect(src).toContain('Object.entries(mediaErrors)');
    expect(src).toContain('{file.name} · ');
    expect(src).toContain('{fileError && ');
  });

  it('no audio wording, no hover animation', () => {
    const dropSrc = readSrc('components/publish/MediaDropzone.tsx');
    expect(dropSrc.toLowerCase()).not.toContain('audio');
    expect(dropSrc).not.toContain('hover:');
    expect(readSrc('components/publish/ComposeTab.tsx').toLowerCase()).not.toContain('audio');
  });
});

describe('TikTok privacy defaults to SELF_ONLY (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('the TikTok panel defaults to "Only me" and the submit payload carries it untouched', () => {
    // Root cause of the 2026-12-05 23:03 IST re-publish failure:
    // the panel defaulted to PUBLIC_TO_EVERYONE, which TikTok
    // rejects from an unaudited client (only SELF_ONLY is allowed
    // until the audit passes) — even with the account set Private.
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain("value={eff(platform, 'privacyLevel', 'SELF_ONLY')}");
    expect(src).toContain("privacyLevel: eff(platform, 'privacyLevel', 'SELF_ONLY')");
    expect(src).not.toContain("eff(platform, 'privacyLevel', 'PUBLIC_TO_EVERYONE')");
  });

  it('all four privacy options stay selectable, with the unaudited-app note', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('<option value="PUBLIC_TO_EVERYONE">Everyone</option>');
    expect(src).toContain('<option value="MUTUAL_FOLLOW_FRIENDS">Friends</option>');
    expect(src).toContain('<option value="FOLLOWER_OF_CREATOR">Followers</option>');
    expect(src).toContain('<option value="SELF_ONLY">Only me</option>');
    expect(src).toContain('TikTok posts as private (Only me) until the TikTok audit passes.');
  });
});

type PremiumSelectModule = {
  PremiumSelect: (props: {
    options: { id: string; label: string }[];
    value: string;
    onChange: (id: string) => void;
    placeholder?: string;
    label: string;
    disabled?: boolean;
    defaultOpen?: boolean;
  }) => React.ReactElement;
};

let premiumSelectModule: PremiumSelectModule;

async function loadPremiumSelect(): Promise<PremiumSelectModule> {
  const src = readFileSync(path.resolve(process.cwd(), 'src/components/publish/PremiumSelect.tsx'), 'utf8');
  const code = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' }).code;
  mkdirSync(TMP_DIR, { recursive: true });
  const rand = Math.random().toString(36).slice(2);
  const name = `premium-select-${rand}.mjs`;
  const file = path.join(TMP_DIR, name);
  writeFileSync(file, code);
  try {
    return (await import(`./.selector-tmp/${name}`)) as PremiumSelectModule;
  } finally {
    unlinkSync(file);
  }
}

const PICKER_OPTIONS = [
  { id: 'fb-page-1', label: 'Tech Hacks AI' },
  { id: 'fb-page-2', label: 'Parvez Edits' },
];

function renderPremiumSelect(overrides: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    React.createElement(premiumSelectModule.PremiumSelect, {
      options: PICKER_OPTIONS,
      value: '',
      onChange: vi.fn(),
      placeholder: 'Choose an account…',
      label: 'Facebook account',
      ...overrides,
    })
  );
}

describe('Premium account picker (rendered)', () => {
  beforeAll(async () => {
    premiumSelectModule = await loadPremiumSelect();
  });

  it('renders a custom button dropdown, not a native <select>', () => {
    const html = renderPremiumSelect();
    expect(html).not.toContain('<select');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Facebook account"');
    // Chevron (inline SVG) + pointer cursor on the trigger.
    expect(html).toContain('<svg');
    expect(html).toContain('cursor-pointer');
  });

  it('shows the placeholder when nothing is chosen, and no listbox while closed', () => {
    const html = renderPremiumSelect();
    expect(html).toContain('Choose an account…');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('Tech Hacks AI');
  });

  it('shows the selected account label instead of the placeholder', () => {
    const html = renderPremiumSelect({ value: 'fb-page-2' });
    expect(html).toContain('Parvez Edits');
    expect(html).not.toContain('Choose an account…');
  });

  it('opens the option panel with every account, the selected one checked', () => {
    const html = renderPremiumSelect({ value: 'fb-page-1', defaultOpen: true });
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('role="option"');
    expect(html).toContain('Tech Hacks AI');
    expect(html).toContain('Parvez Edits');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-selected="false"');
    // Selected option carries the check mark (inline SVG, brand-orange).
    expect(html).toContain('text-orange-500');
  });

  it('renders a disabled trigger with no options and no panel', () => {
    const html = renderPremiumSelect({ options: [] });
    expect(html).toContain('disabled');
    expect(html).toContain('Choose an account…');
    expect(html).not.toContain('role="listbox"');
  });
});

describe('Premium account picker wiring (source pins)', () => {
  const readSrc = (rel: string): string =>
    readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');

  it('the panel is a motion.dev AnimatePresence panel with the shared spring', () => {
    const src = readSrc('components/publish/PremiumSelect.tsx');
    expect(src).toContain("from 'motion/react'");
    expect(src).toContain('<AnimatePresence>');
    expect(src).toContain('<motion.div');
    expect(src).toContain('SPRING_SNAPPY');
    expect(src).toContain('role="listbox"');
    expect(src).toContain('role="option"');
    // No native select anywhere in the component.
    expect(src).not.toContain('<select');
  });

  it('closes on Escape and outside click, and supports arrow-key selection', () => {
    const src = readSrc('components/publish/PremiumSelect.tsx');
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain("document.addEventListener('mousedown'");
    expect(src).toContain("e.key === 'ArrowDown'");
    expect(src).toContain("e.key === 'ArrowUp'");
    expect(src).toContain("e.key === 'Enter'");
    expect(src).toContain('aria-expanded={open}');
    expect(src).toContain('aria-haspopup="listbox"');
    // Static render under prefers-reduced-motion.
    expect(src).toContain('useReducedMotion()');
  });

  it('selecting an option calls onChange with that account id, then closes', () => {
    // The suite runs in node (no DOM to click with), so the click is
    // pinned by its handler wiring, not a simulated event.
    const src = readSrc('components/publish/PremiumSelect.tsx');
    expect(src).toContain('onClick={() => selectOption(opt.id)}');
    expect(src).toContain('const selectOption = (id: string) => {');
    expect(src).toContain('onChange(id);');
    expect(src).toContain('setOpen(false);');
  });

  it('ComposeTab uses the premium picker for the per-platform account, nothing else changes', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain("<PremiumSelect");
    expect(src).toContain("label={`${name} account`}");
    expect(src).toContain('onChange={onAccountChange}');
    expect(src).toContain('placeholder="Choose an account…"');
    // The native account select is gone from the platform editor…
    expect(src).not.toContain('<select value={accountId}');
    // …but the media-library and privacy selects stay native (out of scope).
    expect(src).toContain('id="compose-library-pick"');
    expect(src).toContain('<option value="PUBLIC_TO_EVERYONE">Everyone</option>');
  });

  it('publish validation still blocks a selected platform with no account chosen', () => {
    const src = readSrc('components/publish/ComposeTab.tsx');
    expect(src).toContain('const accountId = accountByPlatform[platform];');
    expect(src).toContain('if (!accountId) {');
    expect(src).toContain('Choose a connected');
  });
});
