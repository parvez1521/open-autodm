import type { Metadata } from "next";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  softwareApplicationJsonLd,
  type FaqEntry,
} from "@/lib/seo/schema";
import { PLANS } from "@/lib/billing/catalogue";

/**
 * /for-agencies — landing page for agencies (SEO pass, 2026-12-01).
 * Only shipped product facts: Free ₹0 / Starter ₹299 / Growth ₹499 /
 * Pro ₹799, Enterprise custom; accounts 1/1/3/5, Enterprise custom
 * (25 in the catalogue); DMs unlimited on paid plans (1,000 a month
 * on Free) and unlimited automations on every plan; 15-day no-card trial on the Starter plan; official Meta API,
 * exactly three permissions, approved
 * by Meta for Instagram. Workspace isolation is verified in
 * src/lib/tenancy (reads filtered by workspace_id, cross-workspace
 * access rejected). No testimonials, no ratings, no invented numbers,
 * no commissions or white-label: none is offered.
 */
const TITLE = "Instagram Automation for Agencies: One Dashboard";
const DESCRIPTION =
  "One console for every client account: per-client automations and keywords, no per-seat pricing, and a Free plan to test the flow on one account first.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for-agencies" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/for-agencies",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "How many client accounts can I manage?",
    a: "Free and Starter connect 1 Instagram account, Growth connects 3, and Pro connects 5. Enterprise is custom, set by conversation, with 25 accounts in the catalogue as the starting point for larger teams and agencies.",
  },
  {
    q: "Do I pay per contact or per account?",
    a: "Per account, not per contact. Every plan includes unlimited automations; DMs are unlimited on paid plans and 1,000 a month on Free, so a client whose Reel goes viral does not raise your bill. There is no per-seat pricing either: the plan price is set by how many Instagram accounts you connect.",
  },
  {
    q: "Can I test OpenDM on one client before paying?",
    a: "Yes. The Free plan costs ₹0 and needs no card: one Instagram account, 1,000 DMs a month and unlimited automations, with the same safety caps as the paid plans. Set the client's keyword up, test it from a second account, and move to Growth or Pro only when the second client is added.",
  },
  {
    q: "Is there an agency discount or commission?",
    a: "No. There is no agency discount programme and no commission or revenue-share programme: none is offered. Agencies pay the same published plan prices as everyone else, and Enterprise pricing is set by conversation for larger volumes.",
  },
  {
    q: "Can clients see each other's data?",
    a: "No, when each client is kept in their own workspace. Client data is scoped to a workspace: every read is filtered to the active workspace, and access to another workspace's row is rejected before any data is returned. A client who is a member of only their own workspace cannot see another client's automations, keywords or DMs.",
  },
];

const ONBOARDING_STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Test it on Free",
    body: "Start with one account on the Free plan. Connect it with the official Meta login, build one automation, and watch the full loop run end to end before any client is involved.",
  },
  {
    n: "02",
    title: "Set the client's keyword",
    body: "Agree the keyword with the client and write the two messages: the public reply everyone sees, and the DM carrying the client's link or button. Each client gets their own automations and their own keywords.",
  },
  {
    n: "03",
    title: "Test from a second account",
    body: "Comment the keyword from a second account and check that the public reply and the DM both arrive as written. Fix the copy now, while the audience is one test commenter.",
  },
  {
    n: "04",
    title: "Move up when the second client arrives",
    body: "Growth connects 3 accounts at ₹499 a month and Pro connects 5 at ₹799 a month. Move up when the account count demands it, not before. The Starter plan starts with a 15-day free trial, no card upfront.",
  },
];

const DASHBOARD_POINTS: { title: string; body: string }[] = [
  {
    title: "Switch accounts without logging out",
    body: "Every connected Instagram account lives in the same console. Move between clients in a couple of clicks instead of juggling logins, saved passwords and separate browser profiles.",
  },
  {
    title: "Per-client automations and keywords",
    body: "Each automation pairs one post with its own keyword, its own public reply and its own DM. One client's GIVEAWAY never fires another client's WAITLIST, and changing one client's copy touches nothing else.",
  },
  {
    title: "Funnel analytics per client",
    body: "See which posts and keywords produced comments and DMs for each client, so the monthly report shows what actually worked instead of a screenshot of a comment count.",
  },
  {
    title: "Live debug stream",
    body: "When a client asks why a DM did not arrive, you do not have to guess. The live debug stream shows what the console saw and sent, so the answer is evidence, not a shrug.",
  },
  {
    title: "Creator Studio in the same console",
    body: "Script Writer drafts hooks and timestamped scripts for the client's next Reel, ending on the keyword the automation is listening for. The content plan and the DM loop sit in one place.",
  },
  {
    title: "Safety caps on every client, every plan",
    body: "At most 180 DMs per hour, the 24-hour messaging window checked before every send, one DM per person per automation per day, and a traffic guard that pauses sending on spikes. Free clients get the same protection as paid ones.",
  },
];

const NOT_OFFERED: { title: string; body: string }[] = [
  {
    title: "No commissions",
    body: "There is no commission paid on clients you bring in, and no referral payout to track or reconcile.",
  },
  {
    title: "No revenue-share",
    body: "There is no revenue-share arrangement on client spend. The agency pays the published plan price, and that is the whole commercial picture.",
  },
  {
    title: "No white-label",
    body: "There is no white-label version of the console. Clients you invite see open-autoDM, not your agency's brand on the product.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function ForAgenciesPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "For Agencies", path: "/for-agencies" },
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
            <a href="/for-agencies" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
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
            <span className="text-foreground">For Agencies</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Manage multiple Instagram automations from one place.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              One console for every client account. Per-client automations,
              per-client keywords, no per-seat pricing, and a Free plan to
              test the flow on one account before you bring clients in.
            </p>
            <p className="mt-4 text-sm font-medium leading-relaxed">
              Free plan: 1 Instagram account, 1,000 DMs a month and unlimited automations. No card needed.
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
                href="/pricing"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                See pricing
              </a>
            </div>
          </Reveal>
        </section>

        {/* ── Multi-account pricing ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Priced per account, not per <em>contact</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                The cost question for an agency is simple: how many client
                accounts are live? The plan price follows that number, and
                nothing else. DMs are unlimited on paid plans (1,000 a month on Free) and automations are unlimited on every plan, so a client whose Reel goes viral does not raise the
                bill, and there is no per-seat pricing to negotiate as the
                team grows. The Starter plan starts with a 15-day free trial,
                no card upfront.
              </p>
            </Reveal>
            <Reveal className="mt-10 overflow-hidden rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Instagram accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs &amp; automations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {selfServe.map((plan) => (
                    <tr key={plan.id}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {plan.name}
                      </th>
                      <td className="px-5 py-4">
                        {plan.prices.INR.monthlyMinor === 0
                          ? "₹0"
                          : `${inr(plan.prices.INR.monthlyMinor)} / month`}
                      </td>
                      <td className="px-5 py-4">{plan.limits.instagramAccounts}</td>
                      <td className="px-5 py-4">
                        {plan.limits.dmsPerMonth === null
                          ? "Unlimited DMs/month, unlimited automations"
                          : `${plan.limits.dmsPerMonth.toLocaleString("en-IN")} DMs/month, unlimited automations`}
                      </td>
                    </tr>
                  ))}
                  {enterprise && (
                    <tr>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {enterprise.name}
                      </th>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Unlimited</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Reveal>
            <p className="mt-5 text-sm text-muted-foreground">
              The practical shape: one client fits on Free, three clients fit
              on Growth at ₹499 a month, five on Pro at ₹799 a month. The
              full comparison, including AI drafting limits and retention, is
              on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── One dashboard ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">One dashboard</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Every client in one console, <em>kept separate</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                The daily agency problem is not building one automation; it
                is running ten of them without mixing them up. One dashboard
                means the accounts, the keywords and the results live in a
                single place, while each client&apos;s setup stays its own.
              </p>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {DASHBOARD_POINTS.map((d) => (
                <li key={d.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{d.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{d.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Safety per client ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Safety applies per client, on <em>every plan</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A client&apos;s Instagram account is their business, and an
                  agency is trusted with it. OpenDM connects each account
                  through the official Meta API, using the account
                  owner&apos;s own Meta login and exactly three permissions:
                  basic profile access, managing messages and managing
                  comments. OpenDM never sees or stores any Instagram
                  password, and it never runs a browser bot. The connection
                  is approved by Meta for Instagram.
                </p>
                <p>
                  The sending caps protect each client separately: at most
                  180 DMs per hour, the 24-hour messaging window checked
                  before every send, private replies within 7 days of the
                  comment, and at most one DM per person per automation per
                  day. A traffic guard pauses sending automatically when
                  volume spikes, so one client&apos;s viral Reel does not
                  put another client&apos;s account at risk. These caps
                  apply on every plan, including Free, and opt-outs are
                  respected on every plan too: a follower who opts out
                  stops receiving automated DMs.
                </p>
              </div>
              <ul className="mt-8 space-y-3">
                {[
                  "At most 180 DMs per hour, per client account",
                  "24-hour messaging window checked before every send",
                  "One DM per person per automation per day",
                  "Opt-outs respected on every plan, including Free",
                  "Traffic guard pauses sending on sudden spikes",
                ].map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ── Client onboarding ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Onboarding</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Bringing a client on takes <em>four steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 space-y-10">
              {ONBOARDING_STEPS.map((step) => (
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
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              A trial that ends simply moves the account back to Free:
              settings are kept, paid-only features pause, and nobody is
              silently charged. That makes the Free test honest: if the flow
              does not work for a client, you find out before spending
              anything.
            </p>
          </div>
        </section>

        {/* ── What is NOT offered ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Plainly stated</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What is <em>not</em> offered
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                Agencies ask about commercial arrangements before they commit,
                so here is the answer in plain terms. None of the three below
                exists today, and this page will not imply otherwise.
              </p>
              <div className="mt-8 space-y-8">
                {NOT_OFFERED.map((n) => (
                  <div key={n.title}>
                    <h3 className="font-heading text-lg font-semibold">{n.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{n.body}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Enterprise ───────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Enterprise</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                More than five accounts? <em>Talk to us</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Enterprise is custom pricing, set by conversation, for
                  agencies and teams running more client accounts than Pro
                  covers. Custom account counts, seats and volumes are
                  agreed with you directly, with priority support included.
                  The catalogue lists 25 accounts as the starting point for
                  Enterprise, and larger counts are part of the conversation.
                </p>
                <p>
                  To start that conversation, reach out through the{" "}
                  <a href="/support" className="font-medium text-foreground underline underline-offset-4">
                    support page
                  </a>
                  . Describe how many accounts you run, roughly how many
                  DMs your clients generate, and what your team looks like,
                  and the Enterprise terms are worked out from there.
                </p>
              </div>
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
                Test it on one client <em>first</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect one client Instagram account,
                and put a keyword live. One account, 1,000 DMs a month, no card,
                and the same safety caps as every paid plan.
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
                  href="/features/comment-to-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  How comment-to-DM works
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
