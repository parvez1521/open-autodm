/**
 * Programmatic SEO batch 4 (2026-12-05, Tier 2 rest 7) — pins
 * for ~/workspace/seo-tools/programmatic-seo/PLAN.md:
 *
 *  - Each page exists with the plan's exact title (≤ 60 chars) and
 *    meta description (≤ 160 chars), exactly one H1, a
 *    self-canonical, and the plan's JSON-LD components (next-seo v7).
 *  - Every page states the Free plan's 1,000 DMs/month cap and
 *    never claims "Meta Verified".
 *  - sitemap.ts lists all 7 new URLs (58 total).
 *  - /for-influencers frames giveaways honestly: OpenDM does not
 *    pick the winner — the creator runs the draw.
 *  - /alternatives/mobilemonkey claims NO Customers.ai price:
 *    sources conflict wildly ($99/$199/$299/$600 starting
 *    points), so the page states there is no single published
 *    price and quotes no figure.
 *  - /alternatives/chatfuel quotes only the help-center figures
 *    verified live 5 Dec 2026 (Business $20/mo, 7-day trial).
 *  - /alternatives/instachamp claims NO Platinum price: the
 *    vendor page lists none and third-party reads disagree.
 *  - /alternatives/linkdm states comment auto-reply is Pro-only
 *    ($19/mo) on LinkDM, verified live 5 Dec 2026.
 *  - /alternatives/replykaro states the verified figures plainly,
 *    including that ReplyKaro's ₹99 Starter undercuts OpenDM's
 *    ₹299 Starter.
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
    slug: "for-small-business",
    title: "Instagram DM Automation for Small Business",
    meta: "Small business owners: automate Instagram DMs without hiring help. Reply to comments, share price lists and book enquiries — free plan to start.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "for-influencers",
    title: "Instagram DM Automation for Influencers",
    meta: "Influencers: automate Instagram DMs to share links, brand deals and freebies. Your comments reply themselves while you post the next Reel.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/mobilemonkey",
    title: "MobileMonkey Alternative for Instagram DM",
    meta: "Looking for a MobileMonkey alternative? OpenDM automates Instagram comment-to-DM with Meta approval — simple setup, no chatbot builder needed.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/chatfuel",
    title: "Chatfuel Alternative: Instagram DM Automation",
    meta: "A simpler Chatfuel alternative for Instagram DMs. OpenDM turns comments into automatic DMs with Meta approval — no flow builder, no coding.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/instachamp",
    title: "InstaChamp Alternative: OpenDM for Instagram",
    meta: "Looking for an InstaChamp alternative? OpenDM automates Instagram DMs from comments and keywords — Meta-approved, with a free plan to start.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/linkdm",
    title: "LinkDM Alternative: Automate Instagram DMs",
    meta: "A LinkDM alternative that does more than links in DMs. OpenDM automates comment-to-DM, keyword replies and lead magnet delivery.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
  {
    slug: "alternatives/replykaro",
    title: "ReplyKaro Alternative for Instagram DMs",
    meta: "Looking for a ReplyKaro alternative? OpenDM automates Instagram comment-to-DM with Meta approval — free plan with 1,000 DMs a month.",
    jsonLd: ["BreadcrumbJsonLd", "FAQJsonLd", "SoftwareApplicationJsonLd"],
  },
];

describe("programmatic SEO batch 4 — Tier 2 rest pages", () => {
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

  it("sitemap lists all 7 new URLs (58 total)", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(58);
    for (const page of PAGES) {
      expect(urls).toContain(`https://opendm.in/${page.slug}`);
    }
  });
});

describe("/for-influencers — giveaways framed honestly", () => {
  const src = read("src/app/for-influencers/page.tsx");

  it("states OpenDM does not pick the winner", () => {
    expect(src).toContain("does not pick the winner");
    expect(src).toContain("the draw is run by the creator");
  });
});

describe("/alternatives/mobilemonkey — no price claimed", () => {
  const src = read("src/app/alternatives/mobilemonkey/page.tsx");

  it("states there is no single published price and quotes no figure", () => {
    expect(src).toContain("There is no single published price for its chat automation");
    expect(src).toContain("no figure is quoted here");
  });

  it("quotes none of the conflicting third-party prices", () => {
    for (const price of ["$99", "$199", "$299", "$600"]) {
      expect(src).not.toContain(price);
    }
  });
});

describe("/alternatives/chatfuel — verified help-center figures only", () => {
  const src = read("src/app/alternatives/chatfuel/page.tsx");

  it("quotes Business $20 a month and the 7-day trial", () => {
    expect(src).toContain("$20 a month");
    expect(src).toContain("7-day free trial");
  });
});

describe("/alternatives/instachamp — no Platinum price claimed", () => {
  const src = read("src/app/alternatives/instachamp/page.tsx");

  it("states the Platinum price is not published on the vendor page", () => {
    expect(src).toContain("The Platinum plan's price is not published on its own page");
    expect(src).toContain("no figure is quoted here");
  });
});

describe("/alternatives/linkdm — comment reply is Pro-only", () => {
  const src = read("src/app/alternatives/linkdm/page.tsx");

  it("states public comment auto-reply is Pro-only at $19 a month", () => {
    expect(src).toContain("public comment auto-reply is Pro-only on LinkDM");
    expect(src).toContain("$19 a month");
  });
});

describe("/alternatives/replykaro — verified figures, stated plainly", () => {
  const src = read("src/app/alternatives/replykaro/page.tsx");

  it("states ReplyKaro's ₹99 Starter and ₹299 Pro", () => {
    expect(src).toContain("Starter Pack is ₹99 a month");
    expect(src).toContain("Pro Pack is ₹299 a month");
  });

  it("says plainly that ReplyKaro's Starter undercuts OpenDM's", () => {
    expect(src).toContain("undercuts OpenDM&apos;s Starter at ₹299");
  });
});
