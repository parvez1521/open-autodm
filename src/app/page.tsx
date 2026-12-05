import NextDynamic from "next/dynamic";
import { readBillingFlags } from "@/lib/billing/flags";
import { resolveActiveBillingProvider } from "@/lib/billing/activeProvider";
import { getActiveOffer } from "@/lib/billing/offers";

/**
 * Homepage — server wrapper (billing-copy audit P2 + P3a,
 * 2026-12-02).
 *
 * The landing page itself is the client component
 * src/components/home/LandingPage.tsx (the pricing page's
 * pattern: route file = thin server wrapper, UI = client
 * component). This wrapper reads the billing flags server-side
 * — the SAME state the checkout and trial routes enforce
 * (BILLING_ENABLED + PAYMENTS_LIVE_MODE + a configured
 * provider) — and passes checkoutLive / trialAvailable down as
 * props, so the SSR HTML already carries the live wording.
 *
 * Before this fix the homepage fetched /api/public/site-state
 * on mount with a null-until-fetch fallback, so the served HTML
 * said "Checkout is being switched on" while visitors saw
 * "Checkout is live" once the fetch resolved — the SSR /
 * rendered-DOM contradiction. The client fetch remains in the
 * component as a refresh; the initial state now comes from
 * these props, never null.
 *
 * force-dynamic: the flags must be read at REQUEST time on the
 * worker, not baked in at build time — the build box has no
 * BILLING_ENABLED / PAYMENTS_LIVE_MODE set, so a static
 * prerender would bake the closed gate into every deploy.
 * (The pricing wrapper stays live for the same reason via its
 * searchParams read; this route has no searchParams, so the
 * dynamic export is stated explicitly.)
 *
 * Loaded via next/dynamic so this server page stays free of
 * static client-component imports — the customer-journey render
 * harness cannot parse a statically imported JSX component; it
 * renders the client component file directly instead. (Same
 * reason as the pricing wrapper.)
 */
export const dynamic = "force-dynamic";

const LandingPage = NextDynamic(() => import("@/components/home/LandingPage"));

export default async function HomePage() {
  const flags = readBillingFlags(process.env);
  const checkoutLive =
    flags.billingEnabled &&
    flags.paymentsLiveMode &&
    resolveActiveBillingProvider(process.env) !== null;

  // P0 review C2 (2026-11-30): the trial needs ONLY
  // BILLING_ENABLED — the trial route answers 503
  // BILLING_DISABLED when it is off, while checkout needs
  // billing AND live payments AND a provider. The two gates are
  // different, so the page gets both booleans.
  const trialAvailable = flags.billingEnabled;

  // Offer (Christmas / New Year 2026): the active window,
  // evaluated server-side at request time — the homepage banner
  // and discounted pricing-column prices render only while a
  // window is active (null before 15 Dec, so nothing shows until
  // the window opens). Same engine the checkout route applies.
  const activeOffer = getActiveOffer(new Date());

  return <LandingPage checkoutLive={checkoutLive} trialAvailable={trialAvailable} activeOffer={activeOffer} />;
}
