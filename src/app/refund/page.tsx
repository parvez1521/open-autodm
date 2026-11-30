/**
 * Refund & Cancellation — created 2026-11-30 (P0 readiness).
 *
 * What this page states, and what it deliberately does NOT state:
 *  - Cancellation is by email to work.techhacksai@gmail.com. There is NO
 *    self-serve "Cancel plan" button in the console yet (verified:
 *    no cancellation UI exists in src/components/billing or
 *    src/app/(main)/billing), so this page does not invent a
 *    console path. When a console cancel flow ships, this page
 *    must be updated to describe it.
 *  - Refunds: no refund window or eligibility rule has been set by
 *    the owner, so this page does not invent one. It states the
 *    request route (email, with workspace name and payment date)
 *    and that every request is reviewed and answered by email.
 *  - Trial expiry: states the implemented behaviour — a trial that
 *    ends without a paid plan returns the workspace to Free, with
 *    automations and settings kept and paid-only functionality
 *    paused (lib/billing/trial.ts + lib/entitlements/service.ts:
 *    expired → Free default; nothing is deleted on lapse).
 *  - No automatic charges: no payment method is collected until a
 *    paid plan is chosen, so no charge can occur at trial end.
 */
import type { Metadata } from 'next';
import { LegalLayout } from '@/components/legal/LegalLayout';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Refund & Cancellation',
  description: 'How to cancel an OpenDM paid plan, what happens when a free trial ends, and how to request a refund.',
  alternates: { canonical: '/refund' },
  openGraph: {
    title: 'Refund & Cancellation | open-autoDM',
    description: 'How to cancel an OpenDM paid plan, what happens when a free trial ends, and how to request a refund.',
    url: '/refund',
  },
  twitter: {
    title: 'Refund & Cancellation | open-autoDM',
    description: 'How to cancel an OpenDM paid plan, what happens when a free trial ends, and how to request a refund.',
  },
};

export default function RefundPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation"
      subtitle="How to cancel a paid plan, what happens when your free trial ends, and how to ask for a refund."
      lastUpdated="November 30, 2026"
      activePath="/refund"
    >
      {/* Cancellation */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">1. How to cancel a paid plan</h2>
        <p>
          To cancel a paid plan, email{' '}
          <a href="mailto:work.techhacksai@gmail.com" className="text-primary hover:underline">
            work.techhacksai@gmail.com
          </a>{' '}
          from the email address you sign in with, and include your workspace name. We will confirm the
          cancellation by email and tell you the date it takes effect, which is the end of your
          current paid period.
        </p>
        <p className="text-muted-foreground">
          When a paid plan is cancelled, the workspace returns to the Free plan at the end of the
          current paid period. Your automations and settings are kept. Anything above the Free
          plan&apos;s limits — such as additional Instagram accounts — is paused until you choose a
          paid plan again. Nothing is deleted when you cancel.
        </p>
        <p className="text-muted-foreground">
          You can also disconnect a connected Instagram account at any time in{' '}
          <strong className="text-foreground">Settings → Connected Accounts → Disconnect</strong> (see{' '}
          <Link href="/terms" className="text-primary hover:underline">
            Terms of Service §5
          </Link>
          ). Disconnecting an account stops its automations; it does not cancel your paid plan.
        </p>
      </section>

      {/* Trial expiry */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">2. What happens when a free trial ends</h2>
        <p>
          Every paid plan starts with a 30-day free trial, and no card is needed to start it. If you do
          nothing when the trial ends, the workspace returns to the Free plan automatically. Your
          automations and settings are kept, and anything above the Free plan&apos;s limits is paused
          until you choose a paid plan.
        </p>
        <p className="text-muted-foreground">
          You are never charged automatically: no payment method is collected until you choose a paid
          plan, so no charge can occur at the end of a trial.
        </p>
      </section>

      {/* Refunds */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">3. Refunds</h2>
        <p>
          If you paid for a plan and want a refund, email{' '}
          <a href="mailto:work.techhacksai@gmail.com" className="text-primary hover:underline">
            work.techhacksai@gmail.com
          </a>{' '}
          from the email address you sign in with, and include your workspace name and the date of the
          payment. Every refund request is reviewed and answered by email.
        </p>
        <p className="text-muted-foreground">
          Payments are processed by Cashfree; card and bank details are entered on Cashfree pages and
          are never received or stored by open-autoDM.
        </p>
      </section>

      {/* Contact */}
      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xl font-heading font-bold text-foreground">4. Questions</h2>
        <p>
          For anything about cancellation or refunds, write to{' '}
          <a href="mailto:work.techhacksai@gmail.com" className="text-primary hover:underline">
            work.techhacksai@gmail.com
          </a>
          . Email is the support channel for open-autoDM.
        </p>
      </section>
    </LegalLayout>
  );
}
