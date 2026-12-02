import type { Metadata } from 'next';
import { LegalLayout } from '@/components/legal/LegalLayout';
import Link from 'next/link';

export const metadata: Metadata = {
  // Bare segment — the root template renders "Terms of Service | open-autoDM".
  title: 'Terms of Service',
  description: 'The terms for using open-autoDM, the Instagram comment-to-DM automation platform.',
  alternates: { canonical: '/terms' },
  openGraph: {
    title: 'Terms of Service | open-autoDM',
    description: 'The terms for using open-autoDM, the Instagram comment-to-DM automation platform.',
    url: '/terms',
  },
  twitter: {
    title: 'Terms of Service | open-autoDM',
    description: 'The terms for using open-autoDM, the Instagram comment-to-DM automation platform.',
  },
};

export default function TermsOfServicePage() {
  return (
    <LegalLayout
      title="Terms of Service"
      subtitle="Usage conditions, compliance guidelines, and service boundaries for operating open-autoDM."
      lastUpdated="November 30, 2026"
      activePath="/terms"
    >
      {/* Acceptance */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">1. Acceptance of Terms</h2>
        <p>
          By accessing or using open-autoDM, connecting an Instagram Professional or Creator account,
          or setting up automated replies, you agree to be bound by these Terms of Service. If you do not agree to these
          terms, you must not use or connect accounts to this application.
        </p>
      </section>

      {/* Permitted Use & Meta Compliance */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">2. Permitted Use &amp; Platform Compliance</h2>
        <p>
          open-autoDM is provided to facilitate legitimate, creator-to-audience communication on Instagram through
          automated comment responses and direct messaging.
        </p>
        <p>As a condition of using this service, you agree that:</p>
        <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
          <li>
            <strong className="text-foreground">Meta Platform Rules:</strong> You will comply at all times with{' '}
            <a
              href="https://developers.facebook.com/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline hover:text-foreground"
            >
              Meta Platform Terms
            </a>
            , the{' '}
            <a
              href="https://help.instagram.com/581066165581870"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline hover:text-foreground"
            >
              Instagram Community Guidelines
            </a>
            , and all applicable developer policies.
          </li>
          <li>
            <strong className="text-foreground">No Spam or Harassment:</strong> You will not use open-autoDM to send
            unsolicited bulk spam, deceptive promotions, harassment, malicious links, or repetitive mass direct
            messages.
          </li>
          <li>
            <strong className="text-foreground">Honoring User Intent:</strong> If an Instagram user requests to stop
            receiving automated direct messages or disconnects from your community, you must respect their request and
            desist from automated outreach.
          </li>
        </ul>
      </section>

      {/* Account Authorization */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">3. Account Ownership &amp; Authorization</h2>
        <p>
          You represent and warrant that you are the verified owner of, or have explicit legal authorization to manage,
          any Instagram Professional or Creator account connected to open-autoDM.
        </p>
        <p className="text-muted-foreground">
          You are solely responsible for maintaining the confidentiality of your login credentials, environment
          variables, and access tokens. You accept full responsibility for all activities, messages, and content
          dispatched through your connected Instagram accounts.
        </p>
      </section>

      {/* Platform & API Limitations */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">4. Third-Party Platform Dependencies &amp; Limitations</h2>
        <p>
          open-autoDM relies on external application programming interfaces (APIs) provided by Meta Platforms, Inc.
          (Instagram Graph API), Supabase, and Cloudflare. You acknowledge and accept that:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
          <li>
            <strong>API Availability &amp; Changes:</strong> Meta may modify rate limits, adjust API endpoints, alter
            messaging windows, or revoke permissions at its discretion without prior notice.
          </li>
          <li>
            <strong>Built-In Safeguards:</strong> While open-autoDM implements rate limiters, circuit breakers, 7-day
            comment reply windows, and duplicate send prevention, the software cannot prevent account penalties or
            throttling imposed directly by Meta if your automation content violates platform policies.
          </li>
          <li>
            <strong>No Guarantee of Delivery:</strong> System delays, network blips, or upstream platform downtime may
            occasionally prevent or delay automated message delivery.
          </li>
        </ul>
      </section>

      {/* Disconnection & Termination */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">5. Disconnection &amp; Termination</h2>
        <p>
          You may terminate service for any connected Instagram account at any time by navigating to{' '}
          <strong className="text-foreground">Settings → Connected Accounts → Disconnect</strong>.
        </p>
        <p className="text-muted-foreground">
          open-autoDM reserves the right to suspend or revoke access to the service, pause automations, or
          remove connected accounts immediately and without liability if an account is found to be in violation of
          these Terms, generating policy flags, or compromising system stability.
        </p>
      </section>

      {/* Plans, Free Trial, Billing & Cancellation */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">6. Plans, Free Trial, Billing &amp; Cancellation</h2>
        <p>
          <strong className="text-foreground">Plans.</strong> open-autoDM is offered on a Free plan
          and on monthly paid plans (Starter, Growth and Pro, plus custom Enterprise pricing). The
          current prices are shown on the pricing page. Paid plans include unlimited automated DMs;
          the Free plan includes 1,000 automated DMs per month. All plans include unlimited
          automations; the limits that differ between plans (Instagram accounts, AI drafting
          and Script Writer generations, follow-ups, data retention and support) are shown on the
          pricing page.
        </p>
        <p>
          <strong className="text-foreground">Free trial.</strong> Every paid plan starts with a
          30-day free trial. No card and no payment method is needed to start a trial, and no payment
          method is collected until you choose to start a paid plan. A trial is limited to one per
          workspace and one per user.
        </p>
        <p>
          <strong className="text-foreground">No automatic charges.</strong> You are never charged
          automatically. A trial that ends without you choosing a paid plan returns your workspace to
          the Free plan: your automations and settings are kept, and anything above the Free
          plan&apos;s limits is paused until you choose a paid plan again. Nothing is deleted when a
          trial ends.
        </p>
        <p>
          <strong className="text-foreground">Paying for a plan.</strong> Paid plans are billed
          monthly. Payments are processed by Cashfree; card and bank details are entered on
          Cashfree&apos;s pages and are never received or stored by open-autoDM. A paid period
          simply lapses at its end unless you make a renewal payment — there is no autopay.
        </p>
        <p>
          <strong className="text-foreground">Cancellation.</strong> To cancel a paid plan, email{' '}
          <a href="mailto:work.techhacksai@gmail.com" className="text-primary underline hover:text-foreground">
            work.techhacksai@gmail.com
          </a>{' '}
          from the email address you sign in with and include your workspace name. We will confirm the
          cancellation by email and tell you the date it takes effect, which is the end of your
          current paid period. When a paid plan is cancelled, the workspace returns to the Free plan;
          your automations and settings are kept and nothing is deleted. There is no self-serve
          cancel button in the console yet. See the{' '}
          <Link href="/refund" className="text-primary underline hover:text-foreground">
            Refund &amp; Cancellation page
          </Link>{' '}
          for the full cancellation and refund process.
        </p>
        <p className="text-muted-foreground">
          <strong className="text-foreground">Refunds.</strong> No refund window or eligibility rule
          is defined in these Terms. To request a refund, email the address above with your workspace
          name and payment date; every request is reviewed and answered by email, and payments are
          processed by Cashfree.
        </p>
      </section>

      {/* Disclaimer of Warranties */}
      <section className="space-y-3">
        <h2 className="text-xl font-heading font-bold text-foreground">7. Disclaimer of Warranties</h2>
        <p>
          open-autoDM is a hosted service provided on an &quot;as is&quot; and &quot;as available&quot;
          basis, without warranties of any kind, express or implied, including but not limited to
          warranties of merchantability, fitness for a particular purpose, and non-infringement. We do
          not warrant that the service will be uninterrupted, error-free, or free of harmful
          components, or that any automated message will be delivered. To the maximum extent permitted
          by applicable law, open-autoDM and its operators are not liable for any claim, damages,
          loss of data, or account restrictions arising from the use of the service, including any
          action taken by Meta Platforms, Inc. in connection with a connected Instagram account.
        </p>
      </section>

      {/* Contact */}
      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xl font-heading font-bold text-foreground">8. Questions &amp; Support</h2>
        <p>
          For inquiries regarding these Terms of Service or to report misuse of an automation operating through this
          system, please reach out to open-autoDM Administration:
        </p>
        <div className="p-4 rounded-lg bg-muted/30 border border-border flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="font-semibold text-foreground text-[14px]">open-autoDM Administration</p>
            <p className="text-xs text-muted-foreground">Terms &amp; Operational Inquiries</p>
          </div>
          <a
            href="mailto:work.techhacksai@gmail.com"
            className="text-sm font-mono text-primary hover:underline hover:text-foreground transition-colors"
          >
            work.techhacksai@gmail.com
          </a>
        </div>
      </section>
    </LegalLayout>
  );
}
