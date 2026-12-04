import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  HowToJsonLd,
} from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /how-to-automate-instagram-dms-free — SEO guide (2026-12-05,
 * programmatic SEO batch 1, Tier 1).
 * Automating Instagram DMs free, honestly: the Free plan is 1,000
 * DMs a month — never "free unlimited" — plus setup, what happens
 * at the limit, and when Starter at ₹299 makes sense.
 * Only shipped product facts: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers.
 */

const PAGE_TITLE = "How to Automate Instagram DMs Free (1,000/mo)";
const PAGE_DESCRIPTION =
  "How to automate Instagram DMs free: OpenDM’s free plan covers 1,000 DMs a month — enough to start. Setup in minutes, no card, Meta-approved.";
const PAGE_PATH = "/how-to-automate-instagram-dms-free";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
    url: PAGE_PATH,
  },
  twitter: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
  },
};

const FAQS: readonly { q: string; a: string }[] = [
  {
    q: "Can I automate Instagram DMs for free?",
    a: "Yes. open-autoDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. That is enough to run a real first campaign — a Reel a week, a few dozen comments each, the link delivered to every one of them.",
  },
  {
    q: "Is the free plan really unlimited?",
    a: "No, and it is worth saying plainly: DMs on Free are capped at 1,000 a month. Automations are unlimited on Free, and DMs are unlimited on paid plans. What “free unlimited” usually means on other tools is a cap hidden somewhere else — here the cap is stated upfront.",
  },
  {
    q: "What happens when I use all 1,000 free DMs?",
    a: "Sending pauses when the 1,000-DM monthly allowance is used, and resumes the next month — or immediately if you upgrade to a paid plan, where DMs are unlimited. Automations are never paused by the cap, and your settings are kept.",
  },
  {
    q: "Do I need a card for the free plan or the trial?",
    a: "No. The Free plan needs no card, and the Starter plan's 15-day free trial asks for no card upfront either. When the trial ends, the account auto-downgrades to Free instead of charging you.",
  },
  {
    q: "Do I need a Business or Creator account?",
    a: "Yes. Instagram's messaging API is only available to Business and Creator accounts. Switching from a personal account in the Instagram app takes about a minute and is free.",
  },
  {
    q: "When should I upgrade from Free?",
    a: "When one of three things changes: you pass 1,000 DMs a month, you add a second Instagram account, or you want more of the metered extras — AI drafting, Script Writer, follow-ups — or longer than 30 days of data retention. Starter at ₹299 a month is the first step up.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Free plan", "₹0, no card needed"],
  ["DMs on Free", "1,000/month — stated upfront"],
  ["Automations", "Unlimited on every plan"],
  ["Instagram accounts", "1 on Free"],
  ["Setup time", "About 10 minutes"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Create the free account",
    text: "Create a free open-autoDM account. No card is asked. Connect your Instagram Business or Creator account through open-autoDM's own Meta app, approved by Meta for Instagram, granting three permissions: basic profile access, managing messages and managing comments.",
  },
  {
    name: "Pick a post and a keyword",
    text: "Choose a Reel or a regular post with a clear offer and one short keyword, for example GUIDE for a guide or LINK for a link. Say the word out loud in the video and pin it in the caption.",
  },
  {
    name: "Write the public reply and the DM",
    text: "Write the short public reply everyone sees and the DM itself, which confirms what the commenter asked for and delivers the link. Two or three lines is enough.",
  },
  {
    name: "Test it from a second account",
    text: "Comment the keyword from a second Instagram account and watch the public reply and the DM arrive. When both land, turn the automation on. Every DM it sends draws on the 1,000-a-month free allowance.",
  },
];

export default function HowToAutomateInstagramDmsFreePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Automate Instagram DMs Free", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
      />
      <HowToJsonLd
        scriptId="howto-jsonld"
        name={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        totalTime="PT10M"
        step={HOW_TO_STEPS}
      />

      {/* Header — mirrors the landing chrome. */}
      <header className="relative z-10 border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
          <a href="/" className="flex items-center gap-3" aria-label="open-autoDM home">
            <LogoMark className="h-8 w-8" />
            <LogoWordmark className="text-[15px]" />
          </a>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
            <a href="/auto-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              Auto DM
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
            <span className="text-foreground">How to Automate Instagram DMs Free</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Automate Instagram DMs Free
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Yes, you can automate Instagram DMs free — and this page says
              exactly what &ldquo;free&rdquo; covers before anything else:
              the Free plan is 1,000 DMs a month, one Instagram account,
              unlimited automations, no card. No &ldquo;free unlimited&rdquo;,
              no cap hidden in the fine print. What follows is the setup,
              what happens at the limit, and when paying ₹299 a month
              actually makes sense.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="conic-glow-pill">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-obsidian/30 bg-side px-5 text-sm font-bold text-obsidian"
                >
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </a>
              </span>
              <a
                href="/free-instagram-dm-automation"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                What free actually covers
              </a>
            </div>
          </Reveal>

          {/* Key facts */}
          <Reveal className="mt-14">
            <h2 className="micro-label">Key facts</h2>
            <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {KEY_FACTS.map(([term, value]) => (
                <div key={term} className="bg-card p-5">
                  <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    {term}
                  </dt>
                  <dd className="mt-2 text-sm font-medium leading-relaxed">{value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>

        {/* ── What free covers ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The honest number</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What &ldquo;free&rdquo; actually covers: <em>1,000 DMs a month</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month. Automations
                  are unlimited — one per post, per keyword, per campaign, as
                  many as your content needs. The metered allowances on Free
                  are 1,000 DMs, 20 AI drafts, 10 Script Writer credits and
                  100 follow-ups per month, with 30-day data retention.
                </p>
                <p>
                  What does 1,000 DMs a month look like in practice? A Reel a
                  week, a few dozen keyword comments each, the link delivered
                  to every one of them — that is a normal first campaign, and
                  it fits comfortably. A Reel that goes viral is a good day,
                  not a bigger bill, until the allowance is used. The cap is
                  the only billing limit on the Free plan, and it is stated
                  here instead of discovered later.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Setup ────────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting up your first <em>free automation</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  n: "01",
                  title: "Create the free account",
                  body: "No card is asked. Connect your Instagram Business or Creator account through open-autoDM's own Meta app, approved by Meta for Instagram — three permissions, no password typed into open-autoDM.",
                },
                {
                  n: "02",
                  title: "Pick a post and a keyword",
                  body: "Choose a Reel or a regular post with a clear offer and one short keyword — GUIDE for a guide, LINK for a link. Say it out loud in the video and pin it in the caption.",
                },
                {
                  n: "03",
                  title: "Write the DM",
                  body: "Two messages: the public reply everyone sees, and the DM itself. Confirm what they asked for, deliver the link, and ask one follow-up question.",
                },
                {
                  n: "04",
                  title: "Test it from a second account",
                  body: "Comment the keyword from a second Instagram account and watch the public reply and the DM arrive. When both land, turn the automation on.",
                },
              ].map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                The full walkthrough, step by step, is on{" "}
                <a href="/how-to-set-up-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                  how to set up Instagram DM automation
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── At the limit ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The limit</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What happens at the <em>1,000 limit</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Sending pauses when the 1,000-DM monthly allowance is used,
                  and resumes the next month. Your automations keep running
                  in the sense that matters — they are never deleted, never
                  paused by the cap, and your settings are kept. The comments
                  that arrive while sending is paused simply wait: no DM goes
                  out until the allowance resets or you upgrade. On a paid
                  plan, DMs are unlimited, so the same flood keeps sending
                  and the bill does not move.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The safety caps are separate from the billing cap and run
                    on every plan: at most 180 DMs per hour, the 24-hour
                    messaging window checked before every send, and one DM
                    per person per automation per day. They protect the
                    account, and no upgrade unlocks a faster blast.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── When to upgrade ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Upgrade</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                When to upgrade: <em>Starter ₹299</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Upgrade when one of three things changes: you pass 1,000
                  DMs a month, you add a second Instagram account, or you
                  want more of the metered extras. Starter at ₹299 a month
                  removes the DM cap entirely and raises the extras — 100 AI
                  drafts, 50 Script Writer generations and 500 follow-ups a
                  month, with 90-day retention. It starts with a 15-day free
                  trial, no card asked upfront, and drops back to Free at
                  expiry without ever charging silently.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-hidden rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs / month</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Automations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {[
                    ["Free", "₹0", "1,000", "1", "Unlimited"],
                    ["Starter", "₹299", "Unlimited", "1", "Unlimited"],
                    ["Growth", "₹499", "Unlimited", "3", "Unlimited"],
                    ["Pro", "₹799", "Unlimited", "5", "Unlimited"],
                  ].map(([plan, price, dms, accounts, autos]) => (
                    <tr key={plan}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">{plan}</th>
                      <td className="px-5 py-4">{price}</td>
                      <td className="px-5 py-4">{dms}</td>
                      <td className="px-5 py-4">{accounts}</td>
                      <td className="px-5 py-4">{autos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <p className="mt-5 text-sm text-muted-foreground">
              Full comparison on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              .
            </p>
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
                Free means 1,000 DMs a month. <em>Start there.</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your first keyword live in minutes. No card — the loop is free.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Start free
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
            <a href="/auto-dm" className="transition-colors hover:text-foreground">
              Auto DM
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
