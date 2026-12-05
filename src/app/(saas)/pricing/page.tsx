import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { JsonLd } from "@/components/seo/JsonLd";
import { readBillingFlags } from "@/lib/billing/flags";
import { resolveActiveBillingProvider } from "@/lib/billing/activeProvider";
import { getActiveOffer } from "@/lib/billing/offers";
import {
  PRICING_DESCRIPTION,
  PRICING_TITLE,
  softwareApplicationJsonLd,
} from "@/lib/seo/schema";

/**
 * Page metadata (SEO pass, 2026-11-10, plan P1): keyword/price
 * title + description from the research templates, self-canonical,
 * social tags (the image comes from the root opengraph-image).
 */
export const metadata: Metadata = {
  title: PRICING_TITLE,
  description: PRICING_DESCRIPTION,
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: `${PRICING_TITLE} | open-autoDM`,
    description: PRICING_DESCRIPTION,
    url: "/pricing",
  },
  twitter: {
    title: `${PRICING_TITLE} | open-autoDM`,
    description: PRICING_DESCRIPTION,
  },
};

// Loaded via next/dynamic (the billing page's pattern) so this
// server page stays free of static client-component imports — the
// customer-journey render harness cannot parse a statically
// imported JSX component; it renders the client component file
// (src/components/pricing/PricingClient.tsx) directly instead.
const PricingClient = dynamic(() => import("@/components/pricing/PricingClient"));

/**
 * Pricing — server wrapper (launch fix, 2026-11-08).
 *
 * The page used to carry a static sentence claiming checkout was
 * "being switched on, so no plan can be purchased" — true when it
 * was written, stale the moment the owner wired Cashfree and
 * flipped the billing flags on: the page kept telling customers
 * they could not buy while checkout was live.
 *
 * The sentence now follows the SAME server-side state the
 * checkout route itself enforces (src/app/api/billing/checkout):
 * checkout is live exactly when BILLING_ENABLED is on AND
 * PAYMENTS_LIVE_MODE is on AND a payment provider is configured
 * (lib/billing/activeProvider — Cashfree primary, Razorpay
 * fallback). `checkoutLive` is computed here, server-side, and
 * passed down; the client component renders the sentence only
 * while the gate is closed, so the copy tracks reality on every
 * deployment without a code change when flags flip.
 */
export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string | string[] }>;
}) {
  const flags = readBillingFlags(process.env);
  const checkoutLive =
    flags.billingEnabled &&
    flags.paymentsLiveMode &&
    resolveActiveBillingProvider(process.env) !== null;

  // P0 review C2 (2026-11-30): the trial needs ONLY BILLING_ENABLED
  // — the trial route (src/app/api/billing/trial) answers 503
  // BILLING_DISABLED when it is off, while checkout needs billing
  // AND live payments AND a provider. The two gates are different,
  // so the page gets both booleans: checkoutLive decides the
  // "being switched on" banner, trialAvailable decides whether the
  // trial line and the "Start free trial" button may appear at
  // all. Passing trialAvailable down is what stops this page
  // advertising a trial the trial route would refuse.
  const trialAvailable = flags.billingEnabled;

  // Plan-picker mode (owner directive, 2026-11-10): the dashboard
  // routes brand-new users here ONCE with ?welcome=1 when they
  // have no plan state and no recorded choice. The client renders
  // the plan-choice banner + choice-recording actions for
  // signed-in users in that mode; a plain public visit is
  // unchanged.
  const params = await searchParams;
  const welcome = params.welcome === "1";

  // Offer (Christmas / New Year 2026): the active window is
  // evaluated SERVER-side at request time (server clock, IST
  // windows in lib/billing/offers.ts) and passed down — the banner
  // and discounted prices render only while a window is active,
  // and nothing shows before 15 Dec. The checkout route applies
  // the same engine, so the page can never advertise a discount
  // checkout would refuse.
  const activeOffer = getActiveOffer(new Date());

  // SoftwareApplication JSON-LD (SEO fix, 2026-12-01): schema.ts
  // documents this entity as reused on /, /auto-dm and /pricing,
  // but the pricing page never rendered it — fixed here so search
  // engines see ONE canonical product entity on all three pages.
  return (
    <>
      <JsonLd data={softwareApplicationJsonLd()} />
      <PricingClient checkoutLive={checkoutLive} trialAvailable={trialAvailable} welcome={welcome} activeOffer={activeOffer} />
    </>
  );
}
