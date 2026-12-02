/**
 * Cross Posting admin-only gate (owner directive, 2026-12-02 ~20:46 IST).
 *
 * Cross Posting stays visible but DISABLED for everyone except the
 * owner while it is under review (TikTok audit, Meta App Review):
 *   - canUseCrossPosting: only the owner (same identity as the
 *     forever-free comp in src/lib/owner.ts) may use it; a missing
 *     identity is never the owner (fail-closed).
 *   - Sidebar: the "Cross Posting" nav entry renders greyed out +
 *     non-clickable (a <span>, never a <Link>) with a "Coming Soon"
 *     badge for non-owners; the owner renders the normal link.
 *   - (main) layout: isCrossPostOwner is computed server-side from
 *     the verified session via canUseCrossPosting and passed to both
 *     the desktop Sidebar and the mobile drawer.
 *   - /publish route: a signed-in non-owner gets a Coming Soon state
 *     instead of the tool (no direct-URL bypass); the owner and
 *     unauthenticated visitors keep today's behaviour.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { canUseCrossPosting } from '@/lib/owner';

const OWNER_EMAIL = 'parvezsiddiqui018@gmail.com';
const OTHER_EMAIL = 'someone-else@example.com';

const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  savedEnv.OWNER_USER_ID = process.env['OWNER_USER_ID'];
  savedEnv.OWNER_EMAIL = process.env['OWNER_EMAIL'];
  delete process.env['OWNER_USER_ID'];
  delete process.env['OWNER_EMAIL'];
});

afterEach(() => {
  if (savedEnv.OWNER_USER_ID === undefined) delete process.env['OWNER_USER_ID'];
  else process.env['OWNER_USER_ID'] = savedEnv.OWNER_USER_ID;
  if (savedEnv.OWNER_EMAIL === undefined) delete process.env['OWNER_EMAIL'];
  else process.env['OWNER_EMAIL'] = savedEnv.OWNER_EMAIL;
});

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

describe('canUseCrossPosting — only the owner may use Cross Posting', () => {
  it('admits the owner by email', () => {
    expect(canUseCrossPosting({ id: 'user-owner', email: OWNER_EMAIL })).toBe(true);
  });

  it('admits the env-configured instance owner by id', () => {
    process.env['OWNER_USER_ID'] = 'user-env-owner';
    expect(canUseCrossPosting({ id: 'user-env-owner', email: OTHER_EMAIL })).toBe(true);
    expect(canUseCrossPosting({ id: 'user-not-owner', email: OTHER_EMAIL })).toBe(false);
  });

  it('admits the env-configured instance owner by email', () => {
    process.env['OWNER_EMAIL'] = 'Boss@Example.com';
    expect(canUseCrossPosting({ id: 'user-x', email: 'boss@example.com' })).toBe(true);
  });

  it('denies every non-owner', () => {
    expect(canUseCrossPosting({ id: 'user-other', email: OTHER_EMAIL })).toBe(false);
    expect(canUseCrossPosting({ id: 'user-other', email: undefined })).toBe(false);
  });

  it('denies a missing identity (fail-closed)', () => {
    expect(canUseCrossPosting(null)).toBe(false);
  });
});

describe('Sidebar — Cross Posting is greyed out + Coming Soon for non-owners', () => {
  const sidebar = readSrc('components/dashboard/Sidebar.tsx');

  it('gates the /publish entry on isCrossPostOwner and renders a disabled row with a Coming Soon badge', () => {
    expect(sidebar).toContain('item.href === "/publish" && !isCrossPostOwner');
    expect(sidebar).toContain('aria-disabled="true"');
    expect(sidebar).toContain('cursor-not-allowed');
    expect(sidebar).toContain('Coming Soon');
    // A <span>, never a <Link> — there is nothing to click.
    expect(sidebar).toContain('<span');
  });

  it('keeps the normal link for the owner (the gated branch returns early)', () => {
    expect(sidebar).toContain('isCrossPostOwner = false');
    expect(sidebar).toContain('isCrossPostOwner?: boolean');
  });

  it('passes the gate to both the desktop sidebar and the mobile drawer', () => {
    expect(sidebar).toContain('isCrossPostOwner={isCrossPostOwner}');
    // Both Sidebar and MobileSidebar accept the prop.
    expect(sidebar.match(/isCrossPostOwner=\{isCrossPostOwner\}/g)?.length).toBe(2);
  });
});

describe('(main) layout — isCrossPostOwner comes from the verified session', () => {
  const layout = readSrc('app/(main)/layout.tsx');

  it('computes the gate with canUseCrossPosting from the verified user', () => {
    expect(layout).toContain('canUseCrossPosting');
    expect(layout).toContain("import { canUseCrossPosting } from \"@/lib/owner\"");
    expect(layout).toContain('isCrossPostOwner');
  });

  it('passes the gate to both sidebars as a bare boolean', () => {
    expect(layout).toContain('isCrossPostOwner={isCrossPostOwner}');
    expect(layout.match(/isCrossPostOwner=\{isCrossPostOwner\}/g)?.length).toBe(2);
  });
});

describe('/publish route — signed-in non-owners get Coming Soon, not the tool', () => {
  const page = readSrc('app/(main)/publish/page.tsx');

  it('gates on the verified session with canUseCrossPosting', () => {
    expect(page).toContain('canUseCrossPosting');
    expect(page).toContain('getUser()');
    expect(page).toContain('CrossPostComingSoon');
  });

  it('renders the Coming Soon state for a signed-in non-owner', () => {
    expect(page).toContain('if (user && !canUseCrossPosting(user))');
    expect(page).toContain('Coming Soon');
  });

  it('keeps the tool for the owner (and unauthenticated visitors keep today\'s behaviour)', () => {
    expect(page).toContain('return <PublishModule />;');
  });
});
