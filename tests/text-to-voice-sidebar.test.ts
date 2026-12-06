/**
 * Text-to-Voice sidebar section (owner directive, 2026-12-06).
 *
 * "Text-to-Voice" is its own top-level sidebar entry, like Cross
 * Posting — the existing voiceover UI at its own route
 * /text-to-voice. LIVE feature: no admin gate, no "Coming Soon"
 * badge, no disabled state (unlike Cross Posting, which is
 * owner-gated). /studio/voiceover keeps working as-is.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

describe('Main sidebar — Text-to-Voice entry', () => {
  const sidebar = readSrc('components/dashboard/Sidebar.tsx');

  it('has a Text-to-Voice entry pointing at /text-to-voice', () => {
    expect(sidebar).toContain(
      '{ name: "Text-to-Voice", href: "/text-to-voice", icon: Waveform, external: false }',
    );
  });

  it('places Text-to-Voice in the Workspace group, after Script Writer and before Cross Posting', () => {
    const writer = sidebar.indexOf('name: "Script Writer"');
    const ttv = sidebar.indexOf('name: "Text-to-Voice"');
    const cross = sidebar.indexOf('name: "Cross Posting"');
    expect(writer).toBeGreaterThan(-1);
    expect(ttv).toBeGreaterThan(writer);
    expect(cross).toBeGreaterThan(ttv);
  });

  it('does not gate Text-to-Voice on ownership (live for any signed-in user)', () => {
    expect(sidebar).not.toContain('item.href === "/text-to-voice"');
    expect(sidebar).not.toContain('isTextToVoiceOwner');
    expect(sidebar).not.toContain('Text-to-Voice — Coming Soon');
  });

  it('uses the Waveform icon from the existing Phosphor set (same as Voiceover Studio)', () => {
    expect(sidebar).toContain('Waveform');
  });

  it('renders the entry through the shared NavGroups (desktop sidebar + mobile drawer)', () => {
    // Both Sidebar and MobileSidebar render NavGroups from this file,
    // so one NAV entry covers both — pin that neither renders its own
    // nav list.
    expect(sidebar).toContain('NavGroups collapsed={isCollapsed}');
    expect(sidebar).toContain('NavGroups collapsed={false} onNavigate={close}');
  });
});

describe('Text-to-Voice route', () => {
  const routePath = path.resolve(process.cwd(), 'src', 'app', '(main)', 'text-to-voice', 'page.tsx');
  const route = readFileSync(routePath, 'utf8');

  it('exists as its own route', () => {
    expect(existsSync(routePath)).toBe(true);
  });

  it('renders the existing voiceover UI (no rebuild, no duplicate feature)', () => {
    expect(route).toContain('import("../studio/voiceover/voiceoverClient")');
    expect(route).toContain('ssr: false');
    expect(route).toContain('<VoiceoverStudioPage initialVoice={params.voice} />');
  });

  it('has no gate and no Coming Soon state', () => {
    expect(route).not.toContain('canUseCrossPosting');
    expect(route).not.toContain('Coming Soon');
    expect(route).not.toContain('isCrossPostOwner');
  });

  it('is a protected route in middleware (signed-out visitors redirect to /login)', () => {
    // Same pattern as /script-writer and /studio: the tool page is for
    // signed-in users only. Caught live 2026-12-06 — the first deploy
    // served /text-to-voice as 200 signed-out because the route was
    // missing from this list.
    const middleware = readFileSync(path.resolve(process.cwd(), 'src', 'middleware.ts'), 'utf8');
    expect(middleware).toContain("pathname.startsWith('/text-to-voice')");
  });
});
