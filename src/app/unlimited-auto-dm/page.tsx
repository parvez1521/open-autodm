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
 * /unlimited-auto-dm — SEO page (2026-12-01, addendum page 3).
 * Owns the "unlimited" positioning. Core fact verified in
 * src/lib/billing/catalogue.ts: paid plans carry `dmsPerMonth: null`
 * (unlimited DMs) and every plan carries `activeAutomations: null`
 * (unlimited automations). The Free plan carries `dmsPerMonth: 1000`
 * (owner decision, 2026-12-02 — reversing the 2026-11-09 removal
 * of all DM caps for the Free plan only). The metered table below
 * renders from PLANS (DMs, AI drafting, Script Writer, follow-ups,
 * retention, accounts). The contacts feature was removed
 * 2026-12-01 and the catalogue carries no contacts field, so no
 * contacts claim of any kind appears anywhere on this page.
 * Rival figures are the verified 1 Dec 2026 list from the brief,
 * dated on the page with links to each pricing page. ManyChat's
 * figures were re-checked 5 Dec 2026 and are unchanged. No
 * testimonials, no ratings, no invented numbers. Checkout is live,
 * so trial mentions state the live 15-day trial (Starter only), no card needed.
 * 2026-12-05 fix: the "DMs, unlimited on paid plans" card listed
 * "story replies" as a trigger — Story auto-reply is NOT a feature
 * (removed; the card now lists comment replies, DM-share answers
 * and DM keywords only). The page otherwise already states the
 * honest limits (Free 1,000 DMs/month, paid unlimited DMs,
 * automations unlimited everywhere) in its title, H1 and FAQ.
 */
const TITLE = "Unlimited Auto DM: No DM Caps on Paid Plans, 1,000 DMs a Month Free";
const DESCRIPTION =
  "Unlimited auto DM means no per-message billing: DMs are unlimited on paid plans and 1,000 a month on Free, automations are unlimited on every plan. AI drafting, follow-ups and retention are metered instead — see the exact numbers.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/unlimited-auto-dm" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/unlimited-auto-dm",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Are DMs really unlimited on Free?",
    a: "No — the Free plan includes 1,000 DMs a month, and automations are unlimited. DMs are unlimited on paid plans (Starter ₹299, Growth ₹499, Pro ₹799 a month). The catalogue carries a per-month DM limit of 1,000 on Free only; paid plans carry no DM limit, and no plan carries an active-automation limit.",
  },
  {
    q: "Is there a catch?",
    a: "Yes, an honest one: the Free plan's allowances are metered. Free gives 1,000 DMs, AI drafting 20 times a month, Script Writer 10 times a month, 100 follow-ups a month and 30 days of data retention. Automations are never metered; DMs are metered only on Free.",
  },
  {
    q: "What happens if my Reel goes viral?",
    a: "On paid plans the DMs keep sending and the bill does not move, because there is no per-message billing and no DM cap. On Free, sending pauses when the 1,000-DM monthly allowance is used, and resumes the next month. The safety caps that can slow sending are the same on every plan: at most 180 DMs per hour, the 24-hour messaging window, and 1 DM per person per automation per day.",
  },
  {
    q: "What is metered?",
    a: "DMs on the Free plan (1,000 a month), AI drafting generations per month (20 on Free, up to 5,000 on Enterprise), Script Writer generations (10 to 2,500), follow-up messages (100 to 25,000), data retention (30 to 730 days) and the number of Instagram accounts (1 to 25). Paid plans raise each of these, and remove the DM cap entirely.",
  },
  {
    q: "Do I need a paid plan for unlimited DMs?",
    a: "Yes, for unlimited DMs: the Free plan includes 1,000 DMs a month. Automations are unlimited on Free already. Paid plans add unlimited DMs, more Instagram accounts, higher AI and follow-up allowances, longer retention and priority support.",
  },
];

const RIVALS: {
  name: string;
  freeCap: string;
  source: string;
  sourceLabel: string;
}[] = [
  {
    name: "open-autoDM",
    freeCap: "1,000 DMs/month, unlimited automations, 1 account",
    source: "/pricing",
    sourceLabel: "Pricing",
  },
  {
    name: "ManyChat",
    freeCap: "25 Active Contacts a month, max 4 live automations; comment-to-DM triggers are Pro-only",
    source: "https://manychat.com/pricing",
    sourceLabel: "manychat.com/pricing",
  },
  {
    name: "LinktoDM",
    freeCap: "2,000 DMs a month, unlimited automations, LinktoDM branding on DMs",
    source: "https://linktodm.com/pricing",
    sourceLabel: "linktodm.com/pricing",
  },
  {
    name: "LinkDM",
    freeCap: "1,000 DMs a month, 1 account, LinkDM branding on DMs",
    source: "https://linkdm.com/pricing",
    sourceLabel: "linkdm.com/pricing",
  },
  {
    name: "ReplyKaro",
    freeCap: "1,000 DMs a month, 3 active automations, 1 account",
    source: "https://replykaro.com/pricing",
    sourceLabel: "replykaro.com/pricing",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function UnlimitedAutoDmPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Unlimited Auto DM", path: "/unlimited-auto-dm" },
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
            <a href="/unlimited-auto-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Unlimited Auto DM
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
            <span className="text-foreground">Unlimited Auto DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Unlimited Auto DM: unlimited DMs on paid plans, 1,000 a month
              on <em>Free</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Unlimited auto DM means no per-message billing. On open-autoDM,
              DMs are unlimited on paid plans and 1,000 a month on Free, and
              automations are unlimited on every plan. There is no DM
              allowance to run out of on paid plans, and no automation count
              to hit anywhere. A Reel that goes viral is a good day, not a
              bigger bill.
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

        {/* ── What unlimited means ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The promise</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What unlimited <em>means</em> here
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Most automation tools sell you a bucket: a number of DMs
                  per month, and a price that climbs as the bucket grows.
                  The bucket is the business model, and a viral post is the
                  moment it bites. open-autoDM does not work that way on
                  paid plans: the catalogue carries no per-month DM limit
                  and no active-automation limit on Starter, Growth, Pro or
                  Enterprise. The Free plan is the one exception — 1,000 DMs
                  a month, so the free tier stays free — and automations are
                  unlimited even there.
                </p>
                <p>
                  That is a deliberate choice, not a missing feature. The
                  cost of a DM to the platform is small; the cost of a
                  missed DM to a creator is a lost lead. Charging per DM
                  taxes exactly the moment a creator succeeds, so the DM
                  itself is free of metering on paid plans and the plans
                  charge for the things around it: more accounts, more AI
                  help, more follow-ups, longer retention. The rest of this
                  page says exactly what those metered things are, because
                  &ldquo;unlimited&rdquo; should come with its limits stated
                  in the open.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The two unlimited things ─────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The two things</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The two things that are <em>unlimited</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              <Reveal>
                <h3 className="font-heading text-lg font-semibold">DMs, unlimited on paid plans</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Every DM an automation sends, on every paid plan. Comment
                  replies, DM-share answers and DM keywords
                  all draw from the same unlimited pool. There is no monthly
                  count to watch and no paid tier where the DMs stop. The
                  Free plan draws from a 1,000-DM monthly allowance instead.
                </p>
              </Reveal>
              <Reveal>
                <h3 className="font-heading text-lg font-semibold">Automations, unlimited</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  One automation per post, per keyword, per campaign, as many
                  as your content needs, on every plan. A giveaway, a lead
                  magnet, a waitlist and a product launch can each have
                  their own automation, even on the Free plan.
                </p>
              </Reveal>
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Automations apply from the Free plan, which costs ₹0,
                  connects one Instagram account and needs no card;
                  unlimited DMs start with Starter at ₹299 a month. The
                  Instagram triggers behind them are on the{" "}
                  <a href="/auto-instagram-dm" className="font-medium text-foreground underline underline-offset-4">
                    auto Instagram DM page
                  </a>
                  , and the free plan in detail is on{" "}
                  <a href="/free-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                    free Instagram DM automation
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What is metered ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The honest limits</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What is metered <em>instead</em>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Unlimited automations does not mean unlimited everything.
                DMs are metered on Free (1,000 a month) and four more things
                are metered per month, plus the account count and data
                retention. The numbers below come straight from the pricing
                catalogue, so they match the{" "}
                <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                  pricing page
                </a>
                .
              </p>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs / mo</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">AI drafting / mo</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Script Writer / mo</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Follow-ups / mo</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Retention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {PLANS.map((plan) => (
                    <tr key={plan.id}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {plan.name}
                      </th>
                      <td className="px-5 py-4">
                        {plan.customPricing
                          ? "Custom"
                          : plan.prices.INR.monthlyMinor === 0
                            ? "₹0"
                            : `${inr(plan.prices.INR.monthlyMinor)} / month`}
                      </td>
                      <td className="px-5 py-4">{plan.limits.instagramAccounts}</td>
                      <td className="px-5 py-4">
                        {plan.limits.dmsPerMonth === null
                          ? "Unlimited"
                          : plan.limits.dmsPerMonth.toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-4">{plan.limits.aiDraftingGenerationsPerMonth.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4">{plan.limits.scriptWriterGenerationsPerMonth.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4">{plan.limits.followUpsPerMonth.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4">{plan.dataRetentionDays} days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <Reveal className="mt-8 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Read the table this way: the DMs column shows the one
                  number that differs — 1,000 a month on Free, unlimited on
                  every paid plan. What grows with the plan is the help
                  around the DMs. Free gives AI drafting 20 times a month
                  and Script Writer 10 times; Pro gives 2,000 and 1,000.
                  Follow-ups, the extra messages after a reveal-button tap,
                  run 100 a month on Free and 10,000 on Pro. Retention runs
                  30 days on Free and 730 days on Pro. Accounts run 1 on
                  Free and Starter, 3 on Growth, 5 on Pro, and 25 on
                  Enterprise.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Viral Reel ───────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The viral test</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What a viral Reel costs <em>you</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Nothing extra — on a paid plan. A Reel that jumps from a
                  few hundred views to a few hundred thousand brings a flood
                  of keyword comments, and every one of them gets its DM,
                  because there is no cap to hit and no per-message charge
                  to trigger. The bill does not move. The plan you were
                  already on is the plan you stay on. On Free, the same
                  flood draws on the 1,000-DM monthly allowance: sending
                  pauses when it is used, and resumes the next month.
                </p>
                <p>
                  The only thing a viral Reel changes is the pace of
                  sending. The safety caps still apply: at most 180 DMs per
                  hour, so a sudden flood is spread out rather than blasted
                  at once, and 1 DM per person per automation per day, so a
                  repeat commenter does not get messaged twice. That is
                  account protection, not billing, and it is the subject of
                  the section after next.
                </p>
                <p>
                  What a viral Reel can use up is the metered allowances. On
                  Free, the 1,000 DMs go first; then a flood of replies to
                  your follow-up question draws on the follow-up allowance,
                  and a flood of new script ideas draws on Script Writer.
                  Those are the numbers in the table above, and they are the
                  honest reason a growing creator moves to a paid plan: for
                  unlimited DMs, and for more of everything else.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Rivals ───────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Compared</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How rivals <em>cap you</em>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                The free plans of the best-known DM tools all cap the thing
                that matters most. Prices checked 1 Dec 2026; ManyChat
                re-checked 5 Dec 2026 and unchanged. Verify each
                figure on the linked pricing page before you decide.
              </p>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Tool</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Free plan cap</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {RIVALS.map((r) => (
                    <tr key={r.name}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {r.name}
                      </th>
                      <td className="px-5 py-4">{r.freeCap}</td>
                      <td className="px-5 py-4">
                        <a href={r.source} className="font-medium text-foreground underline underline-offset-4">
                          {r.sourceLabel}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <Reveal className="mt-8 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The pattern is the same everywhere else: the free plan is
                  a sample, and the DM cap is the wall. ManyChat&apos;s free
                  plan allows 25 Active Contacts a month and at most 4 live
                  automations, and comment-to-DM triggers are Pro-only, so
                  the free plan cannot fire a DM from a comment at all.
                  LinkDM caps free DMs at 1,000 a month, LinktoDM at 2,000,
                  and ReplyKaro at 1,000 a month with 3 active automations.
                  On each of them, the month a post takes off is the month
                  the cap arrives. On open-autoDM, the Free plan matches
                  LinkDM and ReplyKaro at 1,000 DMs a month — but with
                  unlimited automations — and paid plans remove the DM cap
                  entirely.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Safety vs billing ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety vs billing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Safety caps vs billing caps: why the caps that exist protect
                your <em>account</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Unlimited does not mean unguarded. Three safety caps run
                  on every plan, Free included, and they exist to keep the
                  Instagram account healthy, not to sell a bigger tier. At
                  most 180 DMs go out per hour. The 24-hour messaging window
                  is checked before every send. One person gets at most 1 DM
                  per automation per day. A traffic guard pauses sending
                  automatically when volume spikes, then resumes when it
                  settles.
                </p>
                <p>
                  The difference between a safety cap and a billing cap is
                  what happens when you hit it. Hit the Free plan&apos;s
                  1,000-DM monthly allowance and sending pauses until the
                  next month, or until you upgrade to a paid plan — the only
                  billing cap on open-autoDM. Hit a safety cap and the tool
                  slows down, waits, and keeps going: the DMs are queued,
                  not cancelled, and no upgrade unlocks a faster blast,
                  because a faster blast is exactly what gets accounts
                  restricted. The caps protect the account from the tool,
                  and the tool from the account owner&apos;s best day.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The same rule applies to the connection itself. It runs
                    through the official Meta API on OpenDM&apos;s own Meta
                    app, approved by Meta for Instagram, with exactly three
                    permissions and no password ever typed into open-autoDM.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Plans ────────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Plans: Free to start, paid for <em>more</em>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Paid plans add unlimited DMs, accounts and higher allowances:
                Starter ₹299 a month for 1 account, Growth ₹499 for 3,
                Pro ₹799 for 5, Enterprise custom for 25. The Starter plan starts with a 15-day free trial, no card needed, and drops back to Free at expiry without
                ever charging silently. Full comparison on the{" "}
                <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                  pricing page
                </a>
                , and the comment-to-DM mechanics on{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  comment-to-DM
                </a>
                .
              </p>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Free is enough to prove it",
                  body: "One account, 1,000 DMs a month, unlimited automations, no card. Run a real campaign before spending anything.",
                },
                {
                  title: "Paid adds accounts",
                  body: "A second account is the most common reason to upgrade: Growth covers 3 accounts, Pro covers 5.",
                },
                {
                  title: "Paid adds allowances",
                  body: "More AI drafting, more Script Writer generations, more follow-ups and longer retention as the work grows.",
                },
              ].map((w) => (
                <li key={w.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{w.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{w.body}</p>
                  </div>
                </li>
              ))}
            </ul>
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
                Stop counting DMs and start counting <em>leads</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first unlimited automation live in minutes.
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
                  href="/free-instagram-dm-automation"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  What free actually covers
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
            <a href="/unlimited-auto-dm" className="transition-colors hover:text-foreground">
              Unlimited Auto DM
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
