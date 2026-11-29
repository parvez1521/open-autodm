import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { readSaasFlags } from "@/lib/billing/flags";
import { GET_STARTED_DESCRIPTION, GET_STARTED_TITLE } from "@/lib/seo/schema";

/**
 * Page metadata (SEO pass, 2026-11-10, plan P1): template title +
 * description, self-canonical, social tags.
 */
export const metadata: Metadata = {
  title: GET_STARTED_TITLE,
  description: GET_STARTED_DESCRIPTION,
  alternates: { canonical: "/get-started" },
  openGraph: {
    title: `${GET_STARTED_TITLE} | open-autoDM`,
    description: GET_STARTED_DESCRIPTION,
    url: "/get-started",
  },
  twitter: {
    title: `${GET_STARTED_TITLE} | open-autoDM`,
    description: GET_STARTED_DESCRIPTION,
  },
};

// Loaded on demand: the signup form ships only when signup is open,
// and the page's closed-signup render — which the page tests
// exercise in a no-JSX-transform harness (tests/customer-journey) —
// stays free of client-component imports.
const SignupForm = dynamic(
  () => import("@/components/auth/SignupForm").then((m) => m.SignupForm),
);

/**
 * Signup page — lives at /get-started, NOT /signup, on purpose.
 * The route-name invariant (tests/signup-protection.test.ts) forbids
 * any route segment named for signup/registration.
 *
 * Behaviour is controlled by PUBLIC_SIGNUP_ENABLED (owner decision
 * 2026-11-30: public signup is OPEN by default for the hosted
 * service; setting PUBLIC_SIGNUP_ENABLED=false closes it):
 *  - OFF: the page renders ONLY the disabled state below — no form,
 *    no auth call.
 *  - ON (the default): the page renders the real SignupForm — the
 *    single component in this tree allowed to use the
 *    supabase.auth signUp method; see
 *    src/components/auth/SignupForm.tsx and the scoped exemption in
 *    tests/signup-protection.test.ts. The instance access gate
 *    (src/lib/signupProtection.ts) still applies to every identity
 *    afterwards: anonymous identities are always denied, and an owner
 *    allowlist, when configured, still narrows who may operate the
 *    instance — including self-registered users.
 */
export default function GetStartedPage() {
  const flags = readSaasFlags(process.env);

  if (!flags.publicSignupEnabled) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-card p-6" data-testid="signup-disabled">
        <h1 className="font-heading text-xl font-semibold">Signup is not open yet</h1>
        <p className="text-sm text-muted-foreground">
          Signup is closed right now. If you were invited, sign in with the
          account that was created for you.
        </p>
        <p className="text-[12px] text-muted-foreground">
          (Public signup is controlled by PUBLIC_SIGNUP_ENABLED, which is on by default for the hosted service.)
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm" data-testid="signup-form">
      <SignupForm />
      <p className="mt-4 text-center text-[12px] leading-relaxed text-muted-foreground">
        Next steps after signup: confirm your email, then sign in to your console and
        connect Instagram.
      </p>
    </div>
  );
}
