/**
 * Light mode toggle (owner directive, 2026-12-06 ~18:02 IST:
 * "light mode toggle bhi add kar bhai nahi hai abhi usme").
 * Supersedes the 2026-11-10 dark-only rule: the site now has a
 * real light theme behind a toggle. Dark stays the default on
 * first visit; the choice persists in localStorage under the
 * "opendm-theme" key and a pre-paint script applies it before
 * first paint (no flash, no cookie needed).
 *
 * These pins keep the two token sets from drifting, keep the
 * toggle on every header, and keep the pre-paint script honest
 * (its behaviour is executed here in a vm sandbox, not just
 * string-matched).
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { themeScript, THEME_STORAGE_KEY } from "@/components/theme/theme-script";

const ROOT = path.resolve(process.cwd(), "src");
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function runThemeScript(stored: string | null | "throw"): Set<string> {
  const classes = new Set<string>();
  const sandbox = {
    document: {
      documentElement: {
        classList: {
          add: (c: string) => classes.add(c),
          remove: (...cs: string[]) => cs.forEach((c) => classes.delete(c)),
        },
      },
    },
    localStorage: {
      getItem: (_k: string) => {
        if (stored === "throw") throw new Error("storage denied");
        return stored;
      },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(themeScript, sandbox);
  return classes;
}

describe("light mode — token layer (2026-12-06)", () => {
  const css = read("app/globals.css");

  it(":root carries the light tokens", () => {
    expect(css).toContain("--background: #FAF9F5;");
    expect(css).toContain("--foreground: #17171A;");
    expect(css).toContain("--card: #FFFFFF;");
    expect(css).toContain("--popover: #FFFFFF;");
    expect(css).toContain("--muted: #F0EFE9;");
    // Muted text clears AA on the light ground (~7.3:1).
    expect(css).toContain("--muted-foreground: #5C5C55;");
    expect(css).toContain("--border: #E4E3DB;");
    // Light theme's red (white text holds 4.6:1 on it).
    expect(css).toContain("--destructive: #DC2626;");
    expect(css).toContain("color-scheme: light;");
  });

  it(".dark carries the dark tokens (unchanged values)", () => {
    const darkBlock = css.slice(css.indexOf(".dark {"));
    expect(darkBlock).toContain("--background: #141412;");
    expect(darkBlock).toContain("--foreground: #FFFFEB;");
    expect(darkBlock).toContain("--card: #121215;");
    expect(darkBlock).toContain("--popover: #232320;");
    expect(darkBlock).toContain("--muted-foreground: #D6D6DE;");
    expect(darkBlock).toContain("--border: #2F2F37;");
    expect(darkBlock).toContain("--destructive: #EF4444;");
    expect(darkBlock).toContain("color-scheme: dark;");
  });

  it("brand accents are identical in both themes", () => {
    expect(css).toContain("--primary: #F97316;");
    expect(css).toContain("--accent: #EC4899;");
    expect(css).toContain("--ring: #F97316;");
    expect(css).toContain("--color-side: #F97316;");
    expect(css).toContain("--color-emerald-accent: #34D399;");
    expect(css).not.toContain("#F0D7FF");
  });

  it("theme-dependent chrome follows the tokens, not hardcoded dark hexes", () => {
    // Placeholder ink is a per-theme token now.
    expect(css).toContain("--placeholder: #6E6E67;");
    expect(css).toContain("--placeholder: #CFCFD8;");
    expect(css).toContain("color: var(--placeholder);");
    // Scrollbar track follows the page ground.
    expect(css).toContain("background: var(--background);");
    // Intro sheet follows the page ground in both themes.
    expect(css).toContain(
      ".oadm-intro [data-sheet] { position: absolute; inset: 0; background: var(--background);",
    );
    // Hero sweep anchors on the foreground token (cream in dark,
    // near-black in light) so it reads in both themes.
    expect(css).toContain(
      "background: linear-gradient(90deg, var(--foreground), #F97316, #34D399, var(--foreground));",
    );
  });
});

describe("light mode — provider, persistence, no-flash (2026-12-06)", () => {
  it("the provider defaults to dark, never follows the system, and stores under opendm-theme", () => {
    const providers = read("components/providers/Providers.tsx");
    expect(providers).toContain('defaultTheme="dark"');
    expect(providers).toContain('enableSystem={false}');
    expect(providers).toContain('storageKey="opendm-theme"');
    expect(providers).not.toContain("forcedTheme");
  });

  it("the storage key is one constant, shared by the provider and the pre-paint script", () => {
    expect(THEME_STORAGE_KEY).toBe("opendm-theme");
    expect(themeScript).toContain('localStorage.getItem("opendm-theme")');
  });

  it("the root layout runs the theme script before first paint", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toContain("themeScript");
    expect(layout).toContain("dangerouslySetInnerHTML={{ __html: themeScript }}");
    // The theme script precedes the intro script in <head>.
    expect(layout.indexOf("__html: themeScript")).toBeLessThan(
      layout.indexOf("__html: introScript"),
    );
  });

  it("the pre-paint script applies the stored theme (executed, not string-matched)", () => {
    expect(runThemeScript("light")).toEqual(new Set(["light"]));
    expect(runThemeScript("dark")).toEqual(new Set(["dark"]));
    // First visit (nothing stored) and garbage both land on dark.
    expect(runThemeScript(null)).toEqual(new Set(["dark"]));
    expect(runThemeScript("system")).toEqual(new Set(["dark"]));
    // Storage denied (private mode) still lands on dark, never throws.
    expect(runThemeScript("throw")).toEqual(new Set(["dark"]));
  });

  it("the toggle flips the theme and labels the action", () => {
    const toggle = read("components/ui/ThemeToggle.tsx");
    expect(toggle).toContain("useTheme");
    expect(toggle).toContain('setTheme(isLight ? "dark" : "light")');
    expect(toggle).toContain('aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}');
    expect(toggle).toContain("Moon");
    expect(toggle).toContain("Sun");
  });
});

describe("light mode — toggle placement (2026-12-06)", () => {
  it("the toggle sits in the public header, the saas header, the legal header and the dashboard topbar", () => {
    expect(read("components/ui/PublicHeader.tsx")).toContain("<ThemeToggle />");
    expect(read("app/(saas)/layout.tsx")).toContain("<ThemeToggle />");
    expect(read("components/legal/LegalLayout.tsx")).toContain("<ThemeToggle />");
    expect(read("components/dashboard/Topbar.tsx")).toContain("<ThemeToggle />");
    // Brand-kit, support and login headers carry it too.
    expect(read("app/brand-kit/page.tsx")).toContain("<ThemeToggle />");
    expect(read("app/support/page.tsx")).toContain("<ThemeToggle />");
    expect(read("app/login/page.tsx")).toContain("<ThemeToggle />");
  });

  it("the landing page and every SEO page use the shared public header", () => {
    expect(read("components/home/LandingPage.tsx")).toContain("<PublicHeader links={NAV_LINKS} />");
    // No mirrored header survives anywhere in src.
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : [p];
      });
    const tsx = walk(ROOT).filter((f) => f.endsWith(".tsx"));
    for (const f of tsx) {
      expect(fs.readFileSync(f, "utf8")).not.toContain("mirrors the landing chrome");
    }
    // 57 SEO pages + the landing page import PublicHeader.
    const users = tsx.filter((f) => fs.readFileSync(f, "utf8").includes("PublicHeader"));
    expect(users.length).toBeGreaterThanOrEqual(58);
  });

  it("analytics charts follow the resolved theme (light steps exist and are used)", () => {
    const page = read("app/(main)/analytics/page.tsx");
    expect(page).toContain("useTheme");
    expect(page).toContain('const colors = isLight ? PALETTE.light : PALETTE.dark;');
    expect(page).toContain('const gridStroke = isLight ? "#E4E3DB" : "#2E2E2A";');
    expect(page).toContain('const surface = isLight ? "#FFFFFF" : "#1C1C1A";');
  });
});
