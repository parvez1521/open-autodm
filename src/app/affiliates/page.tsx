import type { Metadata } from "next";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, faqPageJsonLd, type FaqEntry } from "@/lib/seo/schema";

/**
 * /affiliates — creator affiliate program (owner order, 2026-12-03).
 * Only shipped program facts: 30% recurring commission on every
 * paid order (renewals included), 30-day cookie, one 6-digit code
 * per affiliate plus a personal /ref/<code> link, manual payouts
 * (UPI or bank) from the affiliate dashboard. No testimonials, no
 * ratings, no invented numbers. Creators referring NEW OpenDM users
 * — this is a different thing from agencies bringing clients (see
 * /for-agencies, which keeps its own no-commission line).
 */
const TITLE = "Affiliates — Earn 30% on Every OpenDM Referral";
const DESCRIPTION =
  "Share OpenDM with creators and earn 30% of every payment they make, every month they stay subscribed. A 6-digit code and a personal link, tracked for 30 days.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/affiliates" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/affiliates",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Who can join?",
    a: "Any creator with an OpenDM account. Join once from your affiliate dashboard and you get a 6-digit code and a personal link the same minute. There is no application queue and no follower minimum.",
  },
  {
    q: "What do I earn?",
    a: "30% of every payment a referred user makes, for as long as they stay subscribed. A Starter plan at ₹299 a month earns ₹89.70 a month; a Growth plan at ₹499 earns ₹149.70. Renewals pay again, because every renewal is a new payment.",
  },
  {
    q: "How does tracking work?",
    a: "Two ways. Your personal link (opendm.in/ref/your-code) drops a 30-day cookie when someone opens it. Or the person types your 6-digit code at signup — a typed code always wins over a link cookie. If they sign up within 30 days of clicking, the referral is yours.",
  },
  {
    q: "When do I get paid?",
    a: "Earnings land as pending the moment a referred payment succeeds. Payouts are manual: add your UPI ID or bank details on your dashboard, and the OpenDM team pays out pending earnings and marks them paid with a transaction reference.",
  },
  {
    q: "Does my friend pay more?",
    a: "No. The referral changes nothing about their price or plan. The 30% comes from OpenDM's side of the payment.",
  },
  {
    q: "Can I refer myself?",
    a: "No. A referral only counts for a new user, and your own account can never be your own referral.",
  },
];

const STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Join in one click",
    body: "Open your affiliate dashboard and join. Your 6-digit code and personal link are generated on the spot — nothing to apply for.",
  },
  {
    n: "02",
    title: "Share your link or code",
    body: "Put the link in your bio, video description or community post, or just tell people your code. Anyone who signs up through it within 30 days counts as yours.",
  },
  {
    n: "03",
    title: "Earn on every payment",
    body: "Every time a referred user pays — first month and every renewal — 30% lands in your earnings. Watch clicks, signups and payouts on the same dashboard.",
  },
];

const NUMBERS: { title: string; body: string }[] = [
  {
    title: "30% recurring",
    body: "Thirty percent of every payment, not just the first one. A referred user who stays a year pays you twelve times.",
  },
  {
    title: "30-day cookie",
    body: "Someone who clicks your link and signs up within 30 days is your referral, even if they come back days later.",
  },
  {
    title: "A code and a link",
    body: "One 6-digit code to say out loud on camera, and one personal link to paste anywhere. Both track to the same account.",
  },
  {
    title: "Paid by UPI or bank",
    body: "Add your UPI ID or bank details once on your dashboard. Payouts are manual, with a transaction reference on every one.",
  },
];

export default function AffiliatesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Affiliates", path: "/affiliates" },
        ])}
      />

      {/* Header — mirrors the landing chrome. */}
      <header className="relative z-10 border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
          <a href="/" className="flex items-center gap-3" aria-label="open-autoDM home">
            <LogoMark className="h-8 w-8" />
            <LogoWordmark className="text-[15px]" />
          </a>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
            <a href="/for-creators" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              For Creators
            </a>
            <a href="/for-agencies" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              For Agencies
            </a>
            <a href="/pricing" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              Pricing
            </a>
            <a href="#faq" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href="/login"
              className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
            >
              Sign in
            </a>
            <a
              href="/get-started"
              className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Get started
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:pt-16 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted-foreground">
            <a href="/" className="transition-colors hover:text-foreground">Home</a>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-foreground">Affiliates</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Recommend OpenDM. Earn 30% every month.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              You already tell creators which tools to use. Share your
              OpenDM link or code, and every creator who signs up through
              you earns you 30% of every payment they make, for as long as
              they stay subscribed.
            </p>
            <p className="mt-4 text-sm font-medium leading-relaxed">
              30% recurring commission. 30-day cookie. Payouts by UPI or bank.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="conic-glow-pill">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-obsidian/30 bg-side px-5 text-sm font-bold text-obsidian"
                >
                  Join the program
                  <ArrowRight className="h-4 w-4" />
                </a>
              </span>
              <a
                href="/affiliates/dashboard"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Open your affiliate dashboard
              </a>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Already have an account? The dashboard link above takes you straight to your code.
            </p>
          </Reveal>
        </section>

        {/* ── The numbers ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The deal</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four numbers, no <em>fine print</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 space-y-10">
              {NUMBERS.map((item) => (
                <Reveal key={item.title}>
                  <h3 className="font-heading text-xl font-semibold">{item.title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                </Reveal>
              ))}
            </div>
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              The math is public: Starter is ₹299 a month, so one Starter
              referral pays ₹89.70 a month. Growth is ₹499, so one Growth
              referral pays ₹149.70. Pro is ₹799, so one Pro referral pays
              ₹239.70. The full price list is on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── How it works ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How it works</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Join, share, <em>earn</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 space-y-10">
              {STEPS.map((step) => (
                <Reveal key={step.n}>
                  <div className="flex gap-5">
                    <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                    <div>
                      <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── What counts ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What counts</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                A signup is not a <em>sale</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Free signups and trial starts do not earn anything — there
                  is no payment behind them. The earning starts when a
                  referred user pays for a plan, and it repeats on every
                  renewal while they stay subscribed. If they cancel, the
                  earnings stop with the payments. Nothing is charged to
                  the referred user for using your link or code.
                </p>
              </div>
              <ul className="mt-8 space-y-3">
                {[
                  "Clicks and signups are tracked on your dashboard",
                  "Earnings appear when a referred payment succeeds",
                  "Renewals earn again, at the same 30%",
                  "Payouts are manual, with a reference on each one",
                ].map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────── */}
        <section id="faq" className="scroll-mt-16 border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">FAQ</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Frequently asked <em>questions</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 max-w-3xl divide-y divide-border border-y border-border">
              {FAQS.map((f) => (
                <div key={f.q} className="py-6">
                  <h3 className="font-heading text-[15px] font-semibold">{f.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </div>
              ))}
            </div>

            <Reveal className="mt-14 max-w-3xl">
              <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Your audience already asks what you <em>use</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Join the program, copy your link, and answer the question
                once — the link keeps working after that.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Join the program
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/pricing"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See pricing
                </a>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer — mirrors the landing footer. */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-10">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-6 w-6" />
            <span className="text-[13px] text-muted-foreground">open-autoDM</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[13px] text-muted-foreground">
            <a href="/for-creators" className="transition-colors hover:text-foreground">
              For Creators
            </a>
            <a href="/for-agencies" className="transition-colors hover:text-foreground">
              For Agencies
            </a>
            <a href="/affiliates" className="transition-colors hover:text-foreground">
              Affiliates
            </a>
            <a href="/pricing" className="transition-colors hover:text-foreground">
              Pricing
            </a>
            <a href="/get-started" className="transition-colors hover:text-foreground">
              Get started
            </a>
            <a href="/privacy-policy" className="transition-colors hover:text-foreground">
              Privacy Policy
            </a>
            <a href="/terms" className="transition-colors hover:text-foreground">
              Terms
            </a>
            <a href="/data-deletion" className="transition-colors hover:text-foreground">
              Data Deletion
            </a>
            <a href="/login" className="transition-colors hover:text-foreground">
              Sign in
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
