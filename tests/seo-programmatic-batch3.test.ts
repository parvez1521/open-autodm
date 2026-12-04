/**
 * Programmatic SEO batch 3 (2026-12-05, Tier 2 first 7) — pins
 * for ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 7 new URLs (51 total).
 *  - /lead-magnet-ideas-for-instagram is ideas/examples, distinct
 *    from the existing /instagram-dm-lead-magnet-delivery
 *    (delivery) — it links to that page, never copies it.
 *  - /instagram-dm-templates is DM message copy only, distinct
 *    from the existing /templates (general templates page).
 *  - /cross-post-instagram-to-facebook states Facebook live,
 *    Instagram/YouTube coming soon, and never names a removed
 *    cross-posting platform as available.
 *  - /for-ecommerce frames order updates honestly: a buyer asks
 *    TRACK and the tracking link arrives by DM — no store
 *    integration that pushes order status is claimed.
 *  - /features/giveaway-automation states OpenDM does not pick
 *    winners — the draw is run by the creator.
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
    slug: "lead-magnet-ideas-for-instagram",
    title: "Lead Magnet Ideas for Instagram (with Examples)",
    meta: "Lead magnet ideas for Instagram that actually get comments: checklists, free lessons, templates and discount codes — plus how to deliver each one by DM.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
  {
    slug: "instagram-dm-automation-examples",
    title: "Instagram DM Automation Examples (Real Flows)",
    meta: "Instagram DM automation examples that work: lead magnet delivery, giveaways, waitlists and course sales — each with the exact comment trigger to copy.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
  {
    slug: "what-is-instagram-automation",
    title: "What Is Instagram Automation? (Simple Guide)",
    meta: "What is Instagram automation, in plain words: tools that reply to comments and DMs for you. What is safe, what is not, and where OpenDM fits.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
  {
    slug: "features/giveaway-automation",
    title: "Instagram Giveaway Automation (Comment to DM)",
    meta: "Run Instagram giveaways without the DM backlog: comments trigger automatic DMs with entry links. Fair, fast and Meta-approved.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "cross-post-instagram-to-facebook",
    title: "Cross Post Instagram to Facebook Automatically",
    meta: "Cross post Instagram to Facebook automatically with OpenDM: Reels and posts go to your Page without re-uploading. Free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "instagram-dm-templates",
    title: "Instagram DM Templates That Get Replies",
    meta: "Instagram DM templates that get replies: lead magnet delivery, giveaway entries, waitlists and FAQs — copy, paste and adapt them.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
  {
    slug: "for-ecommerce",
    title: "Instagram DM Automation for Ecommerce",
    meta: "Ecommerce stores: turn Instagram comments into orders. Auto-DM product links, discount codes and order updates — no missed sales in the comments.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
];

describe("programmatic SEO batch 3 — Tier 2 first pages", () => {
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
    });
  }

  it("sitemap lists all 7 new URLs (69 total — batches 4 and 5 added 7 more each, batch 6 added 4)", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(69);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/lead-magnet-ideas-for-instagram is ideas, not delivery", () => {
  const src = read("src/app/lead-magnet-ideas-for-instagram/page.tsx");

  it("lists 10 ideas and links to the delivery page", () => {
    expect(src).toContain("10 ideas");
    expect(src).toContain('href="/instagram-dm-lead-magnet-delivery"');
  });
});

describe("/instagram-dm-templates is DM copy only", () => {
  const src = read("src/app/instagram-dm-templates/page.tsx");

  it("states the 3-line rule and links to the general templates page", () => {
    expect(src).toContain("3-line rule");
    expect(src).toContain('href="/templates"');
  });
});

describe("/cross-post-instagram-to-facebook — platform honesty", () => {
  const src = read("src/app/cross-post-instagram-to-facebook/page.tsx");

  it("states Facebook live and Instagram/YouTube coming soon", () => {
    expect(src).toContain("Facebook is live now");
    expect(src).toContain("Instagram and YouTube cross-posting is coming soon");
  });

  it("states the 50 MB video limit", () => {
    expect(src).toContain("50 MB");
  });
});

describe("/for-ecommerce — order updates framed honestly", () => {
  const src = read("src/app/for-ecommerce/page.tsx");

  it("says the buyer asks TRACK and the link arrives by DM", () => {
    expect(src).toContain("TRACK");
    expect(src).toContain("does not push order updates on its own");
  });
});

describe("/features/giveaway-automation — no winner picker claim", () => {
  const src = read("src/app/features/giveaway-automation/page.tsx");

  it("states OpenDM does not pick the winner", () => {
    expect(src).toContain("does not pick the winner");
  });
});

describe("/what-is-instagram-automation — Hindi section", () => {
  const src = read("src/app/what-is-instagram-automation/page.tsx");

  it("answers the Roman-Hindi query in plain words", () => {
    expect(src).toContain("Automation tool kya hai?");
  });
});
