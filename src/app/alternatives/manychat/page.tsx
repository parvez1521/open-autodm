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
 * /alternatives/manychat — SEO article (2026-12-01).
 * open-autoDM vs ManyChat: per-contact billing against
 * per-account billing, free plan compared, paid plans
 * compared, and an honest section on what ManyChat does
 * that open-autoDM does not. Rival figures are the verified
 * ones from the build brief (checked 1 Dec 2026); the new
 * ManyChat model is primary, legacy terms are a footnote.
 * No ratings, no testimonials, no invented numbers, and no
 * "cheapest" claim. Checkout is live, so trial mentions state
 * the live 15-day trial (Starter only), no card needed.
 */

const PAGE_TITLE = "Manychat Alternative: OpenDM vs Manychat (2026)";
const PAGE_DESCRIPTION =
  "OpenDM vs ManyChat in 2026: ManyChat bills per Active Contact, open-autoDM bills per Instagram account — with 1,000 DMs a month on the Free plan, unlimited on paid plans. Free and paid plans compared, prices checked 1 Dec 2026.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/alternatives/manychat" },
  openGraph: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
    url: "/alternatives/manychat",
  },
  twitter: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Is OpenDM cheaper than ManyChat?",
    a: "It depends on how you count. ManyChat bills per Active Contact — Free covers 25 contacts a month, Essential $17 a month covers 250, and Pro $39 a month covers 2,500. OpenDM bills per Instagram account — Free covers 1 account with 1,000 DMs a month (unlimited on paid plans), Starter ₹299 a month covers 1 account, Growth ₹499 a month covers 3, and Pro ₹799 a month covers 5. If your cost is the number of people you message, compare your own monthly contact count against both price lists before you decide.",
  },
  {
    q: "Does OpenDM have a free plan?",
    a: "Yes. The Free plan costs ₹0 and needs no card: comment-to-DM automations for one Instagram account, 1,000 DMs a month and unlimited automations, with AI drafting 20 per month, Script Writer 10 per month and follow-ups 100 per month. The Starter plan also starts with a 15-day free trial, no card upfront.",
  },
  {
    q: "Can I migrate my ManyChat flows?",
    a: "There is no one-click migration. Moving means setting up your automations again on OpenDM: create the free account, connect Instagram, build one automation with your keyword and DM, test it from a second account, and then move the keyword over from ManyChat. Start with your highest-volume post and move the rest one at a time.",
  },
  {
    q: "Does OpenDM work on WhatsApp?",
    a: "No. OpenDM is Instagram only. It sends comment-to-DM automations on Instagram Reels and posts through the official Meta API, approved by Meta for Instagram. If you need WhatsApp automation alongside Instagram, ManyChat covers both.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["ManyChat Free", "$0 — 25 Active Contacts / month"],
  ["OpenDM Free", "₹0 — 1,000 DMs/month, 1 account"],
  ["ManyChat Pro", "$39 / month — 2,500 contacts"],
  ["OpenDM Pro", "₹799 / month — 5 accounts"],
  ["Billing", "Per contact (ManyChat) vs per account (OpenDM)"],
  ["Comment trigger", "Pro-only on ManyChat Free; included on OpenDM Free"],
  ["WhatsApp", "ManyChat yes; OpenDM Instagram only"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const MANYCHAT_ONLY: { title: string; body: string }[] = [
  {
    title: "AI replies",
    body: "ManyChat can answer commenters with AI-generated replies. OpenDM does not send AI replies on its own: its AI drafting helps you write the reply and the DM, with 20 drafts a month on Free, but the message that goes out is the one you wrote and approved.",
  },
  {
    title: "WhatsApp",
    body: "ManyChat automates WhatsApp as well as Instagram, Messenger and more. OpenDM is Instagram only — comment-to-DM on Reels and posts, through the official Meta API. If WhatsApp is part of your funnel, that alone settles the choice.",
  },
  {
    title: "A large template library",
    body: "ManyChat ships a wide library of ready-made flow templates. OpenDM ships three templates — Giveaway, Free guide and Waitlist — each with its real keyword and DM text, which you edit to your own link before saving.",
  },
];

const OPENDM_DIFFERS: { title: string; body: string }[] = [
  {
    title: "1,000 DMs a Month on Free",
    body: "ManyChat Free stops at 25 Active Contacts a month and cannot fire a DM from a comment at all — that trigger is Pro-only. OpenDM Free sends 1,000 DMs a month and unlimited automations, and the comment trigger is included from the start.",
  },
  {
    title: "Rupee pricing for India",
    body: "OpenDM plans are priced in rupees — ₹299, ₹499 and ₹799 a month — with a 15-day free trial on Starter and no card asked upfront. ManyChat prices in dollars, which is a real difference on an Indian creator's card statement.",
  },
  {
    title: "Creator Studio in the same console",
    body: "The same console that sends the DMs also helps make the next video: Script Writer drafts hooks and a timestamped script, and AI drafting helps write replies. Limited on Free, fuller on paid plans.",
  },
  {
    title: "Safety caps on every plan, including Free",
    body: "At most 180 DMs per hour, the 24-hour messaging window checked before every send, one DM per person per automation per day, and a traffic guard that pauses sending on spikes — on Free as on Pro. The caps protect the account, not the invoice.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function ManychatAlternativePage() {
  const openDm = PLANS.filter((p) => !p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Manychat alternative", path: "/alternatives/manychat" },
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
            <span className="text-foreground">Manychat alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Manychat Alternative: OpenDM vs Manychat (2026 Pricing Compared)
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              ManyChat is the best-known Instagram automation tool, and for
              good reason — it does a lot. But its pricing is built on a
              unit that quietly punishes success: the Active Contact. Every
              person your automations message counts against a monthly
              allowance, and the allowance is what you pay to raise.
              open-autoDM prices the other way round: per Instagram account,
              with automations unlimited on every plan and DMs unlimited on
              paid plans (1,000 a month on Free). This page compares the two
              honestly — including the
              things ManyChat does that open-autoDM does not — so you can
              decide on your own numbers.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="conic-glow-pill">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-obsidian/30 bg-side px-5 text-sm font-bold text-obsidian"
                >
                  Try OpenDM free
                  <ArrowRight className="h-4 w-4" />
                </a>
              </span>
              <a
                href="/pricing"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                See OpenDM pricing
              </a>
            </div>
          </Reveal>

          {/* Key facts */}
          <Reveal className="mt-14">
            <h2 className="micro-label">Key facts</h2>
            <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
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

        {/* ── The one difference ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The core difference</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The one difference that <em>matters</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  ManyChat charges per Active Contact: each person your
                  automations message in a month counts against your plan.
                  Free covers 25 Active Contacts a month. Essential at $17 a
                  month covers 250. Pro at $39 a month covers 2,500, and the
                  ladder keeps going — Business $99 for 7,500, Advanced $199
                  for 25,000. The unit is the person, so a Reel that goes
                  viral does not just bring you leads, it brings you a
                  bigger bill. The more your content works, the more you pay.
                </p>
                <p>
                  open-autoDM charges per Instagram account instead. Free
                  covers 1 account, Starter ₹299 a month covers 1, Growth
                  ₹499 a month covers 3, and Pro ₹799 a month covers 5.
                  Automations are unlimited on every plan and DMs are
                  unlimited on paid plans (1,000 a month on Free), so the
                  number of people you message is never the thing you pay
                  for. A viral Reel is a good day, not a pricing event. The two
                  models cross over at a simple question: is your cost the
                  people you message, or the accounts you run? If it is the
                  people, ManyChat&rsquo;s ladder is your bill. If it is
                  the accounts, open-autoDM&rsquo;s flat tiers are.
                </p>
                <p>
                  There is one more difference hiding inside the free tier,
                  and it decides whether the free plan is usable at all for
                  the job most people want: on ManyChat Free, comment-to-DM
                  triggers are Pro-only, so the free tier cannot fire a DM
                  from a comment. On open-autoDM Free, the comment trigger
                  is included, and the DMs it sends are 1,000 a month
                  (unlimited on paid plans).
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plan compared ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Free plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan <em>compared</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Both tools offer a free plan, and both cost $0 or ₹0 with
                  no card. What they let you do for free is very different.
                  ManyChat Free is a trial of the platform with the core
                  trigger removed; open-autoDM Free is the core loop itself,
                  with the extras metered.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Free plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs / automations cap</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Comment-to-DM on Free?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat Free — $0</th>
                    <td className="px-5 py-4">25 Active Contacts per month, max 4 live automations</td>
                    <td className="px-5 py-4">—</td>
                    <td className="px-5 py-4">No — comment triggers are Pro-only</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM Free — ₹0</th>
                    <td className="px-5 py-4">1,000 DMs/month, unlimited automations; AI drafting 20/mo, Script Writer 10/mo, follow-ups 100/mo, 30-day retention</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">Yes — included</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
            <div className="mt-5 max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                ManyChat figures are for accounts created on or after 2 March
                2026, under its new pricing model. Older legacy accounts
                keep different terms: Free with 1,000 contacts, and Pro from
                $15 per month for 500 contacts. Prices checked 1 Dec 2026 —
                verify on the pricing page. Source:{" "}
                <a href="https://manychat.com/pricing" className="font-medium text-foreground underline underline-offset-4">manychat.com/pricing</a>
                .
              </p>
              <p>
                The practical test is simple: post a Reel, ask viewers to
                comment a keyword, and see what happens. On open-autoDM Free,
                every commenter gets their DM. On ManyChat Free, the trigger
                that would send it is not available until Pro. That is the
                whole free-tier comparison in one sentence. For how the free
                tier stacks up against three more tools, see{" "}
                <a href="/free-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                  free Instagram DM automation
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* ── Paid plans compared ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Paid plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Paid plans <em>compared</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Paid plans are where the two billing models stop looking
                  alike. ManyChat sells you a bigger contact allowance;
                  open-autoDM sells you more accounts and more of the metered
                  extras. The table lists monthly billing; ManyChat also
                  offers annual billing at a lower monthly rate, shown in
                  brackets.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price (monthly billing)</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">What the price buys</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat Essential</th>
                    <td className="px-5 py-4">$17 / month ($14 annual)</td>
                    <td className="px-5 py-4">250 Active Contacts per month</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat Pro</th>
                    <td className="px-5 py-4">$39 / month ($29 annual)</td>
                    <td className="px-5 py-4">2,500 Active Contacts per month; comment-to-DM triggers included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat Business</th>
                    <td className="px-5 py-4">$99 / month ($69 annual)</td>
                    <td className="px-5 py-4">7,500 Active Contacts per month</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat Advanced</th>
                    <td className="px-5 py-4">$199 / month ($139 annual)</td>
                    <td className="px-5 py-4">25,000 Active Contacts per month</td>
                  </tr>
                  {openDm.map((plan) => (
                    <tr key={plan.id}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        open-autoDM {plan.name}
                      </th>
                      <td className="px-5 py-4">
                        {plan.prices.INR.monthlyMinor === 0
                          ? "₹0"
                          : `${inr(plan.prices.INR.monthlyMinor)} / month`}
                      </td>
                      <td className="px-5 py-4">
                        {plan.limits.instagramAccounts} Instagram account
                        {plan.limits.instagramAccounts > 1 ? "s" : ""};{" "}
                        {plan.limits.dmsPerMonth === null
                          ? "unlimited DMs"
                          : `${plan.limits.dmsPerMonth.toLocaleString("en-IN")} DMs/month`}{" "}
                        and automations
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <div className="mt-5 max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                ManyChat prices checked 1 Dec 2026 on{" "}
                <a href="https://manychat.com/pricing" className="font-medium text-foreground underline underline-offset-4">manychat.com/pricing</a>
                . Legacy accounts created before 2 March 2026 keep the old
                model: Pro from $15 per month for 500 contacts. OpenDM
                prices come from its own billing catalogue.
              </p>
              <p>
                The Starter plan starts with a 15-day free trial,
                no card asked upfront — and when
                the trial ends the account auto-downgrades to Free instead of
                charging you. OpenDM&rsquo;s paid tiers also raise the metered
                extras: Starter gives 100 AI drafts, 50 scripts and 500
                follow-ups a month with 90-day retention; Growth gives 500,
                300 and 2,500 with 365 days; Pro gives 2,000, 1,000 and
                10,000 with 730 days. Full comparison on the{" "}
                <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                  pricing page
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* ── What ManyChat does that OpenDM does not ──────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Honest limits</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What ManyChat does that <em>open-autoDM does not</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
                A fair comparison says what the other tool does better, so
                here it is. If any of these three is a requirement for you,
                ManyChat is the right choice and this page should not talk
                you out of it.
              </p>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {MANYCHAT_ONLY.map((m) => (
                <li key={m.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{m.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── What OpenDM does differently ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The other side</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What open-autoDM does <em>differently</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {OPENDM_DIFFERS.map((d) => (
                <li key={d.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{d.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{d.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Reveal className="mt-10 max-w-3xl">
              <p className="flex gap-3 text-[15px] leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                <span>
                  Both tools connect through the official Meta API. On
                  open-autoDM you sign in with your own Meta login and grant
                  exactly three permissions — basic profile access, managing
                  messages and managing comments — and the tool never sees or
                  stores your Instagram password. Private Replies go out
                  within 7 days of the comment, and the 24-hour messaging
                  window is checked before every send.
                </span>
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Who each suits ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Fit</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Who each one <em>suits</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              <Reveal>
                <h3 className="font-heading text-lg font-semibold">ManyChat suits large teams needing WhatsApp and AI replies</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  If your funnel runs across Instagram and WhatsApp, if a
                  team needs AI to answer commenters without a human in the
                  loop, and if your contact volume is predictable enough
                  that per-contact billing stays comfortable, ManyChat is
                  the established choice — it is the biggest tool in this
                  space for a reason, and its template library saves setup
                  time on complex flows.
                </p>
              </Reveal>
              <Reveal>
                <h3 className="font-heading text-lg font-semibold">OpenDM suits creators and agencies whose cost is the DM cap</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  If you run one to five Instagram accounts, your Reels are
                  the funnel, and your worry is a viral post blowing through
                  a monthly contact allowance, per-account billing fits
                  better. Creators and agencies who want the comment-to-DM
                  loop working on the free tier, rupee pricing, and the
                  Script Writer in the same console get all three here. See
                  the agency view on{" "}
                  <a href="/for-agencies" className="font-medium text-foreground underline underline-offset-4">
                    Instagram automation for agencies
                  </a>
                  .
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── How to switch ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Switching</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to <em>switch</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Set up one automation on Free",
                  body: "Create the free account, connect Instagram with the official Meta login, and build your highest-volume automation: pick the post, choose the keyword, write the public reply and the DM.",
                },
                {
                  n: "02",
                  title: "Test it from a second account",
                  body: "Comment the keyword from a second Instagram account and watch the reply and the DM arrive. Run it alongside ManyChat for a day so nothing goes unanswered while you compare.",
                },
                {
                  n: "03",
                  title: "Move the keyword, then the rest",
                  body: "Once the test automation works, move the keyword over from ManyChat and turn the old flow off. There is no one-click migration, so move your automations one at a time, highest volume first.",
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
                The mechanics of the loop are the same on both tools — keyword,
                public reply, DM — so the switch is mostly retyping, not
                relearning. If you want the full mechanics first, read{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>
                .
              </p>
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
                Count your contacts, then <em>choose</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Look at how many people your automations messaged last month,
                and how many Instagram accounts you run. If the people are
                the expensive part, try the free tier that does not count
                them.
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
                  Compare free tiers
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
