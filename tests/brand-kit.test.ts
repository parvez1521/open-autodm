/**
 * Brand Kit page (owner, 2026-12-03): /brand-kit shows the logo,
 * colours, typography and usage rules — every value read from the
 * codebase, never guessed. The page renders from src/lib/brand.ts,
 * which itself reads the logo constants and the dark tokens.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import {
  BRAND_COLORS,
  BRAND_FONTS,
  BRAND_GRADIENT,
  BRAND_ORANGE,
  BRAND_PINK,
  BRAND_VOICE,
} from '@/lib/brand';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

function readPublic(rel: string): Buffer {
  return readFileSync(path.resolve(process.cwd(), 'public', rel));
}

describe('Brand Kit — values match the codebase sources of truth', () => {
  it('orange and pink are the logo constants — Logo.tsx now imports them from here', () => {
    expect(BRAND_ORANGE).toBe('#F97316');
    expect(BRAND_PINK).toBe('#EC4899');
    const logo = readSrc('components/ui/Logo.tsx');
    expect(logo).toContain("import { BRAND_ORANGE, BRAND_PINK } from '@/lib/brand'");
    expect(logo).toContain('export const OPEN_AUTODM_ORANGE = BRAND_ORANGE');
    expect(logo).toContain('export const OPEN_AUTODM_PINK = BRAND_PINK');
  });

  it('brand gradient is 120deg orange → pink', () => {
    expect(BRAND_GRADIENT).toBe('linear-gradient(120deg, #F97316, #EC4899)');
  });

  it('dark tokens match globals.css', () => {
    const css = readSrc('app/globals.css');
    for (const hex of ['#141412', '#121215', '#1C1C1A', '#232320', '#FFFFEB', '#D6D6DE', '#2F2F37', '#34D399']) {
      expect(css).toContain(hex);
      expect(BRAND_COLORS.some((c) => c.css.includes(hex) || c.hex.includes(hex))).toBe(true);
    }
  });

  it('fonts are the layout.tsx next/font families', () => {
    const layout = readSrc('app/layout.tsx');
    expect(layout).toContain('Plus_Jakarta_Sans');
    expect(layout).toContain('Instrument_Serif');
    expect(BRAND_FONTS.map((f) => f.name)).toEqual([
      'Plus Jakarta Sans',
      'Instrument Serif Italic',
    ]);
  });

  it('brand voice is one line', () => {
    expect(BRAND_VOICE.trim().length).toBeGreaterThan(0);
    expect(BRAND_VOICE).not.toContain('\n');
  });

  it('page renders from the brand module — no hardcoded hex copies', () => {
    const page = readSrc('app/brand-kit/page.tsx');
    expect(page).toContain('BRAND_COLORS');
    expect(page).toContain('BRAND_FONTS');
    expect(page).toContain('BRAND_GRADIENT');
    expect(page).toContain('BRAND_VOICE');
    expect(page).not.toContain('#F97316');
    expect(page).not.toContain('#EC4899');
    expect(page).toContain('/logo.svg');
    expect(page).toContain('/logo-1024.png');
  });

  it('PNG download is a real 1024×1024 PNG', () => {
    expect(existsSync(path.resolve(process.cwd(), 'public', 'logo-1024.png'))).toBe(true);
    const buf = readPublic('logo-1024.png');
    expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(buf.readUInt32BE(16)).toBe(1024);
    expect(buf.readUInt32BE(20)).toBe(1024);
  });

  it('SVG download exists and is the gradient-bubble mark', () => {
    expect(existsSync(path.resolve(process.cwd(), 'public', 'logo.svg'))).toBe(true);
    const svg = readPublic('logo.svg').toString('utf8');
    expect(svg).toContain('#F97316');
    expect(svg).toContain('#EC4899');
  });

  it('footer links to the Brand Kit', () => {
    expect(readSrc('components/home/LandingPage.tsx')).toContain('href="/brand-kit"');
  });

  it('sitemap lists /brand-kit', () => {
    expect(readSrc('app/sitemap.ts')).toContain('"/brand-kit"');
  });

  it('page metadata is set (title, canonical, OG)', () => {
    const page = readSrc('app/brand-kit/page.tsx');
    expect(page).toContain("title: 'Brand Kit'");
    expect(page).toContain("canonical: '/brand-kit'");
    expect(page).toContain("title: 'Brand Kit | open-autoDM'");
  });
});
