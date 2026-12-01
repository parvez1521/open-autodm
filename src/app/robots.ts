import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * robots.txt (SEO pass, 2026-11-10, plan P0-2; AI-crawler policy
 * made explicit 2026-12-01): the public marketing/legal surface is
 * fully crawlable; the signed-in app surface (console, studio,
 * admin, API, auth) is disallowed.
 *
 * AI crawlers — two groups, stated separately:
 *  - ALLOW AI search/citation bots (GPTBot, OAI-SearchBot,
 *    ClaudeBot, PerplexityBot): being citable by AI answers is
 *    part of the ranking game.
 *  - BLOCK AI training bots (CCBot, Google-Extended, anthropic-ai,
 *    Meta-ExternalAgent, Applebot-Extended, Bytespider, cohere-ai):
 *    no training on the site's content.
 *
 * LIVE CAVEAT (verified 2026-12-01 against opendm.in/robots.txt):
 * Cloudflare prepends its own Managed rules to the served file —
 * Content-Signal search=yes, ai-train=no — and currently Disallows
 * GPTBot, ClaudeBot and the other training crawlers itself. So the
 * ALLOW above only takes effect if the owner loosens the
 * Cloudflare "Block AI bots" / Content-Signals setting in the
 * Cloudflare dashboard; that dashboard change is the owner's step
 * and is NOT attempted here.
 * /login stays crawlable but carries a noindex meta (plan P0-5).
 */
export default function robots(): MetadataRoute.Robots {
  const appSurface = [
    "/dashboard",
    "/automations",
    "/analytics",
    "/script-writer",
    "/settings",
    "/setup",
    "/studio",
    "/admin",
    "/api/",
    "/auth/",
    "/billing",
    "/onboarding",
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: appSurface },
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot"],
        allow: "/",
        disallow: appSurface,
      },
      {
        // AI training crawlers: no training on this site's content.
        // (Kept separate from the search-bot rule above so the two
        // policies stay independently readable and testable.)
        userAgent: [
          "CCBot",
          "Google-Extended",
          "anthropic-ai",
          "Meta-ExternalAgent",
          "Applebot-Extended",
          "Bytespider",
          "cohere-ai",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
