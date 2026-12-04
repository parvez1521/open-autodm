import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * sitemap.xml (SEO pass, 2026-11-10, plan P0-3; SEO content pages
 * added 2026-12-01): the public, indexable routes only — home, the
 * /auto-dm keyword landing page, the seven SEO pages (free
 * automation, ManyChat alternative, creators, agencies, lead
 * magnet, comment-to-DM feature, templates) plus auto Instagram
 * DM, auto Facebook DM and unlimited auto DM, pricing, get-started
 * and the legal pages. Batch 2 added 2026-12-02: Instagram Auto DM,
 * Instagram DM Automation, Instagram Automation, Instagram Comment
 * to DM, Auto Reply Instagram Comments and Instagram Lead
 * Generation. Batch 4 added 2026-12-05: Small Business,
 * Influencers, and the MobileMonkey, Chatfuel, InstaChamp,
 * LinkDM and ReplyKaro alternatives. Batch 5 added
 * 2026-12-05: the /alternatives index, Coaches, Agencies
 * (DM automation), Real Estate, Fitness, Restaurants and
 * Course Creators. Batch 6 added 2026-12-05: the Waitlist
 * Automation, DM Share Trigger, Instagram DM Analytics and
 * Manage Multiple Instagram Accounts feature pages.
 * Console/auth routes are
 * excluded (and disallowed in robots.ts besides). Use-case
 * child pages join this list as they ship (phase 2).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entry = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  ) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    entry("/", 1.0, "weekly"),
    entry("/auto-dm", 0.9, "weekly"),
    entry("/free-instagram-dm-automation", 0.9, "weekly"),
    entry("/alternatives/manychat", 0.9, "weekly"),
    entry("/affiliates", 0.8, "weekly"),
    entry("/for-creators", 0.8, "weekly"),
    entry("/for-agencies", 0.8, "weekly"),
    entry("/instagram-dm-lead-magnet-delivery", 0.8, "monthly"),
    entry("/features/comment-to-dm", 0.8, "monthly"),
    entry("/templates", 0.7, "monthly"),
    entry("/auto-instagram-dm", 0.9, "weekly"),
    entry("/auto-facebook-dm", 0.9, "weekly"),
    entry("/unlimited-auto-dm", 0.9, "weekly"),
    entry("/instagram-auto-dm", 0.9, "weekly"),
    entry("/instagram-dm-automation", 0.9, "weekly"),
    entry("/instagram-automation", 0.8, "weekly"),
    entry("/instagram-comment-to-dm", 0.8, "weekly"),
    entry("/auto-reply-instagram-comments", 0.8, "weekly"),
    entry("/instagram-lead-generation", 0.8, "weekly"),
    entry("/how-to-set-up-instagram-dm-automation", 0.9, "weekly"),
    entry("/how-to-set-up-comment-to-dm", 0.9, "weekly"),
    entry("/auto-dm-for-creators", 0.9, "weekly"),
    entry("/how-to-automate-instagram-dms-free", 0.9, "weekly"),
    entry("/best-instagram-chatbot", 0.9, "weekly"),
    entry("/instagram-dm-automation-india", 0.9, "weekly"),
    entry("/comment-dm-meaning", 0.9, "weekly"),
    entry("/how-to-send-automated-dms-on-instagram", 0.9, "weekly"),
    entry("/how-to-automate-instagram-messages", 0.9, "weekly"),
    entry("/how-does-instagram-dm-automation-work", 0.9, "weekly"),
    entry("/how-to-set-auto-reply-on-instagram", 0.9, "weekly"),
    entry("/how-to-use-instagram-chatbot", 0.9, "weekly"),
    entry("/features/keyword-dm-triggers", 0.9, "weekly"),
    entry("/alternatives/best-instagram-dm-automation-tools", 0.9, "weekly"),
    entry("/lead-magnet-ideas-for-instagram", 0.9, "weekly"),
    entry("/instagram-dm-automation-examples", 0.9, "weekly"),
    entry("/what-is-instagram-automation", 0.9, "weekly"),
    entry("/features/giveaway-automation", 0.9, "weekly"),
    entry("/cross-post-instagram-to-facebook", 0.9, "weekly"),
    entry("/instagram-dm-templates", 0.9, "weekly"),
    entry("/for-ecommerce", 0.9, "weekly"),
    entry("/for-small-business", 0.9, "weekly"),
    entry("/for-influencers", 0.9, "weekly"),
    entry("/alternatives/mobilemonkey", 0.9, "weekly"),
    entry("/alternatives/chatfuel", 0.9, "weekly"),
    entry("/alternatives/instachamp", 0.9, "weekly"),
    entry("/alternatives/linkdm", 0.9, "weekly"),
    entry("/alternatives/replykaro", 0.9, "weekly"),
    entry("/alternatives", 0.9, "weekly"),
    entry("/for-coaches", 0.9, "weekly"),
    entry("/instagram-dm-automation-for-agencies", 0.9, "weekly"),
    entry("/for-real-estate", 0.9, "weekly"),
    entry("/for-fitness", 0.9, "weekly"),
    entry("/for-restaurants", 0.9, "weekly"),
    entry("/for-course-creators", 0.9, "weekly"),
    entry("/features/waitlist-automation", 0.9, "weekly"),
    entry("/features/dm-share-trigger", 0.9, "weekly"),
    entry("/features/instagram-dm-analytics", 0.9, "weekly"),
    entry("/features/manage-multiple-instagram-accounts", 0.9, "weekly"),
    entry("/pricing", 0.8, "weekly"),
    entry("/brand-kit", 0.5, "monthly"),
    entry("/get-started", 0.7, "monthly"),
    entry("/privacy-policy", 0.3, "yearly"),
    entry("/terms", 0.3, "yearly"),
    entry("/data-deletion", 0.3, "yearly"),
    entry("/cookie-policy", 0.3, "yearly"),
    entry("/accessibility", 0.3, "yearly"),
    entry("/security", 0.3, "yearly"),
    entry("/refund", 0.3, "yearly"),
    entry("/support", 0.5, "monthly"),
  ];
}
