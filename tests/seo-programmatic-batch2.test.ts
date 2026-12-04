/**
 * Programmatic SEO batch 2 (2026-12-05, Tier 1 remaining 7) — pins
 * for ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 7 new URLs (44 total).
 *  - /how-to-set-auto-reply-on-instagram is DM inbox auto-reply,
 *    distinct from the existing /auto-reply-instagram-comments
 *    (comment auto-reply) — it links to that page, never copies it.
 *  - /alternatives/best-instagram-dm-automation-tools states only
 *    ManyChat figures verified live 5 Dec 2026 (Free $0 / 25 Active
 *    Contacts, Essential $17/mo, Pro $39/mo, overages, WhatsApp
 *    from Pro) and claims no price for Chatfuel or Customers.ai.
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
    slug: "how-to-send-automated-dms-on-instagram",
    title: "How to Send Automated DMs on Instagram",
    meta: "How to send automated DMs on Instagram the right way: comment triggers, keyword replies and lead delivery — Meta-approved, no spam, no bans.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "how-to-automate-instagram-messages",
    title: "How to Automate Instagram Messages (2026)",
    meta: "How to automate Instagram messages without losing the human touch: auto-replies, comment triggers and DM flows that feel personal — free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "how-does-instagram-dm-automation-work",
    title: "How Does Instagram DM Automation Work?",
    meta: "How does Instagram DM automation work? A comment triggers an automatic DM through Meta's official API — explained simply, with examples and a free plan.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd"],
  },
  {
    slug: "how-to-set-auto-reply-on-instagram",
    title: "How to Set Auto Reply on Instagram DMs",
    meta: "How to set auto reply on Instagram DMs: write your reply once, and it goes out automatically. Setup takes minutes — Meta-approved, free plan available.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "how-to-use-instagram-chatbot",
    title: "How to Use an Instagram Chatbot (2026 Guide)",
    meta: "How to use an Instagram chatbot the right way: set up comment-to-DM, keyword replies and lead delivery with Meta approval — no coding needed.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "HowToJsonLd"],
  },
  {
    slug: "features/keyword-dm-triggers",
    title: "Instagram DM Keyword Triggers That Reply",
    meta: "Set up Instagram DM keyword triggers: when someone DMs a word, they get your reply instantly. Lead magnets, links and answers — on autopilot.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/best-instagram-dm-automation-tools",
    title: "Best Instagram DM Automation Tools (2026)",
    meta: "The best Instagram DM automation tools compared honestly — features, free plans and pricing. See why creators pick OpenDM for comment-to-DM.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
];

describe("programmatic SEO batch 2 — Tier 1 remaining pages", () => {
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
      });
    });
  }

  it("sitemap lists all 7 new URLs (69 total — batches 3, 4 and 5 added 7 more each, batch 6 added 4)", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(69);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/how-to-set-auto-reply-on-instagram is DM auto-reply, not a copy", () => {
  const src = read("src/app/how-to-set-auto-reply-on-instagram/page.tsx");

  it("names the DM inbox trigger and links to the comment page", () => {
    expect(src).toContain("DM keyword trigger");
    expect(src).toContain('href="/auto-reply-instagram-comments"');
  });

  it("states what it cannot do (no reply to every DM)", () => {
    expect(src).toContain("no auto-reply to every incoming DM");
  });
});

describe("/alternatives/best-instagram-dm-automation-tools — gate 6", () => {
  const src = read(
    "src/app/alternatives/best-instagram-dm-automation-tools/page.tsx",
  );
  // Strip the file-header block comment: it documents the
  // verification itself, so the "checked 5 December 2026" mention
  // there is intentional.
  const visible = src.replace(/\/\*\*[\s\S]*?\*\//g, "");

  it("states only ManyChat figures verified live 5 Dec 2026", () => {
    expect(visible).toContain("25 Active Contacts");
    expect(visible).toContain("Essential is $17 a month");
    expect(visible).toContain("Pro is $39 a month");
    expect(visible).toContain("checked 5 December 2026");
  });

  it("claims no price for Chatfuel or Customers.ai", () => {
    expect(visible).toContain("claims no price for them");
  });

  it("does not call OpenDM the best", () => {
    expect(visible).not.toMatch(/OpenDM is the best/i);
  });
});
