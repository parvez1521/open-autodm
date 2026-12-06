/**
 * Full dark theme (owner directive, 2026-11-10 ~01:32 IST:
 * "Poori site bhi dark kar do"). Supersedes the cream/light Open
 * Caption restyle of 2026-11-09 for Open AutoDM: the site runs
 * the dark system the owner approved on Open Caption — warm
 * near-black #141412 ground, #1C1C1A / #232320 surfaces, cream
 * #FFFFEB text, logo accents (pink #EC4899, emerald #34D399,
 * orange #F97316 — theme rework 2026-12-01, was lavender #F0D7FF
 * and amber #FFA946). Typography and all restyle animations
 * stay; the logo is the orange-to-pink gradient (owner order
 * 2026-11-30).
 *
 * SUPERSEDED in part by the light-mode toggle (owner directive,
 * 2026-12-06 ~18:02 IST): dark is still the DEFAULT, but the
 * site is no longer dark-only — :root now carries the light
 * tokens and .dark carries the dark tokens below. The pins here
 * keep the dark token set (and the dark default) from drifting;
 * the light side is pinned in
 * tests/light-mode-toggle-2026-12-06.test.ts.
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "src");
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

describe("dark theme — token layer (2026-11-10)", () => {
  const css = read("app/globals.css");

  it(".dark carries the dark tokens (light lives in :root since 2026-12-06)", () => {
    const darkBlock = css.slice(css.indexOf(".dark {"));
    expect(darkBlock).toContain("--background: #141412;");
    expect(darkBlock).toContain("--foreground: #FFFFEB;");
    // Contrast step-up from the 2026-11-12 UI fix port: card
    // #1C1C1A -> #121215, muted text #A9A99C -> #B9B9C2, borders
    // #2E2E2A -> #2F2F37. 2026-11-13 contrast lift: muted text
    // #B9B9C2 -> #D6D6DE (9.5:1 -> 12.8:1 on ground) so secondary
    // text clears AA on every surface. Ground, ink and accents
    // are unchanged.
    expect(darkBlock).toContain("--card: #121215;");
    expect(darkBlock).toContain("--popover: #232320;");
    expect(darkBlock).toContain("--muted-foreground: #D6D6DE;");
    expect(darkBlock).toContain("--border: #2F2F37;");
  });

  it("accents match the logo pink/orange identity (theme rework 2026-12-01)", () => {
    expect(css).toContain("--color-side: #F97316;");
    expect(css).toContain("--color-emerald-accent: #34D399;");
    expect(css).toContain("--color-orange-accent: #F97316;");
    expect(css).toContain("--primary: #F97316;");
    expect(css).toContain("--accent: #EC4899;");
    expect(css).toContain("--ring: #F97316;");
    // No lavender survives in the theme tokens.
    expect(css).not.toContain("#F0D7FF");
    expect(css).not.toContain("#FFA946");
  });

  it("the sand scale is inverted (dark end first)", () => {
    expect(css).toContain("--color-sand-50: #141412;");
    expect(css).toContain("--color-sand-900: #FFFFEB;");
  });

  it("brand intro sheet and hero sweep follow the theme tokens", () => {
    expect(css).toContain(
      ".oadm-intro [data-sheet] { position: absolute; inset: 0; background: var(--background);",
    );
    // Sweep anchor: the foreground token (cream in dark, near-black
    // in light) since the 2026-12-06 light mode.
    expect(css).toContain(
      "background: linear-gradient(90deg, var(--foreground), #F97316, #34D399, var(--foreground));",
    );
    // Conic CTA ring keeps a visible light stop on dark.
    expect(css).toContain("#EC4899, #FFFFEB, #F97316");
  });
});

describe("dark theme — pinning and surfaces (2026-11-10)", () => {
  it("the theme provider defaults to dark and never follows the system (light mode, 2026-12-06)", () => {
    const providers = read("components/providers/Providers.tsx");
    expect(providers).toContain('defaultTheme="dark"');
    expect(providers).toContain("enableSystem={false}");
    expect(providers).not.toContain("forcedTheme");
  });

  it("the theme toggle is present on every header (light mode, 2026-12-06)", () => {
    for (const f of [
      "components/ui/PublicHeader.tsx",
      "components/dashboard/Topbar.tsx",
      "components/legal/LegalLayout.tsx",
    ]) {
      expect(read(f)).toContain("ThemeToggle");
    }
    // The toggle component exists (the 2026-11-10 pass had deleted it).
    expect(
      fs.existsSync(path.join(ROOT, "components/ui/ThemeToggle.tsx")),
    ).toBe(true);
  });

  it("the sidebar's active item pairs the logo gradient with obsidian text (theme rework 2026-12-01)", () => {
    const sidebar = read("components/dashboard/Sidebar.tsx");
    expect(sidebar).toContain("bg-[linear-gradient(120deg,#F97316,#EC4899)] text-obsidian font-semibold");
    expect(sidebar).not.toContain("bg-side text-obsidian font-semibold");
    expect(sidebar).not.toContain("bg-side text-foreground");
  });

  it("the OG image renders on the dark ground", () => {
    const og = read("app/opengraph-image.tsx");
    expect(og).toContain('backgroundColor: "#141412"');
    expect(og).toContain('color: "#FFFFEB"');
  });

  it("analytics uses the validated per-mode chart steps, following the theme", () => {
    const page = read("app/(main)/analytics/page.tsx");
    expect(page).toContain("const colors = isLight ? PALETTE.light : PALETTE.dark;");
    expect(page).toContain('const gridStroke = isLight ? "#E4E3DB" : "#2E2E2A";');
  });

  it("the logo mark is the orange-to-pink gradient (owner order 2026-11-30)", () => {
    // Owner order 2026-11-30 supersedes the 2026-11-12 solid-orange
    // pin: the mark is now an orange (#F97316) to pink (#EC4899)
    // gradient bubble with a white bolt, and the wordmark still
    // accents autoDM in orange.
    const logo = read("components/ui/Logo.tsx");
    expect(logo).toContain("linearGradient");
    expect(logo).toContain('stopColor="#F97316"');
    expect(logo).toContain('stopColor="#EC4899"');
    expect(logo).toContain('text-[#F97316]');
  });
});
