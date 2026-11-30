/**
 * GET /api/public/site-state — public billing-state surface (P0
 * review C2, 2026-11-30).
 *
 * Returns the two booleans the public pages need to stay honest,
 * computed server-side from the SAME state the billing routes
 * enforce — never hard-coded in client copy:
 *  - checkoutLive: BILLING_ENABLED && PAYMENTS_LIVE_MODE && a
 *    payment provider is configured (the checkout route's gate).
 *  - trialAvailable: BILLING_ENABLED only (the trial route's
 *    gate — it answers 503 BILLING_DISABLED when this is off).
 *
 * Read-only, unauthenticated, no PII. The homepage (a client
 * component — src/app/page.tsx) fetches this on mount and renders
 * its pricing intro from the returned state, so the sentence
 * tracks reality when flags flip without a code change. Until the
 * fetch resolves, the homepage renders the conservative fallback
 * ("checkout is being switched on") — the state that understates
 * rather than over-promises.
 */
import { NextResponse } from 'next/server';
import { readBillingFlags } from '@/lib/billing/flags';
import { resolveActiveBillingProvider } from '@/lib/billing/activeProvider';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const flags = readBillingFlags(process.env);
  const checkoutLive =
    flags.billingEnabled &&
    flags.paymentsLiveMode &&
    resolveActiveBillingProvider(process.env) !== null;
  return NextResponse.json({ checkoutLive, trialAvailable: flags.billingEnabled });
}
