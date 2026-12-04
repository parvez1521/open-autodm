/**
 * Programmatic SEO batch 5 (2026-12-05, Tier 3 first 7) — pins
 * for ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 7 new URLs (69 total).
 *  - /alternatives links to all 7 live alternatives pages.
 *  - /instagram-dm-automation-for-agencies is distinct from
 *    /for-agencies: per-client automations, per-account pricing
 *    (Starter 1, Growth 3, Pro 5 accounts).
 *  - Gate 6 is vacuous for this batch: no competitor prices or
 *    features are claimed anywhere — audience pages only.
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
    slug: "alternatives",
    title: "Instagram Automation Alternatives | OpenDM",
    meta: "Compare the best alternatives to ManyChat, Chatfuel, MobileMonkey and more. OpenDM is the simple, Meta-approved option for Instagram DMs.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-coaches",
    title: "Instagram DM Automation for Coaches",
    meta: "Coaches: automate Instagram DMs to book discovery calls and deliver freebies. Comment a keyword, get the DM — no manual replies needed.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "instagram-dm-automation-for-agencies",
    title: "Instagram DM Automation for Agencies",
    meta: "Agencies: run Instagram DM automation for clients from one place. Comment-to-DM, keyword replies and lead delivery — per client, per account.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-real-estate",
    title: "Instagram DM Automation for Real Estate",
    meta: "Realtors: automate Instagram DMs to share listings and book site visits. A comment with a keyword sends the details — while you are out showing homes.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-fitness",
    title: "Instagram DM Automation for Fitness Coaches",
    meta: "Fitness coaches: automate Instagram DMs to send workout plans, diet charts and trial class links. Comment a keyword, the DM goes out instantly.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-restaurants",
    title: "Instagram DM Automation for Restaurants",
    meta: "Restaurants: automate Instagram DMs to share menus, table booking links and daily offers. A comment sends the menu — no more missed enquiries.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-course-creators",
    title: "Instagram DM Automation for Course Creators",
    meta: "Course creators: automate Instagram DMs to deliver free lessons and enrol students. Comment a keyword, the lesson link arrives by DM.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
];

describe("programmatic SEO batch 5 — Tier 3 first 7 pages", () => {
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
        // non-feature (the /alternatives FAQ does this); no page may
        // present them as available features.
        expect(src).not.toMatch(/automate (TikTok|WhatsApp) DMs/i);
        expect(src).not.toContain("Story auto-reply");
        expect(src).not.toContain("auto-DM to new followers");
        expect(src).not.toContain("bulk DM");
      });
    });
  }

  it("sitemap lists all 7 new URLs (69 total)", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(69);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/alternatives — the index links every live alternatives page", () => {
  const src = read("src/app/alternatives/page.tsx");

  it("links all 7 live alternatives pages", () => {
    for (const href of [
      "/alternatives/manychat",
      "/alternatives/best-instagram-dm-automation-tools",
      "/alternatives/mobilemonkey",
      "/alternatives/chatfuel",
      "/alternatives/instachamp",
      "/alternatives/linkdm",
      "/alternatives/replykaro",
    ]) {
      expect(src).toContain(href);
    }
  });

  it("states TikTok/WhatsApp DM automation only as a non-feature", () => {
    expect(src).toContain("does not automate TikTok or WhatsApp DMs");
  });
});

describe("/instagram-dm-automation-for-agencies — per-client, per-account", () => {
  const src = read("src/app/instagram-dm-automation-for-agencies/page.tsx");

  it("frames automations as per client and per campaign", () => {
    expect(src).toContain("One automation per client, per campaign");
    expect(src).toContain("never triggers client B");
  });

  it("states the per-account pricing (Starter 1, Growth 3, Pro 5)", () => {
    expect(src).toContain("Starter covers 1 account, Growth 3 accounts, Pro 5 accounts");
  });

  it("reports honestly — each automation shows how many DMs it sent", () => {
    expect(src).toContain("Each automation shows how many DMs it sent");
  });
});
