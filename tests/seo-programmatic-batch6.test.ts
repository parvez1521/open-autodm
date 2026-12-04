/**
 * Programmatic SEO batch 6 (2026-12-05, Tier 3 final 4) — pins
 * for ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 4 new URLs (69 total).
 *  - /features/dm-share-trigger is Reel-only, never filters on
 *    keywords, and sends one DM per person per automation
 *    (verified against src/lib/automation/processWebhook.ts
 *    and src/lib/automation/processJob.ts).
 *  - /features/waitlist-automation runs on the real Waitlist
 *    template (src/lib/automation/templates.ts, dm-reply flow
 *    on keyword WAITLIST) and states honestly that OpenDM
 *    delivers the signup link — it does not store the waitlist
 *    or send launch-day emails.
 *  - /features/instagram-dm-analytics describes only what the
 *    real /analytics section shows (GET /api/analytics):
 *    Triggers total, DMs delivered, failed count, per-day
 *    charts, per-automation table, date range, channel and
 *    per-account filters.
 *  - /features/manage-multiple-instagram-accounts states the
 *    per-plan limits from src/lib/billing/catalogue.ts
 *    (Free 1, Starter 1, Growth 3, Pro 5, Enterprise 25).
 *  - Gate 6 is vacuous for this batch: no competitor prices or
 *    features are claimed anywhere — feature pages only.
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import sitemap from "@/app/sitemap";

const read = (rel: string) =>
  fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");

const PAGES: {
  slug: string;
  title: string;
  meta: string;
  jsonLd: string[];
}[] = [
  {
    slug: "features/waitlist-automation",
    title: "Instagram Waitlist Automation via DM",
    meta: "Build an Instagram waitlist on autopilot: comment \\\"WAITLIST\\\" and the signup link arrives by DM. Launches, drops and courses — no manual replies.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "features/dm-share-trigger",
    title: "Instagram DM Share Trigger, Explained",
    meta: "When someone shares your Reel, OpenDM can DM them automatically. The share trigger, explained — setup, examples and limits.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "features/instagram-dm-analytics",
    title: "Instagram DM Analytics: Track What Works",
    meta: "Instagram DM analytics in OpenDM: see which automations get replies, which posts drive DMs, and where your leads come from.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "features/manage-multiple-instagram-accounts",
    title: "Manage Multiple Instagram Accounts in OpenDM",
    meta: "Manage multiple Instagram accounts from one OpenDM workspace: separate automations per account, per page — no logging in and out.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
];

describe("programmatic SEO batch 6 — Tier 3 final 4 pages", () => {
  for (const page of PAGES) {
    describe(`/${page.slug}`, () => {
      const src = read(`src/app/${page.slug}/page.tsx`);

      it("uses the plan's exact title (≤ 60 chars)", () => {
        expect(page.title.length).toBeLessThanOrEqual(60);
        expect(src).toContain(`const PAGE_TITLE = "${page.title}"`);
      });

      it("uses the plan's exact meta description (≤ 160 chars)", () => {
        expect(page.meta.length).toBeLessThanOrEqual(160);
        expect(src).toContain(page.meta);
      });

      it("has exactly one H1 and a self-canonical", () => {
        expect(src.match(/<h1[\s>]/g)?.length).toBe(1);
        expect(src).toContain("alternates: { canonical: PAGE_PATH }");
      });

      it("renders the plan's JSON-LD components", () => {
        for (const component of page.jsonLd) {
          expect(src, component).toContain(`<${component}`);
        }
      });

      it("states the Free plan's 1,000 DMs/month cap", () => {
        expect(src).toContain("1,000");
      });

      it("never claims Meta Verified", () => {
        expect(src).not.toContain("Meta Verified");
      });

      it("never links to /unlimited-auto-dm", () => {
        expect(src).not.toContain('href="/unlimited-auto-dm"');
      });

      it("never claims a removed cross-posting platform", () => {
        // X, Pinterest and LinkedIn were removed from Cross Posting
        // (2026-12-05); no new page may present them as available.
        expect(src).not.toMatch(/Cross [Pp]osting[^<]*(X|Pinterest|LinkedIn)/);
        expect(src).not.toContain("LinkedIn");
        expect(src).not.toContain("Pinterest");
      });

      it("never claims a feature OpenDM does not have", () => {
        // TikTok/WhatsApp DM automation may only appear as a stated
        // non-feature; no page may present them as available features.
        expect(src).not.toMatch(/automate (TikTok|WhatsApp) DMs/i);
        expect(src).not.toContain("Story auto-reply");
        expect(src).not.toContain("auto-DM to new followers");
        expect(src).not.toContain("bulk DM");
      });
    });
  }

  it("sitemap lists all 4 new URLs (69 total)", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(69);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/features/dm-share-trigger — Reel-only, no keywords, once per person", () => {
  const src = read("src/app/features/dm-share-trigger/page.tsx");

  it("states the trigger is Reel-only", () => {
    expect(src).toContain("Reels only");
    expect(src).toContain("Sharing a photo post or a carousel does not trigger it");
  });

  it("states keywords never filter the share trigger", () => {
    expect(src).toContain("never filters on keywords");
  });

  it("states one DM per person per automation", () => {
    expect(src).toContain("one DM per person per automation");
  });
});

describe("/features/waitlist-automation — honest framing, real template", () => {
  const src = read("src/app/features/waitlist-automation/page.tsx");

  it("names the real Waitlist template and its keyword", () => {
    expect(src).toContain("Waitlist template");
    expect(src).toContain("WAITLIST");
  });

  it("states OpenDM delivers the link and does not store the waitlist", () => {
    expect(src).toContain("it does not store the waitlist");
    expect(src).toContain("does not send launch-day emails");
  });
});

describe("/features/instagram-dm-analytics — only what the real page shows", () => {
  const src = read("src/app/features/instagram-dm-analytics/page.tsx");

  it("names the real totals and charts", () => {
    expect(src).toContain("how many times an automation fired");
    expect(src).toContain("how many DMs were delivered");
    expect(src).toContain("how many failed");
    expect(src).toContain("per-automation table");
  });

  it("states analytics does not track DM reads", () => {
    expect(src).toContain("not whether someone read a DM");
  });
});

describe("/features/manage-multiple-instagram-accounts — catalogue limits", () => {
  const src = read("src/app/features/manage-multiple-instagram-accounts/page.tsx");

  it("states the per-plan account limits (Free 1, Starter 1, Growth 3, Pro 5)", () => {
    expect(src).toContain("Free and Starter cover 1 account, Growth covers 3 accounts, Pro covers 5 accounts");
  });

  it("states automations are separate per account", () => {
    expect(src).toContain("An automation belongs to one account");
  });
});
