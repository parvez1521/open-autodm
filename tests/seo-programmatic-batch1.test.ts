/**
 * Programmatic SEO batch 1 (2026-12-05, Tier 1 top 7) — pins for
 * ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 7 new URLs.
 *  - /unlimited-auto-dm no longer lists "story replies" as a
 *    trigger anywhere in its visible copy (Story auto-reply is not
 *    a feature); it still states the honest limits.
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
    slug: "how-to-set-up-instagram-dm-automation",
    title: "How to Set Up Instagram DM Automation",
    meta: "Learn how to set up Instagram DM automation in minutes: connect your account, pick a keyword, write the DM. No coding, Meta-approved, free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "how-to-set-up-comment-to-dm",
    title: "How to Set Up Comment to DM on Instagram",
    meta: "How to set up comment to DM on Instagram: pick a post, choose a keyword, write the DM. Live in minutes — Meta-approved, free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "auto-dm-for-creators",
    title: "Auto DM for Creators: Instagram Automation",
    meta: "Auto DM for creators: turn Instagram comments into DMs automatically. Send links, freebies and replies while you create — free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "how-to-automate-instagram-dms-free",
    title: "How to Automate Instagram DMs Free (1,000/mo)",
    meta: "How to automate Instagram DMs free: OpenDM’s free plan covers 1,000 DMs a month — enough to start. Setup in minutes, no card, Meta-approved.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "best-instagram-chatbot",
    title: "Best Instagram Chatbot for DMs (2026)",
    meta: "The best Instagram chatbot for DMs, compared honestly: Meta-approved automation vs spammy bots. See what to check before you pick one.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "instagram-dm-automation-india",
    title: "Best Instagram DM Automation Tool in India",
    meta: "The best Instagram DM automation tool in India — made for Indian creators, with ₹ pricing and UPI checkout. Free plan with 1,000 DMs a month.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "comment-dm-meaning",
    title: "Comment DM Meaning Explained (with Hindi)",
    meta: "Comment DM meaning explained: when a creator says “comment DM”, they mean comment a word and get the link by DM. Includes the Hindi meaning and how it works.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
];

describe("programmatic SEO batch 1 — Tier 1 pages", () => {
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
    });
  }

  it("sitemap lists all 7 new URLs", () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/unlimited-auto-dm copy fix (2026-12-05)", () => {
  const src = read("src/app/unlimited-auto-dm/page.tsx");
  // Strip the file-header block comment: it documents the fix
  // itself, so the "story replies" mention there is intentional.
  const visible = src.replace(/\/\*\*[\s\S]*?\*\//g, "");

  it("no longer lists story replies as a trigger in visible copy", () => {
    expect(visible.toLowerCase()).not.toContain("story replies");
  });

  it("still states the honest limits", () => {
    expect(src).toContain("1,000 DMs a month");
    expect(src).toContain("unlimited on paid plans");
    expect(src).toContain("automations are unlimited on every plan");
  });
});
