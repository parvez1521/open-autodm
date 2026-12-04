/**
 * Onboarding — the customer-facing getting-started guide
 * (rewritten 2026-11-30, P0 readiness, owner decision).
 *
 * The previous version of this page rendered internal engineering
 * notes from the journey state machine. This version is a plain
 * 4-step user guide: create an account, choose a plan, connect
 * Instagram, turn on your first automation. No internal
 * terminology appears on the page.
 */

import type { Metadata } from "next";

// Onboarding is a signed-in user guide, not a landing page (SEO
// fix, 2026-12-01): it had no metadata export at all. Keep it out
// of the index.
export const metadata: Metadata = {
  title: "Get set up",
  description:
    "Four steps from signup to your first automated DM: create an account, choose a plan, connect Instagram, turn on your first automation.",
  robots: { index: false, follow: false },
};

export default function OnboardingPage() {
  const steps = [
    {
      title: "Create your account",
      body: "Sign up with your email and password. No card needed. Confirm your email, then sign in to your console.",
    },
    {
      title: "Choose a plan",
      body: "Start on the Free plan, or start a 15-day free trial of the Starter plan — no card needed. You can change plans any time in Billing. Paid plans are monthly only: Starter ₹299, Growth ₹499 (3 Instagram accounts), Pro ₹799 (5 accounts).",
    },
    {
      title: "Connect Instagram",
      body: "Connect your Instagram account and grant three permissions: basic profile access, managing messages and managing comments. OpenDM runs on OpenDM's own Meta app, approved by Meta for Instagram — you do not need to create your own Meta app. You can disconnect at any time.",
    },
    {
      title: "Turn on your first automation",
      body: "Pick a post, choose a keyword, write the DM. Test it from a second account before you publish — comment your keyword and check that the DM lands.",
    },
  ] as const;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Get set up</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Four steps from signup to your first automated DM.
        </p>
      </div>
      <ol className="space-y-2">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[12px] font-semibold">
              {i + 1}
            </span>
            <div>
              <p className="text-sm font-medium">{step.title}</p>
              <p className="text-[13px] text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium">Before you connect Instagram</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          You will be asked to grant OpenDM&apos;s own Meta app permission to read comments on
          your account and send direct messages on your behalf. That is the minimum needed for
          comment-to-DM automations. You can disconnect at any time, and audience opt-outs and
          data-deletion requests are always honoured — on every plan, including Free.
        </p>
      </div>
    </div>
  );
}
