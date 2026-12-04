"use client";

/**
 * FaqSection — landing-page FAQ accordion (design pass, 2026-11-07).
 *
 * Real buttons with aria-expanded; the answer panel animates its
 * height with the shared motion system (motion pass, 2026-11-08 —
 * previously the grid-rows trick). Answers stay strictly
 * product-truthful: the Free plan needs no card, the Meta
 * app is OpenDM's own with exactly three permissions, data lives
 * encrypted at rest in the hosted database, and sending caps are
 * the shipped ones. (Reworded 2026-11-10 by owner directive:
 * hosted-service framing only — the banned terms are pinned in
 * tests/owner-directive-2026-11-10.test.ts. Reworded again
 * 2026-11-30, owner decision: the platform Meta app, not the
 * customer's own app.)
 */

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CaretDown } from "@/components/phosphor";
import { EASE_OUT, SPRING_SNAPPY } from "@/lib/motion/presets";

/**
 * Exported (SEO pass, 2026-11-10): the landing page builds its
 * FAQPage JSON-LD from this exact list, so the schema always
 * mirrors the visible answers word for word.
 *
 * Billing-copy audit (2026-12-02, P2): the "Is open-autoDM
 * really free?" answer is gated on checkoutLive — checkout is
 * LIVE, so the list below carries the live wording (15-day free
 * trial, no card upfront, no qualifier). getFaqs(false) restores
 * the billing-closed variant for the only state where it is
 * true (billing off); the visible section and the JSON-LD both
 * render from getFaqs, so they can never drift apart.
 */
const FREE_FAQ_ANSWER_LIVE =
  "Yes — the Free plan costs nothing and needs no card, with comment-to-DM automations and the limited Creator Studio. Paid plans add more Instagram accounts and higher allowances, and the Starter plan starts with a 15-day free trial, no card upfront.";
const FREE_FAQ_ANSWER_GATED =
  "Yes — the Free plan costs nothing and needs no card, with comment-to-DM automations and the limited Creator Studio. Paid plans add more Instagram accounts and higher allowances, and the Starter plan starts with a 15-day free trial, no card upfront, once billing is switched on.";

export const FAQS = [
  {
    q: "Is open-autoDM really free?",
    a: FREE_FAQ_ANSWER_LIVE,
  },
  {
    q: "Do I need my own Meta app?",
    a: "No. OpenDM runs on OpenDM's own Meta app, approved by Meta for Instagram. You connect your Instagram account and grant exactly three Instagram permissions — basic profile access, managing messages and managing comments. Nothing else is requested, and you can disconnect at any time.",
  },
  {
    q: "Where does my audience data live?",
    a: "Inside open-autoDM's hosted database, encrypted at rest. Instagram access tokens are encrypted with AES-256-GCM before they are stored, and your audience data is never sold or shared with third parties.",
  },
  {
    q: "What stops an account from being flagged for spam?",
    a: "Hard caps are built into the sender, not left to discipline: at most 180 DMs per hour, the 24-hour messaging window is checked before every send, and each person gets at most one DM per automation per day. A traffic guard pauses sending automatically when volume spikes.",
  },
  {
    q: "Can I use just the Creator Studio?",
    a: "Yes. The Studio's tools — niche research, ideas, scripts, voiceover, transcripts, SEO, prompts and voices — run on built-in engines in your browser and work offline. Where a free AI tier is configured, a tool can enhance its output, and the result is always labelled when it does.",
  },
] as const;

/**
 * The FAQ list for a given billing state. The landing page
 * renders its visible accordion AND its FAQPage JSON-LD from
 * this one function, so the schema always mirrors the visible
 * answer word for word (the safe pattern). Only the free-plan
 * answer varies: the live trial wording when checkout is live,
 * the "once billing is switched on" qualifier while billing is
 * off — never the qualifier while the trial is live.
 */
export function getFaqs(checkoutLive: boolean) {
  return FAQS.map((item) =>
    item.q === "Is open-autoDM really free?"
      ? { ...item, a: checkoutLive ? FREE_FAQ_ANSWER_LIVE : FREE_FAQ_ANSWER_GATED }
      : item,
  );
}

export function FaqSection({ checkoutLive }: { checkoutLive: boolean }) {
  const [open, setOpen] = useState<number | null>(0);
  const faqs = getFaqs(checkoutLive);

  return (
    <div className="border-t border-border">
      {faqs.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="border-b border-border">
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                // SiteOne audit 2026-12-04: the panel is rendered
                // only when open (AnimatePresence), so a closed
                // item's aria-controls pointed at a panel id that
                // does not exist in the DOM — 4 broken ARIA
                // references on the homepage. Only reference the
                // panel while it exists.
                aria-controls={isOpen ? `faq-panel-${i}` : undefined}
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
              >
                <span className="font-heading text-[15px] font-semibold text-foreground">
                  {item.q}
                </span>
                <motion.span
                  aria-hidden
                  className="inline-flex shrink-0"
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <CaretDown className="h-4 w-4 text-muted-foreground" />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="panel"
                  id={`faq-panel-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.34, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <p className="max-w-3xl pb-5 text-sm leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
