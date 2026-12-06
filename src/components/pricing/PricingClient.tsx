"use client";

/**
 * Pricing page UI — renders the billing catalogue.
 *
 * This is the CLIENT half of /pricing. The route file
 * (src/app/(saas)/pricing/page.tsx) is a thin server wrapper —
 * the billing page's pattern — that reads the billing flags
 * server-side and passes `checkoutLive`: the exact gate the
 * checkout route itself applies (BILLING_ENABLED on +
 * PAYMENTS_LIVE_MODE on + a payment provider configured; see
 * src/app/api/billing/checkout/route.ts). The header's
 * "Checkout is being switched on…" sentence renders ONLY while
 * that gate is closed. Until 2026-11-08 the sentence was static
 * copy, so it kept claiming nothing could be purchased after
 * checkout had been wired and switched on — now it follows the
 * server-side state and cannot go stale again.
 *
 * Prices are OWNER-APPROVED (2026-11-08, design pass round 5):
 * Free ₹0 · Starter ₹299/mo (1 account) · Growth ₹499/mo (3) ·
 * Pro ₹799/mo (5) · Enterprise custom — "For Business / Agency",
 * Contact Us instead of a price. Creator Studio is included on
 * every plan; the Starter plan starts with a 15-day free trial, no
 * card needed (owner order, 2026-12-04 — supersedes the 30-day
 * trial on every paid plan; Growth and Pro go straight to paid
 * checkout).
 *
 * Layout: tall VERTICAL plan columns standing side by side,
 * like a classic pricing table (owner screenshot reference,
 * 2026-11-08 ~18:36 IST — this supersedes the round-6 banded
 * rows and the stacked-box fix f7a25c3; both missed what the
 * owner meant by "vertical"). Growth carries a flat "Best
 * value" banner and a stronger brand outline. The columns grid
 * breaks out of the prototype shell's narrow main column so the
 * five columns can stand side by side on desktop (xl: 5 across,
 * lg: 3 + 2 wrap, mobile: one stacked column of tall cards). A
 * limit-by-limit comparison table still sits below the columns.
 *
 * De-clutter + geo-currency + monthly-only pass (owner
 * instruction, 2026-11-08 ~19:38 IST, extended 2026-11-29 to
 * per-country display): the page had grown messy, so —
 *  - ONE currency per visitor, chosen by country (India → INR,
 *    Eurozone → EUR, UK → GBP, … — everywhere else → USD) via
 *    lib/billing/geo + useDisplayCurrency; two currencies never
 *    render together. The first paint is INR (the SSR default) and
 *    the client corrects it on mount when the visitor is outside
 *    India. Display only: checkout still bills INR (India) or USD
 *    (everywhere else) — see lib/billing/geo.
 *  - MONTHLY ONLY: the monthly/annual toggle is gone entirely,
 *    and no annual figure renders anywhere on the page. (The
 *    catalogue keeps its annual data fields for the billing
 *    APIs; surfaces simply never show them.)
 *  - Each column is SHORT: plan name → price → CTA → at most
 *    five key facts. The dense capability-notes lists that used
 *    to fill the columns moved out; the full limit-by-limit
 *    detail still lives in the comparison table below.
 *  - Auto DMs are UNLIMITED on paid plans; the Free plan is capped
 *    at 1,000 DMs/month (owner decision, 2026-12-02 — reversing the
 *    2026-11-09 removal of all DM caps for the Free plan only).
 *    Free's Creator Studio stays limited, paid plans keep the full
 *    Studio.
 * All figures come from lib/billing/catalogue.
 *
 * Single-file on purpose: the customer-journey render harness
 * esbuild-transforms THIS component file itself and loads its
 * imports through vite without a JSX transform, so a statically
 * imported JSX subcomponent cannot be parsed there. The currency
 * hook is a plain TS module, which the harness loads fine. (The
 * server wrapper page.tsx only passes the checkoutLive boolean
 * in — it holds no UI of its own.)
 *
 * Plan actions (subscription wiring, 2026-11-08): a signed-OUT
 * visitor keeps the get-started flow; a signed-IN user is routed
 * into the billing flow instead (/billing?plan=… preselects the
 * plan) where trial start and checkout are workspace-bound and
 * owner-gated server-side. Exception (QA fix, 2026-11-08): the Free
 * plan's signed-in action is a non-navigating "Current plan"
 * marker — "Manage billing" promised a billing console that does
 * not exist while billing is disabled. Sign-in state is probed client-side
 * (GET /api/workspaces: 401 = signed out, anything else = signed
 * in) so static rendering — and the harness — always shows the
 * signed-out variant.
 */

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { fadeUp, staggerChild, staggerParent } from "@/lib/motion/presets";
import {
  PLANS,
  TRIAL_DAYS,
  isSelfServePaidPlan,
  type Plan,
  type SupportLevel,
} from "@/lib/billing/catalogue";
import { formatPriceMinor } from "@/lib/billing/geo";
import { useDisplayCurrency } from "@/lib/billing/useDisplayCurrency";
import {
  discountedMonthlyMinor,
  offerBannerCopy,
  type ActiveOffer,
} from "@/lib/billing/offers";
import type { CurrencyCode } from "@/lib/billing/catalogue";
import { cn } from "@/lib/utils";

// The inquiry modal is a statically imported JSX subcomponent away
// from breaking the customer-journey render harness (see the
// single-file note below): it loads lazily, exactly like the billing
// page loads BillingPanel.
const EnterpriseInquiryModal = dynamic(() =>
  import("@/components/enterprise/EnterpriseInquiryModal").then((m) => m.EnterpriseInquiryModal),
);

/**
 * Plan-choice recording (owner directive, 2026-11-10): in welcome
 * mode this page IS the one-time plan picker the dashboard routes
 * new users to. Any choice interaction — a plan CTA, Continue
 * with Free, or the dismiss — records the choice server-side
 * (POST /api/billing/plan-choice stamps app_metadata), after
 * which the dashboard never force-routes again. Cookie transport
 * authenticates the call, exactly like the session probe below.
 * Fire-and-forget for navigations the browser performs itself
 * (billing / mailto); awaited when WE navigate (Free / dismiss),
 * so the stamp lands before the dashboard re-evaluates — and the
 * navigation happens even if the stamp fails.
 */
function recordPlanChoice(): void {
  void fetch("/api/billing/plan-choice", { method: "POST" }).catch(() => {
    /* best effort — a failed stamp only means the picker may re-offer */
  });
}

async function recordPlanChoiceAndGoToDashboard(): Promise<void> {
  try {
    await fetch("/api/billing/plan-choice", { method: "POST" });
  } catch {
    /* navigate regardless — never trap the user on this page */
  }
  window.location.href = "/dashboard";
}

/**
 * Check marker for the key-facts lists — Phosphor's regular
 * Check glyph (256 viewBox; path data from the icon set, which
 * the rest of the site draws via "@/components/phosphor") drawn
 * inline instead of imported. The import is avoided on purpose:
 * the render harness loads this page's imports through vite,
 * and the wrapper barrel pulls the whole icon package into that
 * render, pushing the page past the harness's time budget. The
 * glyph, weight and colour are identical to the wrapped Check.
 */
function CheckMark() {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden
      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
    >
      <path d="M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z" />
    </svg>
  );
}

const SUPPORT_LABELS: Record<SupportLevel, string> = {
  community: "Community",
  email: "Email",
  "priority-email": "Priority email",
  dedicated: "Dedicated",
};

/** Numeric dimensions render "Custom" for the custom-priced plan. */
function orCustom(plan: Plan, value: string): string {
  return plan.customPricing ? "Custom" : value;
}

const DIMENSIONS: { label: string; value: (plan: Plan, trialAvailable: boolean) => string }[] = [
  { label: "Workspaces", value: (p) => orCustom(p, String(p.limits.workspaces)) },
  { label: "Instagram accounts", value: (p) => orCustom(p, String(p.limits.instagramAccounts)) },
  { label: "Team seats", value: (p) => orCustom(p, String(p.limits.teamSeats)) },
  { label: "Active automations", value: (p) => orCustom(p, p.limits.activeAutomations === null ? "Unlimited automations" : String(p.limits.activeAutomations)) },
  { label: "DMs / month", value: (p) => orCustom(p, p.limits.dmsPerMonth === null ? "Unlimited" : p.limits.dmsPerMonth.toLocaleString("en-IN")) },
  { label: "AI drafting generations / month", value: (p) => orCustom(p, p.limits.aiDraftingGenerationsPerMonth.toLocaleString("en-IN")) },
  { label: "Script Writer generations / month", value: (p) => orCustom(p, p.limits.scriptWriterGenerationsPerMonth.toLocaleString("en-IN")) },
  { label: "Follow-up messages / month", value: (p) => orCustom(p, p.limits.followUpsPerMonth.toLocaleString("en-IN")) },
  { label: "Data retention", value: (p) => orCustom(p, `${p.dataRetentionDays} days`) },
  { label: "Support", value: (p) => SUPPORT_LABELS[p.supportLevel] },
  {
    label: "Free trial",
    // P0 review C2 (2026-11-30): the trial line must follow the
    // same BILLING_ENABLED state the trial route enforces — when
    // billing is off the trial route answers 503, so the table
    // must not promise a trial that cannot start. Owner order
    // 2026-12-04: the trial lives on the Starter plan only —
    // Growth and Pro show "—" here, like Free.
    value: (p, trialAvailable) =>
      p.customPricing
        ? "Talk to us"
        : p.id === "starter"
          ? trialAvailable
            ? `${TRIAL_DAYS} days, no card needed`
            : "Opens with billing"
          : "—",
  },
  {
    label: "Creator Studio",
    // Owner instruction, 2026-11-08 ~19:38 IST: full Studio on
    // paid plans, limited on Free.
    value: (p) => (p.id === "free" ? "Included (limited)" : "Included"),
  },
  {
    label: "Cross platform posting",
    // Owner order, 2026-12-04: the public pricing page says
    // "Coming Soon" — the section is admin-only gated for
    // non-owners, so Coming Soon is the honest public wording
    // (supersedes the 2026-12-02 "Facebook live now" line).
    // Owner order, 2026-12-05: the feature reads "Cross platform
    // posting" (not "Cross Posting") and is paid-only — Free shows
    // "—", like the other not-included cells.
    value: (p) => (p.id === "free" ? "—" : "Coming Soon"),
  },
  {
    label: "Voiceover (text-to-speech)",
    // No plan gate on the voiceover route (auth + the same
    // per-user rate limits on every plan) — included on Free too.
    value: () => "Included",
  },
  {
    label: "Transcript Tools",
    // No plan gate on the transcript tool: client-side text /
    // caption-file work, plus in-browser speech-to-text — the
    // model runs in the user's browser, no server, no key.
    value: () => "Included",
  },
  {
    label: "Speech-to-text",
    value: () => "Included (in-browser)",
  },
];

/** The Studio line for a plan column: limited on Free, full elsewhere. */
function studioFact(plan: Plan): string {
  return plan.id === "free" ? "Creator Studio (limited)" : "Creator Studio included";
}

/**
 * The column's SHORT key-facts list (owner de-clutter instruction,
 * 2026-11-08 ~19:38 IST): accounts, auto DMs, automations, Studio
 * — one short line per feature. Owner order, 2026-12-04: text-to-
 * speech and cross platform posting (Coming Soon) join the list — a
 * visitor reads the column first, so both belong here, not only in
 * the comparison table below. Everything else lives in that table.
 * Owner order, 2026-12-05: cross platform posting is paid-only —
 * the Free column carries no line for it at all.
 */
function keyFacts(plan: Plan): string[] {
  const accounts = plan.limits.instagramAccounts;
  const facts = [
    `${accounts} Instagram account${accounts === 1 ? "" : "s"}`,
    plan.limits.dmsPerMonth === null
      ? "Unlimited auto DMs / month"
      : `${plan.limits.dmsPerMonth.toLocaleString("en-IN")} auto DMs / month`,
    plan.limits.activeAutomations === null
      ? "Unlimited automations"
      : `${plan.limits.activeAutomations} active automations`,
    studioFact(plan),
    "Text-to-speech included",
  ];
  if (plan.id !== "free") {
    facts.push("Cross platform posting — Coming Soon");
  }
  return facts;
}

/** Enterprise keeps five short facts of its own (all limits custom). */
const ENTERPRISE_FACTS: readonly string[] = [
  "Custom accounts, seats and volumes",
  "Creator Studio included",
  "Text-to-speech included",
  "Cross platform posting — Coming Soon",
  "Priority support",
];

/**
 * One tall vertical plan column, deliberately sparse: name →
 * price → CTA → short key facts, top-to-bottom in a single
 * column. Growth (owner screenshot reference, 2026-11-08
 * ~18:36 IST) is the highlighted pick: a flat brand "Best value"
 * banner across the top of its column and a stronger outline.
 */
/** Exported for tests: the per-plan column (incl. its CTA split) renders
 *  from props alone, so the trial-only-on-Starter rule is pinnable
 *  without a signed-in browser session. */
export function PlanColumn({ plan, currency, signedIn, welcome = false, trialAvailable, currentPlanId = null, activeOffer = null, onEnterpriseContact }: { plan: Plan; currency: CurrencyCode; signedIn: boolean; welcome?: boolean; trialAvailable: boolean; currentPlanId?: string | null; activeOffer?: ActiveOffer | null; onEnterpriseContact: () => void }) {
  const highlighted = plan.id === "creator-pro";
  // Offer (Christmas / New Year 2026): the server-evaluated active
  // window arrives as a prop — the column never re-evaluates the
  // window on the client clock. A self-serve paid plan shows the
  // discounted first month with the catalogue price struck through;
  // Free and Enterprise never discount.
  const originalMinor = plan.prices[currency].monthlyMinor;
  const discountedMinor =
    activeOffer && isSelfServePaidPlan(plan)
      ? discountedMonthlyMinor(originalMinor, activeOffer.discountPct, currency)
      : null;
  // Current-plan fix (2026-12-05): the column matching the
  // workspace's billing status (GET /api/billing/status,
  // entitlement.planId — the SAME read /billing renders) shows the
  // "Current plan" marker. Before this the page never read the
  // status: every signed-in user saw Free marked current and
  // Starter offering a trial — even a user already trialling
  // Starter. null = status unknown (not loaded / fetch failed):
  // the columns keep their old fallback rather than hiding.
  const isCurrent = currentPlanId !== null && plan.id === currentPlanId;
  const columnClassName = `flex h-full flex-col p-6 ${
    highlighted ? "border-2 border-primary" : "border border-border"
  }`;

  if (plan.customPricing) {
    // Enterprise (owner instruction, 2026-11-08): positioned
    // "For Business / Agency", Contact Us instead of any price,
    // figure or checkout action. Owner order 2026-12-04: the button
    // opens the inquiry form — the old mailto: link did nothing on
    // devices without a mail client.
    return (
      <motion.div
        layout
        variants={staggerChild}
        className={columnClassName}
        data-testid={`plan-${plan.id}`}
      >
        <div>
          <h2 className="font-heading text-base font-semibold">{plan.name}</h2>
          <p className="mt-3 font-heading text-3xl font-semibold">Custom pricing</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
            For Business / Agency — tell us how many accounts you run and we will put a
            number on it, no checkout, no card.
          </p>
          {isCurrent ? (
            // Current-plan fix (2026-12-05): this workspace already
            // holds Enterprise — no inquiry to send.
            <span
              aria-disabled="true"
              className="mt-5 flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-muted-foreground"
            >
              Current plan
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (welcome && signedIn) recordPlanChoice();
                onEnterpriseContact();
              }}
              className="mt-5 flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Contact us
            </button>
          )}
        </div>
        <div className="mt-6 border-t border-border pt-6">
          <ul className="space-y-2.5 text-[13px]">
            {ENTERPRISE_FACTS.map((fact) => (
              <li key={fact} className="flex gap-2">
                <CheckMark />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      variants={staggerChild}
      className={columnClassName}
      data-testid={`plan-${plan.id}`}
    >
      {highlighted && (
        <p className="animate-caption-pop -mx-6 -mt-6 mb-6 bg-[linear-gradient(120deg,#F97316,#EC4899)] px-3 py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-primary-foreground">
          Best value
        </p>
      )}
      <div>
        <h2 className="font-heading text-base font-semibold">{plan.name}</h2>
        <p className="mt-3 font-heading text-3xl font-semibold">
          {discountedMinor !== null ? (
            <>
              {formatPriceMinor(discountedMinor, currency)}
              <span className="ml-2 text-lg font-normal text-muted-foreground line-through">
                {formatPriceMinor(originalMinor, currency)}
              </span>
              <span className="text-sm font-normal text-muted-foreground"> / mo</span>
            </>
          ) : (
            <>
              {formatPriceMinor(originalMinor, currency)}
              <span className="text-sm font-normal text-muted-foreground"> / mo</span>
            </>
          )}
        </p>
        {/* Offer (Christmas / New Year 2026): the first-month-only
            line under a discounted price — the renewal truth in
            plain words, next to the figure it qualifies. */}
        {discountedMinor !== null && activeOffer && (
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
            {activeOffer.label} — first month only, then {formatPriceMinor(originalMinor, currency)} / mo.
            Ends {activeOffer.endsLabel}.
          </p>
        )}
        {/* Owner order, 2026-12-04: the trial line lives on the
            Starter column only — Growth and Pro go straight to
            paid checkout, so no trial line under their price. */}
        {plan.id === "starter" && (
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
            {trialAvailable
              ? `Starts with a ${TRIAL_DAYS}-day free trial — no card needed.`
              : "Free trial opens once billing is switched on."}
          </p>
        )}
        {signedIn ? (
          isCurrent ? (
            // Current-plan fix (2026-12-05): this column IS the
            // workspace's plan (trial or paid) — the marker, never
            // a trial or Subscribe CTA for a plan already held.
            <span
              aria-disabled="true"
              className="mt-5 flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-muted-foreground"
            >
              Current plan
            </span>
          ) : plan.id === "free" ? (
            welcome ? (
              // Plan picker (2026-11-10): in welcome mode Free is a
              // real CHOICE, not just the current state — choosing
              // it records the plan choice and returns to the
              // dashboard. Outside welcome mode the QA-fix marker
              // below stands.
              <button
                type="button"
                onClick={() => void recordPlanChoiceAndGoToDashboard()}
                className="mt-5 flex h-10 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                Continue with Free
              </button>
            ) : currentPlanId ? (
              // Current-plan fix (2026-12-05): the workspace holds
              // a paid plan or trial, so Free is NOT current — and
              // there is no downgrade path to offer. Mirrors
              // /billing's "Free — no checkout" label.
              <span
                aria-disabled="true"
                className="mt-5 flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-muted-foreground"
              >
                No checkout
              </span>
            ) : (
            // QA fix (2026-11-08): the Free column used to offer "Manage
            // billing" — a promise of a working billing console while
            // BILLING_ENABLED is off and /billing renders its inert
            // state. A signed-in user without a paid subscription IS
            // on Free, so the honest state is a non-action marker.
            // (Kept as the fallback while the status is unknown —
            // not loaded or the read failed.)
            <span
              aria-disabled="true"
              className="mt-5 flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-muted-foreground"
            >
              Current plan
            </span>
            )
          ) : trialAvailable ? (
            // Owner order, 2026-12-04: "Start free trial" lives on
            // the Starter plan only. Growth and Pro get a direct
            // paid CTA — /billing?plan=<id>&direct=checkout opens
            // the existing paid checkout for that plan (BillingPanel
            // fires its subscribe path once, no trial step).
            plan.id === "starter" ? (
              <a
                href={`/billing?plan=${plan.id}`}
                onClick={welcome ? recordPlanChoice : undefined}
                className="mt-5 flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                Start free trial
              </a>
            ) : (
              <a
                href={`/billing?plan=${plan.id}&direct=checkout`}
                onClick={welcome ? recordPlanChoice : undefined}
                className="mt-5 flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                Subscribe — {formatPriceMinor(discountedMinor ?? originalMinor, currency)} / mo
              </a>
            )
          ) : (
            <a
              href="/get-started"
              className="mt-5 flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Get started
            </a>
          )
        ) : (
          <a
            href="/get-started"
            className="mt-5 flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Get started
          </a>
        )}
      </div>
      <div className="mt-6 border-t border-border pt-6">
        <ul className="space-y-2.5 text-[13px]">
          {keyFacts(plan).map((fact) => (
            <li key={fact} className="flex gap-2">
              <CheckMark />
              <span>{fact}</span>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

export default function PricingClient({ checkoutLive, trialAvailable, welcome = false, activeOffer = null }: { checkoutLive: boolean; trialAvailable: boolean; welcome?: boolean; activeOffer?: ActiveOffer | null }) {
  // trialAvailable is computed server-side by the pricing wrapper
  // (src/app/(saas)/pricing/page.tsx) from the SAME BILLING_ENABLED
  // state the trial route enforces (src/app/api/billing/trial):
  // the trial starts only when BILLING_ENABLED is on. Passing it
  // down — instead of hard-coding the trial offer — is what keeps
  // this page honest when billing is off (P0 review C2).
  const currency = useDisplayCurrency();
  const [signedIn, setSignedIn] = useState(false);
  const [enterpriseOpen, setEnterpriseOpen] = useState(false);
  // Offer banner copy (Christmas / New Year 2026): null outside a
  // window — the banner below renders only from this.
  const offerCopy = activeOffer ? offerBannerCopy(activeOffer) : null;
  // Current plan (2026-12-05): the workspace's plan id from the
  // billing status, or null while unknown. null is NOT "free" —
  // the columns fall back to their old behaviour until the read
  // resolves, and welcome mode never sets it at all.
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);

  // Session probe (client-only; static renders stay signed-out):
  // GET /api/workspaces authenticates first — 401 means signed out,
  // any other response (200 list, or 503 while workspace runtime is
  // off) means a session exists.
  useEffect(() => {
    // Avoid firing an unauthenticated 401 probe on public visits when no
    // Supabase auth cookie is present.
    const hasSessionCookie =
      typeof document !== "undefined" && /(?:^|;\s*)sb-/.test(document.cookie);
    if (!hasSessionCookie) return;
    let cancelled = false;
    fetch("/api/workspaces")
      .then((res) => {
        if (!cancelled) setSignedIn(res.status !== 401);
      })
      .catch(() => {
        /* offline / blocked: keep the signed-out variant */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Current-plan read (2026-12-05): /pricing used to hard-code the
  // Free column as "Current plan" for every signed-in user and offer
  // "Start free trial" on Starter even to a user already trialling
  // it — the page never read the billing status. It now reads the
  // SAME endpoint /billing renders (GET /api/billing/status) and
  // marks the column matching entitlement.planId. Plain fetch, like
  // the session probe above — no workspace provider lives on this
  // shell, and the route resolves the workspace itself (selector
  // or single-membership default). Welcome mode skips it: the
  // picker must keep "Continue with Free" for a brand-new user.
  // A failed read leaves the plan unknown and the columns keep
  // their old fallback — the page still works, /billing shows the
  // truth.
  useEffect(() => {
    if (!signedIn || welcome) return;
    let cancelled = false;
    fetch("/api/billing/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const planId = (data as { entitlement?: { planId?: unknown } } | null)?.entitlement
          ?.planId;
        if (!cancelled && typeof planId === "string") setCurrentPlanId(planId);
      })
      .catch(() => {
        /* unknown plan: the columns keep their fallback */
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, welcome]);
  return (
    <div className="space-y-6">
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <h1 className="font-heading text-2xl font-semibold">Pricing</h1>
        {/* Persona-QA fix 6 (2026-11-09, owner-approved): the
            internal catalogue-attribution line that used to sit
            under this heading — staging bookkeeping naming the
            catalogue's approval state, the date the prices were
            set, and a "service in preparation" claim — rendered on
            the public page, where it contradicted the live
            trial/checkout offers. It is gone. The checkout-honesty
            sentence stays: it renders ONLY while checkout is
            genuinely closed (checkoutLive false), which is the one
            case where a visitor must be told no payment can be
            taken here yet. */}
        {!checkoutLive && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Checkout is being switched on, so no plan can be purchased and no payment is taken
            on this page yet.
          </p>
        )}
        {/* Offer banner (Christmas / New Year 2026): renders ONLY
            while a window is active — the server wrapper passes the
            server-evaluated offer (null before 15 Dec, so nothing
            shows until the window opens). The markup is inline
            here, not a shared JSX import: the customer-journey
            render harness cannot parse a statically imported JSX
            subcomponent in this file (see the header). The words
            come from offerBannerCopy in lib/billing/offers.ts —
            the same copy the shared OfferBanner component renders. */}
        {offerCopy && (
          <div
            className="mt-4 max-w-2xl rounded-xl border border-primary/30 bg-primary/5 p-4"
            data-testid="offer-banner"
          >
            <p className="font-heading text-[15px] font-semibold">{offerCopy.heading}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{offerCopy.body}</p>
          </div>
        )}
        {/* Plan-picker banner (owner directive, 2026-11-10):
            renders only in welcome mode for a signed-in user —
            this page is their one-time plan-choice step. Choosing
            any plan records the choice; so does dismissing. */}
        {welcome && signedIn && (
          <div className="mt-4 max-w-2xl rounded-xl border border-primary/30 bg-primary/5 p-4" data-testid="plan-picker-banner">
            <p className="font-heading text-[15px] font-semibold">Choose your plan</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Pick a plan for your workspace — paid plans start with a free trial, and
              you can change plans any time in Billing.
            </p>
            <button
              type="button"
              onClick={() => void recordPlanChoiceAndGoToDashboard()}
              className="mt-3 inline-flex h-9 items-center justify-center rounded-lg border border-border px-4 text-[13px] font-semibold transition-colors hover:bg-muted"
            >
              Decide later — go to my dashboard
            </button>
          </div>
        )}
      </motion.div>

      {/* The plan columns break out of the shell's narrow main
          column so the five tall columns can stand side by side
          on desktop, as in the owner's reference. */}
      <div className="relative left-1/2 w-[min(80rem,calc(100vw_-_2.5rem))] -translate-x-1/2">
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          variants={staggerParent}
          initial="hidden"
          animate="show"
        >
          {PLANS.map((plan) => (
            <PlanColumn key={plan.id} plan={plan} currency={currency} signedIn={signedIn} welcome={welcome} trialAvailable={trialAvailable} currentPlanId={currentPlanId} activeOffer={activeOffer} onEnterpriseContact={() => setEnterpriseOpen(true)} />
          ))}
        </motion.div>
      </div>
      <EnterpriseInquiryModal isOpen={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />

      <motion.div
        className="overflow-x-auto"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-6% 0px -6% 0px" }}
      >
        <p className="micro-label">Compare every limit</p>
        <table className="mt-4 w-full min-w-[620px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-3 pr-4 font-medium text-foreground">
                Included
              </th>
              {PLANS.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn(
                    "py-3 px-3 font-heading text-sm font-semibold",
                    plan.id === "creator-pro" && "bg-primary/[0.06] text-primary rounded-t-lg"
                  )}
                >
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DIMENSIONS.map((dim) => (
              <tr key={dim.label} className="border-b border-border/70">
                <th scope="row" className="py-3 pr-4 font-normal text-foreground">
                  {dim.label}
                </th>
                {PLANS.map((plan) => {
                  const val = dim.value(plan, trialAvailable);
                  return (
                    <td
                      key={plan.id}
                      className={cn(
                        "py-3 px-3",
                        plan.id === "creator-pro" && "bg-primary/[0.04] font-medium"
                      )}
                    >
                      {val === "Included" || val === "Included (in-browser)" ? (
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                          <CheckMark />
                          <span>{val}</span>
                        </span>
                      ) : val === "—" ? (
                        <span className="text-muted-foreground/50">—</span>
                      ) : (
                        val
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>

      <motion.div
        className="border-t border-border pt-6"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-6% 0px -6% 0px" }}
      >
        <p className="micro-label">On every plan, including Free</p>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          Creator Studio, safety and compliance features on every plan, Free included —
          never metered.
        </p>
      </motion.div>
    </div>
  );
}
