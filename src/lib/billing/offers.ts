/**
 * Date-window offer engine — Christmas + New Year 2026 (owner, 2026-12-05).
 *
 * The mechanic (fixed by the owner, do not redesign): 25% off the
 * FIRST paid month only, all self-serve paid plans, automatic — no
 * code. Renewal from month 2 is FULL price. The trial is untouched
 * (15-day, Starter only, no card) and Enterprise (custom pricing)
 * gets no discount.
 *
 * One config list drives everything: each offer is an id, a label,
 * a start/end instant and a discount percentage. The engine reads
 * SERVER time (the request's `new Date()`), so offers auto-start
 * and auto-end — nothing is removed by hand after 25 Dec / 5 Jan.
 * Future offers (Republic Day, Holi — dates NOT yet given) are just
 * new entries in OFFERS below; no other file needs to change for the
 * engine itself (surfaces read getActiveOffer, checkout reads
 * priceForFirstMonth).
 *
 * Windows are stored as UTC ISO strings; the instants below are the
 * IST boundaries the owner approved (IST = UTC+5:30):
 *   Christmas: 15 Dec 2026 00:00 IST → 25 Dec 2026 23:59:59.999 IST
 *   New Year:  26 Dec 2026 00:00 IST →  5 Jan 2027 23:59:59.999 IST
 * The two windows touch but never overlap (Christmas ends one
 * millisecond before New Year starts), so at most one offer is
 * ever active. A window is start-inclusive, end-inclusive.
 *
 * Discount math (money rule: integer minor units only, never
 * floats — see catalogue.ts): 25% off, rounded DOWN. INR floors
 * to a whole rupee (Cashfree orders are whole rupees: ₹299 →
 * ₹224, ₹499 → ₹374, ₹799 → ₹599). USD floors to the cent
 * ($5 → $3.75, $9 → $6.75, $15 → $11.25). Display-only
 * currencies (EUR/GBP/…) floor to their minor unit the same way
 * as USD — they are display only; checkout bills INR or USD.
 *
 * First-month-only is structural, not a flag: the discount is
 * computed ONLY at purchase time (priceForFirstMonth, called by
 * the checkout route) and only for the workspace's first-ever
 * paid purchase — a workspace that has already paid renews at
 * FULL price even inside a window (hasPaidBeforeSubscription
 * reads that off the subscription row: the trial writes
 * amountMinor 0, a payment writes the paid amount). There is no
 * recurring discount anywhere — renewalAmountMinor always
 * returns the catalogue price.
 */

import {
  getPlan,
  isSelfServePaidPlan,
  type CurrencyCode,
  type Plan,
  type PlanId,
} from "./catalogue";

/** One dated offer. startIso/endIso are UTC instants (see header). */
export interface OfferConfig {
  id: string;
  /** Short public label, e.g. "Christmas offer". */
  label: string;
  startIso: string;
  endIso: string;
  /** Whole percent off the first paid month, e.g. 25. */
  discountPct: number;
}

export const OFFERS: readonly OfferConfig[] = [
  {
    id: "christmas-2026",
    label: "Christmas offer",
    // 15 Dec 2026 00:00 IST → 25 Dec 2026 23:59:59.999 IST
    startIso: "2026-12-14T18:30:00.000Z",
    endIso: "2026-12-25T18:29:59.999Z",
    discountPct: 25,
  },
  {
    id: "new-year-2027",
    label: "New Year offer",
    // 26 Dec 2026 00:00 IST → 5 Jan 2027 23:59:59.999 IST
    startIso: "2026-12-25T18:30:00.000Z",
    endIso: "2027-01-05T18:29:59.999Z",
    discountPct: 25,
  },
] as const;

/** The serializable shape surfaces and APIs carry (no Dates). */
export interface ActiveOffer {
  id: string;
  label: string;
  discountPct: number;
  /** "25 Dec" / "5 Jan" — the offer's end date, rendered in IST. */
  endsLabel: string;
  startsIso: string;
  endsIso: string;
}

/** "25 Dec" / "5 Jan" — the offer's end date in IST. */
export function formatOfferEndLabel(offer: OfferConfig): string {
  const d = new Date(offer.endIso);
  return d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
}

export function toActiveOffer(offer: OfferConfig): ActiveOffer {
  return {
    id: offer.id,
    label: offer.label,
    discountPct: offer.discountPct,
    endsLabel: formatOfferEndLabel(offer),
    startsIso: offer.startIso,
    endsIso: offer.endIso,
  };
}

/** True when `now` falls inside the offer's window (inclusive both ends). */
export function isOfferActive(offer: OfferConfig, now: Date = new Date()): boolean {
  const t = now.getTime();
  return t >= Date.parse(offer.startIso) && t <= Date.parse(offer.endIso);
}

/**
 * The offer active at `now`, or null. At most one offer is ever
 * active (the windows never overlap); the first match wins.
 */
export function getActiveOffer(now: Date = new Date()): ActiveOffer | null {
  const found = OFFERS.find((o) => isOfferActive(o, now));
  return found ? toActiveOffer(found) : null;
}

/**
 * 25%-off price for one month, in minor units, rounded DOWN.
 * INR floors to a whole rupee (×100 paise); every other currency
 * floors to its minor unit (cents for USD). No float ever leaves
 * this function — the arithmetic is integer until the final
 * division, and the result is an integer.
 */
export function discountedMonthlyMinor(
  monthlyMinor: number,
  discountPct: number,
  currency: CurrencyCode,
): number {
  const discounted = Math.floor((monthlyMinor * (100 - discountPct)) / 100);
  if (currency === "INR") {
    // Whole rupees only: ₹224.25 → ₹224 (22400 paise).
    return Math.floor(discounted / 100) * 100;
  }
  return discounted;
}

export interface FirstMonthPrice {
  /** What the first month costs at `now` (discounted inside a window). */
  amountMinor: number;
  /** The catalogue price — the strikethrough figure when discounted. */
  originalMinor: number;
  /** The offer applied, or null outside every window. */
  offer: ActiveOffer | null;
}

/**
 * What a plan's FIRST paid month costs at `now`. Inside an offer
 * window a self-serve paid plan is discounted — but ONLY for the
 * workspace's first-ever paid purchase. Outside a window, Free,
 * and Enterprise (custom pricing) all pay the catalogue price.
 *
 * `firstPaidPurchase` (default true) is the renewal gate: a
 * workspace that has already paid once renews at FULL price even
 * inside a window — "first month only, then regular price". The
 * checkout route computes it from the subscription row (see
 * hasPaidBeforeSubscription); UI surfaces that do not know the
 * workspace's history pass nothing and show the offer — the
 * checkout route is the authority on what is actually charged.
 * The checkout route MUST call this — never a client param, query
 * string or cookie — so the charged amount follows the real
 * window and the real purchase history.
 */
export function priceForFirstMonth(
  plan: Plan,
  currency: CurrencyCode,
  now: Date = new Date(),
  opts: { firstPaidPurchase?: boolean } = {},
): FirstMonthPrice {
  const originalMinor = plan.prices[currency].monthlyMinor;
  if (!isSelfServePaidPlan(plan)) {
    return { amountMinor: originalMinor, originalMinor, offer: null };
  }
  if (opts.firstPaidPurchase === false) {
    return { amountMinor: originalMinor, originalMinor, offer: null };
  }
  const offer = getActiveOffer(now);
  if (!offer) {
    return { amountMinor: originalMinor, originalMinor, offer: null };
  }
  return {
    amountMinor: discountedMonthlyMinor(originalMinor, offer.discountPct, currency),
    originalMinor,
    offer,
  };
}

/**
 * Has this workspace ever paid? Read off the subscription row the
 * checkout route already loads: the trial route writes
 * amountMinor 0, and the webhook writes the PAID amount (> 0)
 * when a payment lands. So amountMinor > 0 ⟺ money was paid.
 * This is what keeps a lapsed trial (row: planId starter, status
 * expired, amountMinor 0 — never paid) eligible for the offer
 * while a lapsed PAID subscription (amountMinor > 0) renews at
 * full price.
 */
export function hasPaidBeforeSubscription(
  sub: { amountMinor: number } | null,
): boolean {
  return !!sub && sub.amountMinor > 0;
}

/**
 * What a RENEWAL month costs — always the full catalogue price.
 * There is no recurring discount: the offer is the first paid
 * month only, and a renewal is priced by priceForFirstMonth with
 * firstPaidPurchase false. (A renewal is just another checkout;
 * the discount never attaches to a second month.)
 */
export function renewalAmountMinor(plan: Plan, currency: CurrencyCode): number {
  return plan.prices[currency].monthlyMinor;
}

/**
 * Banner words, single-sourced: the shared OfferBanner component
 * and the pricing page (which cannot statically import JSX — see
 * its header) render from this, so the wording can never drift
 * between surfaces.
 */
export function offerBannerCopy(offer: ActiveOffer): { heading: string; body: string } {
  return {
    heading: `${offer.label} — ${offer.discountPct}% off your first month`,
    body: `${offer.discountPct}% off the first month on every paid plan. Ends ${offer.endsLabel}. First month only — from month 2, the regular price applies.`,
  };
}
export function priceForFirstMonthById(
  planId: PlanId,
  currency: CurrencyCode,
  now: Date = new Date(),
  opts: { firstPaidPurchase?: boolean } = {},
): FirstMonthPrice {
  return priceForFirstMonth(getPlan(planId), currency, now, opts);
}
