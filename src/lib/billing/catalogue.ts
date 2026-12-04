/**
 * Pricing catalogue — OWNER-APPROVED 2026-11-08 (design pass round 5).
 *
 * STATUS: approved. The owner set the prices, the account counts, the
 * Enterprise shape and the trial policy himself on 2026-11-08:
 *   Free ₹0 · Starter ₹299/mo (1 Instagram account) · Growth ₹499/mo
 *   (3 accounts) · Pro ₹799/mo (5 accounts) · Enterprise — custom
 *   pricing for Business / Agency, sold by conversation (Contact Us),
 *   never by self-serve checkout.
 * Creator Studio is included on EVERY plan — full on paid plans,
 * LIMITED on Free. Auto DMs are UNLIMITED on paid plans; the Free
 * plan is capped at 1,000 DMs/month (owner decision, 2026-12-02:
 * the 2026-11-09 removal of all DM caps — Free 1,000, Starter
 * 2,000, Growth 10,000, Pro 50,000 — is reversed for the Free plan
 * only; paid plans keep `dmsPerMonth: null`). Active automations
 * are likewise UNLIMITED on every plan (owner decision, 2026-11-10:
 * the 3 / 10 / 50 / 200 / 500 per-plan caps removed;
 * `activeAutomations: null` in the catalogue below). The Starter
 * plan starts with a 15-day free trial, no card upfront (owner
 * order, 2026-12-04 — supersedes the 2026-11-30 30-day trial);
 * Growth and Pro go straight to paid checkout, no trial. At expiry
 * the workspace drops back to Free unless its owner checks out —
 * nobody is ever silently charged.
 *
 * Display rules (owner instruction, 2026-11-08 ~19:38 IST, extended
 * 2026-11-29 to per-country display): pricing surfaces render
 * MONTHLY figures only, in ONE currency chosen by the visitor's
 * country (lib/billing/geo.ts) — India → INR, US → USD, Eurozone →
 * EUR, UK → GBP, Australia → AUD, Canada → CAD, UAE → AED,
 * Singapore → SGD, everywhere else → USD. The six non-INR/USD
 * figures are converted from the USD figures at the fixed rates in
 * USD_CONVERSION_RATES below and are DISPLAY ONLY: checkout still
 * bills INR (India) or USD (everywhere else) — see
 * ChargeCurrencyCode and lib/billing/geo.ts serverCurrencyForRequest.
 * The annual fields stay in the data (checkout/trial APIs still
 * accept the period) but no surface renders an annual price or a
 * period toggle.
 *
 * Price approval is NOT billing go-live: BILLING_ENABLED /
 * PAYMENTS_LIVE_MODE still default OFF and no payment-provider keys
 * are configured, so no code can charge a customer from this
 * catalogue until the owner deliberately flips those at go-live
 * (tax treatment and refund policy are recorded at that step).
 *
 * Money rule: every price is an INTEGER in the currency's minor unit —
 * paise for INR (₹1 = 100), cents for USD ($1 = 100). Floats are never
 * used for money anywhere in billing.
 */

export const CATALOGUE_STATUS = 'approved' as const;
export type CatalogueStatus = typeof CATALOGUE_STATUS;

export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AUD'
  | 'CAD'
  | 'AED'
  | 'SGD';
export type BillingPeriod = 'monthly' | 'annual';
export type PlanId = 'free' | 'starter' | 'creator-pro' | 'agency' | 'enterprise';

/**
 * Charge currencies — the ONLY currencies checkout ever bills in.
 * Display may show EUR/GBP/etc. (see geo.ts), but a charge is
 * always INR (India) or USD (everywhere else): the payment
 * providers cannot bill in the display-only currencies.
 */
export type ChargeCurrencyCode = 'INR' | 'USD';

/** Prices for one currency. All fields are integer minor units. */
export interface PlanPrice {
  /** Price for one month on monthly billing. */
  monthlyMinor: number;
  /** Effective per-month price when billed annually. */
  annualMonthlyMinor: number;
  /** Total charged once for a full annual term (= annualMonthlyMinor × 12). */
  annualTotalMinor: number;
}

/**
 * Configurable numeric limits. Values are plain non-negative numbers
 * so limits can be tuned without code changes. There is deliberately
 * no "unlimited" sentinel for capped dimensions: a very large
 * business need is expressed as a larger number by the owner, never
 * as -1 / Infinity, so entitlement checks stay simple comparisons.
 *
 * TWO exceptions: `dmsPerMonth` (owner decision, 2026-11-09, partly
 * reversed 2026-12-02: the Free plan is capped at 1,000 DMs/month
 * while paid plans stay unlimited) and `activeAutomations` (owner
 * decision, 2026-11-10) are `number | null`, and `dmsPerMonth` is
 * `null` on paid plans only — auto DMs are unlimited on paid plans
 * and capped at 1,000/month on Free; active automations are
 * unlimited on all plans. The entitlement service treats a null
 * limit as always-allowed.
 */
export interface PlanLimits {
  workspaces: number;
  instagramAccounts: number;
  teamSeats: number;
  /**
   * Active automations per workspace. `null` = unlimited (owner
   * decision, 2026-11-10: automation-count limits removed on every
   * plan, Free included — was 3 / 10 / 50 / 200 / 500).
   */
  activeAutomations: number | null;
  /**
   * Automated DMs sent per calendar month, per workspace.
   * `null` = unlimited (paid plans: owner decision, 2026-11-09 — DM
   * limits removed; the Free plan is capped at 1,000/month, owner
   * decision 2026-12-02, reversing the 2026-11-09 removal for Free
   * only).
   */
  dmsPerMonth: number | null;
  /** AI drafting generations per month (drafting only — see Phase 7 scope). */
  aiDraftingGenerationsPerMonth: number;
  /** Viral Script Writer generations per month. */
  scriptWriterGenerationsPerMonth: number;
  /**
   * Follow-up messages per month (Phase 13 entitlement dimension).
   * Follow-ups are a subset of outbound messaging, capped separately
   * so a workspace cannot spend its whole DM budget on follow-up
   * nudges.
   */
  followUpsPerMonth: number;
}

/** Support tier for a plan (Phase 13 entitlement dimension). */
export type SupportLevel = 'community' | 'email' | 'priority-email' | 'dedicated';

export interface Plan {
  id: PlanId;
  /** Display name (owner-approved 2026-11-08). */
  name: string;
  status: CatalogueStatus;
  /**
   * True only for Enterprise: pricing is custom and sales-led, so the
   * plan carries NO price figure anywhere and can never be bought
   * through self-serve checkout (its stored prices stay zero and the
   * checkout route refuses zero-amount plans).
   */
  customPricing?: boolean;
  /** All eight display currencies are present for every plan, paid or free. */
  prices: Record<CurrencyCode, PlanPrice>;
  limits: PlanLimits;
  /** Data-retention tier in days (Phase 13). */
  dataRetentionDays: number;
  /** Support tier (Phase 13). */
  supportLevel: SupportLevel;
  /** Human-readable capability notes for the pricing surfaces. */
  capabilityNotes: string[];
}

const zeroPrice: PlanPrice = {
  monthlyMinor: 0,
  annualMonthlyMinor: 0,
  annualTotalMinor: 0,
};

// ── Per-country display prices (owner decision, 2026-11-29) ───────────
// Visitors see prices in their own country's currency. INR and USD
// figures are owner-approved and stay EXACTLY as set on 2026-11-08;
// the six display-only currencies below are converted from the USD
// figures at these FIXED rates (per 1 USD) and rounded to the
// nearest whole unit — this table is the single place to update
// when rates move. These are DISPLAY figures only: checkout still
// bills INR (India) or USD (everywhere else) — see ChargeCurrencyCode
// above and lib/billing/geo.ts.
export const USD_CONVERSION_RATES: Record<
  Exclude<CurrencyCode, 'INR' | 'USD'>,
  number
> = {
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.52,
  CAD: 1.38,
  AED: 3.67,
  SGD: 1.34,
} as const;

/**
 * Convert a USD price to a display-only currency at the fixed rate.
 * Each figure rounds to the nearest whole unit (minor units stay
 * integers); the annual total is the ROUNDED annual-monthly figure
 * × 12 so the two stay consistent (see the catalogue test).
 */
export function convertedFromUsd(
  usd: PlanPrice,
  currency: Exclude<CurrencyCode, 'INR' | 'USD'>,
): PlanPrice {
  const rate = USD_CONVERSION_RATES[currency];
  const monthlyMinor = Math.round((usd.monthlyMinor / 100) * rate) * 100;
  const annualMonthlyMinor = Math.round((usd.annualMonthlyMinor / 100) * rate) * 100;
  return {
    monthlyMinor,
    annualMonthlyMinor,
    annualTotalMinor: annualMonthlyMinor * 12,
  };
}

// Owner-approved USD figures (2026-11-08), named once so the
// display conversions below cannot drift from them.
const STARTER_USD: PlanPrice = { monthlyMinor: 500, annualMonthlyMinor: 400, annualTotalMinor: 4800 };
const GROWTH_USD: PlanPrice = { monthlyMinor: 900, annualMonthlyMinor: 700, annualTotalMinor: 8400 };
const PRO_USD: PlanPrice = { monthlyMinor: 1500, annualMonthlyMinor: 1200, annualTotalMinor: 14400 };

export const PLANS: readonly Plan[] = [
  {
    id: 'free',
    name: 'Free',
    status: CATALOGUE_STATUS,
    prices: {
      INR: { ...zeroPrice },
      USD: { ...zeroPrice },
      EUR: { ...zeroPrice },
      GBP: { ...zeroPrice },
      AUD: { ...zeroPrice },
      CAD: { ...zeroPrice },
      AED: { ...zeroPrice },
      SGD: { ...zeroPrice },
    },
    limits: {
      workspaces: 1,
      instagramAccounts: 1,
      teamSeats: 1,
      // Owner decision, 2026-11-10: active automations UNLIMITED
      // on every plan (was 3 here under the 2026-11-08 rule).
      activeAutomations: null,
      // Owner decision, 2026-12-02: the Free plan is capped at
      // 1,000 auto DMs per calendar month (reversing the 2026-11-09
      // removal of all DM caps for the Free plan only — it was
      // 1,000/month here under the 2026-11-08 rule). Paid plans
      // stay unlimited (dmsPerMonth: null).
      dmsPerMonth: 1000,
      aiDraftingGenerationsPerMonth: 20,
      scriptWriterGenerationsPerMonth: 10,
      followUpsPerMonth: 100,
    },
    dataRetentionDays: 30,
    supportLevel: 'community',
    capabilityNotes: [
      'Comment-to-DM, story-reply and keyword-DM automations',
      'Recipient opt-out handling, comment moderation basics, webhook safety and data-deletion compliance are included and unrestricted (see phase11-pricing-and-packaging.md §Safety floor)',
      'Creator Studio included (limited) — niche research, ideas, scripts, voiceover, transcripts, cross posting, SEO and projects',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    status: CATALOGUE_STATUS,
    prices: {
      // ₹299/mo monthly; ₹239/mo billed annually (₹2,868/yr) — owner-approved 2026-11-08
      INR: { monthlyMinor: 29900, annualMonthlyMinor: 23900, annualTotalMinor: 286800 },
      // $5/mo monthly; $4/mo billed annually ($48/yr) — USD figures set alongside (round 5)
      USD: STARTER_USD,
      // Display-only, converted from USD at the fixed rates above:
      // €5/€4 (€48/yr) · £4/£3 (£36/yr) · A$8/A$6 (A$72/yr) ·
      // C$7/C$6 (C$72/yr) · AED 18/15 (AED 180/yr) · S$7/S$5 (S$60/yr)
      EUR: convertedFromUsd(STARTER_USD, 'EUR'),
      GBP: convertedFromUsd(STARTER_USD, 'GBP'),
      AUD: convertedFromUsd(STARTER_USD, 'AUD'),
      CAD: convertedFromUsd(STARTER_USD, 'CAD'),
      AED: convertedFromUsd(STARTER_USD, 'AED'),
      SGD: convertedFromUsd(STARTER_USD, 'SGD'),
    },
    limits: {
      workspaces: 1,
      instagramAccounts: 1,
      teamSeats: 1,
      activeAutomations: null,
      dmsPerMonth: null,
      aiDraftingGenerationsPerMonth: 100,
      scriptWriterGenerationsPerMonth: 50,
      followUpsPerMonth: 500,
    },
    dataRetentionDays: 90,
    supportLevel: 'email',
    capabilityNotes: [
      'Everything in Free, with higher allowances',
      'Public comment replies and follow-up messages',
      'Creator Studio included',
      'Cross posting included — Facebook live now; Instagram, YouTube, LinkedIn and more coming soon',
    ],
  },
  {
    id: 'creator-pro',
    name: 'Growth',
    status: CATALOGUE_STATUS,
    prices: {
      // ₹499/mo monthly; ₹400/mo billed annually (₹4,800/yr) — owner order 2026-12-04 (was ₹500)
      INR: { monthlyMinor: 49900, annualMonthlyMinor: 40000, annualTotalMinor: 480000 },
      // $9/mo monthly; $7/mo billed annually ($84/yr)
      USD: GROWTH_USD,
      // Display-only, converted from USD at the fixed rates above:
      // €8/€6 (€72/yr) · £7/£6 (£72/yr) · A$14/A$11 (A$132/yr) ·
      // C$12/C$10 (C$120/yr) · AED 33/26 (AED 312/yr) · S$12/S$9 (S$108/yr)
      EUR: convertedFromUsd(GROWTH_USD, 'EUR'),
      GBP: convertedFromUsd(GROWTH_USD, 'GBP'),
      AUD: convertedFromUsd(GROWTH_USD, 'AUD'),
      CAD: convertedFromUsd(GROWTH_USD, 'CAD'),
      AED: convertedFromUsd(GROWTH_USD, 'AED'),
      SGD: convertedFromUsd(GROWTH_USD, 'SGD'),
    },
    limits: {
      workspaces: 3,
      instagramAccounts: 3,
      teamSeats: 3,
      activeAutomations: null,
      dmsPerMonth: null,
      aiDraftingGenerationsPerMonth: 500,
      scriptWriterGenerationsPerMonth: 300,
      followUpsPerMonth: 2500,
    },
    dataRetentionDays: 365,
    supportLevel: 'priority-email',
    capabilityNotes: [
      'Everything in Starter, for creators running several accounts',
      'Flow-graph automations, Traffic Guard, analytics',
      'Creator Studio included',
      'Cross posting included — Facebook live now; Instagram, YouTube, LinkedIn and more coming soon',
    ],
  },
  {
    id: 'agency',
    name: 'Pro',
    status: CATALOGUE_STATUS,
    prices: {
      // ₹799/mo monthly; ₹639/mo billed annually (₹7,668/yr) — owner-approved 2026-11-08
      INR: { monthlyMinor: 79900, annualMonthlyMinor: 63900, annualTotalMinor: 766800 },
      // $15/mo monthly; $12/mo billed annually ($144/yr)
      USD: PRO_USD,
      // Display-only, converted from USD at the fixed rates above:
      // €14/€11 (€132/yr) · £12/£9 (£108/yr) · A$23/A$18 (A$216/yr) ·
      // C$21/C$17 (C$204/yr) · AED 55/44 (AED 528/yr) · S$20/S$16 (S$192/yr)
      EUR: convertedFromUsd(PRO_USD, 'EUR'),
      GBP: convertedFromUsd(PRO_USD, 'GBP'),
      AUD: convertedFromUsd(PRO_USD, 'AUD'),
      CAD: convertedFromUsd(PRO_USD, 'CAD'),
      AED: convertedFromUsd(PRO_USD, 'AED'),
      SGD: convertedFromUsd(PRO_USD, 'SGD'),
    },
    limits: {
      workspaces: 5,
      instagramAccounts: 5,
      teamSeats: 5,
      activeAutomations: null,
      dmsPerMonth: null,
      aiDraftingGenerationsPerMonth: 2000,
      scriptWriterGenerationsPerMonth: 1000,
      followUpsPerMonth: 10000,
    },
    dataRetentionDays: 730,
    supportLevel: 'priority-email',
    capabilityNotes: [
      'Everything in Growth, with room for five accounts',
      'Workspace-level subscription, member roles (owner/admin/member)',
      'Creator Studio included',
      'Cross posting included — Facebook live now; Instagram, YouTube, LinkedIn and more coming soon',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    status: CATALOGUE_STATUS,
    // Custom pricing (owner instruction, 2026-11-08): positioned
    // "For Business / Agency" with a Contact Us action instead of a
    // price. Prices stay zero so no surface can render a figure and
    // checkout refuses the plan.
    customPricing: true,
    prices: {
      INR: { ...zeroPrice },
      USD: { ...zeroPrice },
      EUR: { ...zeroPrice },
      GBP: { ...zeroPrice },
      AUD: { ...zeroPrice },
      CAD: { ...zeroPrice },
      AED: { ...zeroPrice },
      SGD: { ...zeroPrice },
    },
    limits: {
      workspaces: 25,
      instagramAccounts: 25,
      teamSeats: 25,
      activeAutomations: null,
      dmsPerMonth: null,
      aiDraftingGenerationsPerMonth: 5000,
      scriptWriterGenerationsPerMonth: 2500,
      followUpsPerMonth: 25000,
    },
    dataRetentionDays: 730,
    supportLevel: 'dedicated',
    capabilityNotes: [
      'For Business / Agency — many accounts under one roof, structured as client workspaces',
      'Custom limits — accounts, seats and volumes agreed with you',
      'Priority support',
      'Creator Studio included',
      'Cross posting included — Facebook live now; Instagram, YouTube, LinkedIn and more coming soon',
    ],
  },
] as const;

export function getPlan(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan id: ${id}`);
  return plan;
}

export function isPaidPlan(plan: Plan): boolean {
  return plan.id !== 'free';
}

/** Self-serve paid plans: buyable through checkout once billing is live. */
export function isSelfServePaidPlan(plan: Plan): boolean {
  return isPaidPlan(plan) && !plan.customPricing;
}

// ── Trial policy — owner decision 2026-12-04 (supersedes 2026-11-30) ─────
// The Starter plan ONLY starts with a 15-day free trial. No card
// is taken upfront (the signup flow captures no payment details); at
// expiry the workspace drops back to Free unless its owner checks
// out. Growth and Pro have no trial — paid checkout only. The option
// list stays as data so the policy remains a configuration choice;
// the selected option is the owner's decision.

export type TrialCardModel =
  | 'card-upfront'
  | 'no-card-then-checkout'
  | 'authorized-mandate';

export type TrialExpiryBehaviour =
  | 'auto-downgrade-to-free'
  | 'payment-authorization-required';

export interface TrialOption {
  id: string;
  days: 7 | 14 | 15 | 30;
  cardModel: TrialCardModel;
  expiryBehaviour: TrialExpiryBehaviour;
  status: CatalogueStatus;
  /**
   * Invariant for every option, present and future: nobody is silently
   * auto-charged. A first charge requires clear consent plus a valid
   * payment mandate captured before the charge.
   */
  silentAutoChargeAllowed: false;
}

function trialOption(
  days: TrialOption['days'],
  cardModel: TrialCardModel,
  expiryBehaviour: TrialExpiryBehaviour,
): TrialOption {
  return {
    id: `${days}d-${cardModel}-${expiryBehaviour}`,
    days,
    cardModel,
    expiryBehaviour,
    status: CATALOGUE_STATUS,
    silentAutoChargeAllowed: false,
  };
}

export const TRIAL_OPTIONS: readonly TrialOption[] = [
  trialOption(7, 'card-upfront', 'payment-authorization-required'),
  trialOption(7, 'no-card-then-checkout', 'auto-downgrade-to-free'),
  trialOption(7, 'authorized-mandate', 'payment-authorization-required'),
  trialOption(14, 'card-upfront', 'payment-authorization-required'),
  trialOption(14, 'no-card-then-checkout', 'auto-downgrade-to-free'),
  trialOption(14, 'authorized-mandate', 'payment-authorization-required'),
  trialOption(15, 'card-upfront', 'payment-authorization-required'),
  trialOption(15, 'no-card-then-checkout', 'auto-downgrade-to-free'),
  trialOption(15, 'authorized-mandate', 'payment-authorization-required'),
  trialOption(30, 'card-upfront', 'payment-authorization-required'),
  trialOption(30, 'no-card-then-checkout', 'auto-downgrade-to-free'),
  trialOption(30, 'authorized-mandate', 'payment-authorization-required'),
] as const;

/** Selected by the owner on 2026-12-04 (owner order): 15 days, no card, downgrade to Free, Starter only. Supersedes the 2026-11-30 selection of 30 days on every self-serve paid plan. */
export const SELECTED_TRIAL_OPTION_ID: string | null =
  '15d-no-card-then-checkout-auto-downgrade-to-free';

export const SELECTED_TRIAL_OPTION: TrialOption | undefined = TRIAL_OPTIONS.find(
  (o) => o.id === SELECTED_TRIAL_OPTION_ID,
);

/** Trial length in days for the Starter plan (owner-set: 15, decided 2026-12-04). */
export const TRIAL_DAYS: number = SELECTED_TRIAL_OPTION?.days ?? 0;

/** The one plan a free trial is offered on (owner order, 2026-12-04). */
export const TRIAL_PLAN_ID: PlanId = 'starter';
