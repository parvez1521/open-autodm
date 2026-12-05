/**
 * SiteOne audit fixes (2026-12-04) — pins for the SiteOne Crawler
 * v2.5.1 audit of opendm.in (overall 8.0/10; Security 4.0/10):
 *
 *  1. Security headers: HSTS on every page; X-Powered-By removed.
 *  2. Session/display cookies carry the Secure flag (HttpOnly is
 *     deliberately NOT set on either — both cookies are read by
 *     client JS: the Supabase session by @supabase/ssr's browser
 *     client, the geo cookie by useDisplayCurrency).
 *  3. /_next/static assets get immutable long-term caching via
 *     public/_headers (Cloudflare Workers Static Assets).
 *  4. Every title <= 60 chars and every description 50-160 chars.
 *  5. /get-started has an H1; /login has no h2 before its h1.
 *  6. Hero image is WebP (69 kB vs 147 kB JPEG).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import {
  AUTO_DM_DESCRIPTION,
  AUTO_DM_TITLE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  PRICING_DESCRIPTION,
} from "@/lib/seo/schema";

const read = (rel: string) =>
  fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");

/** Extract a (possibly multiline) double-quoted string const by name. */
function stringConst(src: string, name: string): string {
  const m = src.match(new RegExp(`${name}\\s*=\\s*"([\\s\\S]*?)"\\s*;`));
  if (!m) throw new Error(`const ${name} not found`);
  return m[1] as string;
}

const TEMPLATE_SUFFIX = " | open-autoDM";

describe("SiteOne 2026-12-04 — titles fit 60 chars", () => {
  it("home title is 60 chars or fewer (suffix already included)", () => {
    expect(HOME_TITLE.length).toBeLessThanOrEqual(60);
  });

  it("template titles are 60 chars or fewer once rendered", () => {
    const rendered = [
      `${AUTO_DM_TITLE}${TEMPLATE_SUFFIX}`,
      `${stringConst(read("src/app/free-instagram-dm-automation/page.tsx"), "PAGE_TITLE")}${TEMPLATE_SUFFIX}`,
      `${stringConst(read("src/app/alternatives/manychat/page.tsx"), "PAGE_TITLE")}${TEMPLATE_SUFFIX}`,
      `${stringConst(read("src/app/for-agencies/page.tsx"), "TITLE")}${TEMPLATE_SUFFIX}`,
      `${stringConst(read("src/app/instagram-dm-lead-magnet-delivery/page.tsx"), "TITLE")}${TEMPLATE_SUFFIX}`,
    ];
    for (const title of rendered) {
      expect(title.length, title).toBeLessThanOrEqual(60);
    }
  });
});

describe("SiteOne 2026-12-04 — descriptions are 50-160 chars", () => {
  it("schema descriptions fit", () => {
    for (const d of [HOME_DESCRIPTION, AUTO_DM_DESCRIPTION, PRICING_DESCRIPTION]) {
      expect(d.length).toBeGreaterThanOrEqual(50);
      expect(d.length, d).toBeLessThanOrEqual(160);
    }
  });

  it("page descriptions fit", () => {
    const descs = [
      stringConst(read("src/app/free-instagram-dm-automation/page.tsx"), "PAGE_DESCRIPTION"),
      stringConst(read("src/app/alternatives/manychat/page.tsx"), "PAGE_DESCRIPTION"),
    ];
    for (const d of descs) {
      expect(d.length).toBeGreaterThanOrEqual(50);
      expect(d.length, d).toBeLessThanOrEqual(160);
    }
    // /login description is a literal in the metadata block.
    const login = read("src/app/login/page.tsx");
    expect(login).toContain("Sign in to your open-autoDM console to manage");
    const m = login.match(/description:\s*"([^"]+)"/);
    expect(m, "login description").toBeTruthy();
    expect((m as RegExpMatchArray)[1]?.length).toBeGreaterThanOrEqual(50);
    expect((m as RegExpMatchArray)[1]?.length).toBeLessThanOrEqual(160);
  });
});

describe("SiteOne 2026-12-04 — security headers", () => {
  const config = read("next.config.ts");

  it("sends HSTS on every page", () => {
    expect(config).toContain("Strict-Transport-Security");
    expect(config).toContain("max-age=63072000; includeSubDomains");
  });

  it("does not expose X-Powered-By", () => {
    expect(config).toContain("poweredByHeader: false");
  });

  it("keeps the existing clickjacking / sniffing headers", () => {
    expect(config).toContain("X-Frame-Options");
    expect(config).toContain("frame-ancestors 'none'");
    expect(config).toContain("X-Content-Type-Options");
    expect(config).toContain("Referrer-Policy");
    expect(config).toContain("Permissions-Policy");
  });
});

describe("SiteOne 2026-12-04 — cookies carry Secure", () => {
  const middleware = read("src/middleware.ts");

  it("Supabase session cookie is Secure", () => {
    expect(middleware).toContain("cookieOptions: { secure: true");
  });

  it("geo display cookie is Secure", () => {
    expect(middleware).toContain("secure: true");
  });

  it("geo display cookie is Secure but NOT HttpOnly (client reads it via document.cookie)", () => {
    // Fix (2026-12-05, supersedes the SiteOne 2026-12-04 pin):
    // HttpOnly made the display fall back to the browser timezone,
    // which is not a location signal — a visitor whose IP is
    // outside India but whose Mac runs Asia/Kolkata saw ₹ while
    // checkout refused INR (CURRENCY_MISMATCH banner on /billing).
    // The display-only currency code must stay readable by
    // document.cookie; Secure + SameSite=lax still apply.
    expect(middleware).not.toContain("httpOnly: true");
    expect(middleware).toContain("HttpOnly was WRONG here and is deliberately NOT set");
  });

  it("documents why HttpOnly is not set on the Supabase session cookie", () => {
    // The browser client reads the session from document.cookie,
    // so the Supabase cookie can never be HttpOnly — only the
    // display-only geo cookie carries the flag.
    expect(middleware).toContain("HttpOnly is deliberately NOT set");
  });
});

describe("SiteOne 2026-12-04 — static asset caching", () => {
  it("public/_headers gives _next/static immutable long-term caching", () => {
    const headers = read("public/_headers");
    expect(headers).toContain("/_next/static/*");
    expect(headers).toContain("Cache-Control: public, max-age=31536000, immutable");
  });
});

describe("SiteOne 2026-12-04 — headings", () => {
  it("/get-started has exactly one H1 (the signup form heading)", () => {
    const form = read("src/components/auth/SignupForm.tsx");
    expect(form).toContain("<h1");
    expect(form).toContain("Create your account");
    expect(form).not.toContain("<h2");
  });

  it("/login has no h2 before its h1 (tagline is a paragraph)", () => {
    const login = read("src/app/login/page.tsx");
    expect(login).toContain("<h1");
    expect(login).toMatch(/<p[^>]*>\s*Every comment answered\. Every DM on time\./);
    const h1 = login.indexOf("<h1");
    expect(login.slice(0, h1)).not.toContain("<h2");
  });
});

describe("SiteOne 2026-12-04 — unnamed controls", () => {
  it("the homepage 'Also like the comment' switch has an accessible name", () => {
    // The audit flagged 1 page with an unnamed link/button: the
    // FlowBuilder demo switch on the (dynamic, so not prerendered)
    // homepage had role="switch" + aria-checked but no name. The
    // aria-label matches the visible label beside it.
    const flow = read("src/components/home/FlowBuilder.tsx");
    expect(flow).toContain('aria-label="Also like the comment"');
  });
});

describe("SiteOne 2026-12-04 — modern image formats", () => {
  it("hero is WebP and nothing in src still points at the JPEG", () => {
    expect(
      fs.existsSync(path.join(process.cwd(), "public/images", "hero-comments.webp")),
      "hero-comments.webp",
    ).toBe(true);
    const srcFiles = fs
      .readdirSync(path.join(process.cwd(), "src"), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => path.join(e.parentPath, e.name));
    for (const f of srcFiles) {
      expect(fs.readFileSync(f, "utf8"), f).not.toContain("hero-comments.jpg");
    }
    expect(read("src/lib/landing-images.ts")).toContain("/images/hero-comments.webp");
  });

  it("logo PNG download is kept (brand-kit download asset, not a rendered image)", () => {
    expect(
      fs.existsSync(path.join(process.cwd(), "public", "logo-1024.png")),
      "logo-1024.png",
    ).toBe(true);
  });

  it("hero has an AVIF variant and every usage serves it first via <picture>", () => {
    expect(
      fs.existsSync(path.join(process.cwd(), "public/images", "hero-comments.avif")),
      "hero-comments.avif",
    ).toBe(true);
    const srcFiles = fs
      .readdirSync(path.join(process.cwd(), "src"), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => path.join(e.parentPath, e.name));
    for (const f of srcFiles) {
      const content = fs.readFileSync(f, "utf8");
      if (!content.includes("hero-comments.webp") && !content.includes("HERO_CREATOR_IMG")) continue;
      if (f.endsWith("landing-images.ts")) continue;
      expect(content, f).toContain("<picture");
      expect(content, f).toContain('type="image/avif"');
      expect(content, f).toContain('type="image/webp"');
    }
  });
});

describe("SiteOne 2026-12-04 — recheck round 2: FAQ aria-controls", () => {
  it("a closed FAQ item does not reference a panel that does not exist", () => {
    // The recheck bisect isolated the structural issue to the
    // homepage: the panel renders only when open, but every
    // button carried aria-controls — 4 dangling references.
    const faq = read("src/components/home/FaqSection.tsx");
    expect(faq).toContain("aria-controls={isOpen ? `faq-panel-${i}` : undefined}");
  });
});

describe("SiteOne 2026-12-04 — recheck round 2: remaining long descriptions", () => {
  it("the 4 descriptions the first round missed are all within 50-160 chars", () => {
    const descs = [
      read("src/app/features/comment-to-dm/page.tsx"),
      read("src/app/for-creators/page.tsx"),
      read("src/app/instagram-dm-lead-magnet-delivery/page.tsx"),
      read("src/app/templates/page.tsx"),
    ];
    for (const content of descs) {
      const m = content.match(/const DESCRIPTION =\n\s*"([^"]+)";/);
      expect(m, "DESCRIPTION const").not.toBeNull();
      expect(m![1]!.length).toBeLessThanOrEqual(160);
      expect(m![1]!.length).toBeGreaterThanOrEqual(50);
    }
  });
});

describe("SiteOne 2026-12-04 — recheck round 2: public image caching", () => {
  it("unhashed public images get a 7-day cache (not immutable)", () => {
    const headers = read("public/_headers");
    expect(headers).toContain("/images/*");
    expect(headers).toContain("/logo.svg");
    expect(headers).toContain("/logo-1024.png");
    expect(headers).toContain("Cache-Control: public, max-age=604800");
  });
});
