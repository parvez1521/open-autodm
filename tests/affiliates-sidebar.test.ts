/**
 * Affiliates nav entries (owner directive, 2026-12-03 ~19:48 IST).
 *
 * "Affiliates" appears in both sidebars and points at the signed-in
 * dashboard /affiliates/dashboard — NOT the public marketing page
 * /affiliates. No admin gate: any signed-in user can join the
 * programme (unlike Cross Posting, which is owner-gated).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

describe('Main sidebar — Affiliates entry', () => {
  const sidebar = readSrc('components/dashboard/Sidebar.tsx');

  it('has an Affiliates entry pointing at /affiliates/dashboard', () => {
    expect(sidebar).toContain(
      '{ name: "Affiliates", href: "/affiliates/dashboard", icon: TrendUp, external: false }',
    );
  });

  it('places Affiliates after Cross Posting and before Creator Studio', () => {
    const cross = sidebar.indexOf('name: "Cross Posting"');
    const affiliates = sidebar.indexOf('name: "Affiliates"');
    const studio = sidebar.indexOf('name: "Creator Studio"');
    expect(cross).toBeGreaterThan(-1);
    expect(affiliates).toBeGreaterThan(cross);
    expect(studio).toBeGreaterThan(affiliates);
  });

  it('does not gate Affiliates on ownership (any signed-in user can join)', () => {
    expect(sidebar).not.toContain('item.href === "/affiliates/dashboard"');
    expect(sidebar).not.toContain('isAffiliatesOwner');
  });

  it('uses the TrendUp icon from the existing Phosphor set', () => {
    expect(sidebar).toContain('TrendUp');
  });
});

describe('Studio sidebar — Affiliates entry', () => {
  const nav = readSrc('components/studio/StudioNav.tsx');

  it('has an Affiliates entry in the Grow group pointing at /affiliates/dashboard', () => {
    expect(nav).toContain(
      '{ name: "Affiliates", href: "/affiliates/dashboard", icon: TrendUp }',
    );
    const grow = nav.indexOf('label: "Grow"');
    const affiliates = nav.indexOf('name: "Affiliates"');
    expect(grow).toBeGreaterThan(-1);
    expect(affiliates).toBeGreaterThan(grow);
  });

  it('uses the TrendUp icon from the existing Phosphor set', () => {
    expect(nav).toContain('TrendUp');
  });
});
