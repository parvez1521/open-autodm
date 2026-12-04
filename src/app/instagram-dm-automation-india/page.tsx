import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  SoftwareApplicationJsonLd,
} from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /instagram-dm-automation-india — SEO page (2026-12-05,
 * programmatic SEO batch 1, Tier 1).
 * Why Indian creators need a local tool: ₹ pricing, UPI
 * checkout, comment-to-DM for Indian audiences, the Free plan's
 * 1,000 DMs a month, and an honest comparison with the global
 * tools. Only shipped product facts: Free plan 1,000 DMs a month,
 * 1 Instagram account, automations unlimited; Starter ₹299,
 * Growth ₹499, Pro ₹799, 15-day free trial on Starter only, no
 * card, auto-downgrade to Free; checkout in rupees with UPI (the
 * live checkout was verified with a real ₹299 UPI purchase).
 * ManyChat figures verified 5 Dec 2026: Free $0 with 25 Active
 * Contacts a month; Essential $17/mo ($14 annual); Pro $39/mo
 * ($29 annual); prices exclude tax and are set by billing
 * country. No ratings, no testimonials, no invented numbers.
 */

const PAGE_TITLE = "Best Instagram DM Automation Tool in India";
const PAGE_DESCRIPTION =
  "The best Instagram DM automation tool in India — made for Indian creators, with ₹ pricing and UPI checkout. Free plan with 1,000 DMs a month.";
const PAGE_PATH = "/instagram-dm-automation-india";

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
    q: "Which is the best Instagram DM automation tool in India?",
    a: "For most Indian creators, the best fit is a tool that bills in rupees, accepts UPI, and includes the comment-to-DM trigger on its free plan. open-autoDM does all three: Free costs ₹0 and covers 1,000 DMs a month with unlimited automations, paid plans run ₹299 to ₹799 a month, and checkout is in rupees with UPI. Global tools bill in dollars — ManyChat's Essential is $17 a month and Pro is $39 — and their free plans cover 25 people a month.",
  },
  {
    q: "Can I pay in rupees with UPI?",
    a: "Yes. open-autoDM bills in rupees and accepts UPI at checkout — the live checkout was verified with a real ₹299 UPI purchase. Starter is ₹299 a month, Growth ₹499, Pro ₹799. Global tools bill in dollars: ManyChat's own pricing page says prices exclude tax and are determined by the billing country.",
  },
  {
    q: "Is Instagram DM automation free in India?",
    a: "Yes, on open-autoDM. The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month, with a 15-day free trial and no card asked upfront.",
  },
  {
    q: "Is Instagram DM automation legal and safe in India?",
    a: "Yes, when it runs through Meta's official API: the public reply goes out as a Private Reply within 7 days of the comment, and the DM is sent inside the 24-hour messaging window, checked before every send. open-autoDM is approved by Meta for Instagram. What gets accounts restricted is the opposite — tools that ask for your password or run browser bots pretending to be you.",
  },
  {
    q: "Do I need a Business or Creator account?",
    a: "Yes. Instagram's messaging API — the official route every approved automation tool uses — is only available to Business and Creator accounts. A personal account cannot connect. Switching from personal to Creator in the Instagram app takes about a minute and is free.",
  },
  {
    q: "What happens when my 15-day trial ends?",
    a: "Your account auto-downgrades to the Free plan. Your settings and automations are kept, paid-only features are paused, and you are never charged without choosing a paid plan.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Free plan", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Billing", "₹ pricing, UPI checkout"],
  ["Instagram accounts", "1 on Free"],
  ["Automations", "Unlimited on every plan"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

export default function InstagramDmAutomationIndiaPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Best Instagram DM Automation Tool in India", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <SoftwareApplicationJsonLd
        scriptId="software-application-jsonld"
        type="SoftwareApplication"
        name="open-autoDM"
        description="Instagram auto DM tool: a keyword comment gets a public reply and an automatic DM. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
        url={`${SITE_URL}/`}
        applicationCategory="BusinessApplication"
        operatingSystem="Web"
        offers={[
          { price: 0, priceCurrency: "INR" },
          { price: 299, priceCurrency: "INR" },
          { price: 499, priceCurrency: "INR" },
          { price: 799, priceCurrency: "INR" },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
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
            <span className="text-foreground">Best Instagram DM Automation Tool in India</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Best Instagram DM Automation Tool in India
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Indian creators ask a different question from the one global
              comparison pages answer. It is not &ldquo;which chatbot has
              the most features&rdquo; — it is &ldquo;which one bills in
              rupees, takes UPI, and answers my comments in Hinglish
              without charging me per person?&rdquo; This page answers
              that question with the figures each tool publishes, and
              says plainly where the Indian option wins and where it
              does not.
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

        {/* ── Why Indian creators need a local tool ─────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The Indian creator</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why Indian creators need a <em>local</em> tool
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Three things are different for a creator in India. The
                  first is money: a tool that bills $39 a month is not
                  ₹299 a month, and the difference is not the exchange
                  rate — it is the card, the forex markup, and the price
                  that moves with the dollar. The second is language:
                  Indian audiences comment in Hinglish, in Hindi, in
                  mixed script, and the keyword they type is the keyword
                  the tool must match. The third is the funnel itself:
                  freebies, lead magnets, waitlists and course sales run
                  through Instagram comments here more than anywhere else,
                  because the audience lives on Reels.
                </p>
                <p>
                  A global tool can still work in India, and ManyChat
                  does — it is the biggest name in this niche. But it was
                  not built for this market: it bills in dollars, its
                  free plan covers 25 people a month, and its comment
                  trigger is a Pro feature. A local tool wins on the
                  three things above, and loses where the global tool is
                  genuinely bigger — WhatsApp, multi-channel flows, and
                  an AI that answers for you. Both sides are on this page.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── ₹ pricing and UPI ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Paying for it</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                ₹ pricing and <em>UPI</em> payments
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  open-autoDM bills in rupees: Free ₹0, Starter ₹299 a
                  month, Growth ₹499, Pro ₹799, and checkout accepts UPI
                  — the live checkout was verified with a real ₹299 UPI
                  purchase. The Starter plan starts with a 15-day free
                  trial, no card asked upfront, and auto-downgrades to
                  Free at expiry instead of charging you. The price is
                  the price: no forex markup, no per-person overage, no
                  surprise when a post takes off.
                </p>
                <p>
                  Compare that with the global route. ManyChat&rsquo;s own
                  pricing page says prices exclude tax and are determined
                  by the user&rsquo;s billing country — so an Indian
                  buyer sees dollar prices and pays in dollars. Essential
                  is $17 a month ($14 billed yearly) for 250 Active
                  Contacts, Pro is $39 a month ($29 billed yearly) for
                  2,500, and every paid tier adds a per-contact overage
                  fee past its allowance ($0.10 on Essential, $0.05 on
                  Pro). The lowest-priced ManyChat plan that can fire a DM
                  from a comment is Pro at $39 a month.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Instagram accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs / month</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Comment trigger</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM Free</th>
                    <td className="px-5 py-4">₹0</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">1,000</td>
                    <td className="px-5 py-4">Included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM Starter</th>
                    <td className="px-5 py-4">₹299</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">Unlimited</td>
                    <td className="px-5 py-4">Included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM Growth</th>
                    <td className="px-5 py-4">₹499</td>
                    <td className="px-5 py-4">3</td>
                    <td className="px-5 py-4">Unlimited</td>
                    <td className="px-5 py-4">Included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM Pro</th>
                    <td className="px-5 py-4">₹799</td>
                    <td className="px-5 py-4">5</td>
                    <td className="px-5 py-4">Unlimited</td>
                    <td className="px-5 py-4">Included</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
            <p className="mt-5 text-sm text-muted-foreground">
              Full comparison, including Creator Studio and team seats,
              on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── Comment-to-DM for Indian audiences ───────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The audience</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment-to-DM that works for <em>Indian audiences</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Indian audiences comment the way they speak: a mix of
                  Hindi and English, in Roman script, often a single word
                  — LINK, PRICE, GUIDE, WAITLIST — sometimes with an
                  emoji after it. Comment-to-DM matches on the keyword,
                  so the setup is the same as anywhere else: pick one
                  short word, say it out loud in the video, pin it in
                  the caption, and the DM carries the link. It works on
                  Reels and on regular posts alike, because the match is
                  by post ID with no media-type filter.
                </p>
                <p>
                  The DM itself should read the way your audience writes:
                  short, direct, and in the same mix of Hindi and
                  English they used to ask. Two or three lines, the link
                  up front, one follow-up question. A DM that reads like
                  a person gets opened; a DM that reads like a brochure
                  gets ignored. The free plan&rsquo;s 1,000 DMs a month
                  is enough to learn what your audience actually asks
                  for before you spend anything.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plan ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The Free plan</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan: <em>1,000 DMs a month</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations. Sending pauses when the 1,000-DM
                  monthly allowance is used, and resumes the next month —
                  and the safety caps run on every plan: at most 180 DMs
                  per hour, the 24-hour messaging window checked before
                  every send, and one DM per person per automation per
                  day. What the free plan is for is proving the loop:
                  one post, one keyword, one real comment turning into
                  one real DM.
                </p>
                <p>
                  When you outgrow it, the reason is usually a second
                  account or a bigger month: Growth at ₹499 a month
                  connects 3 accounts, Pro at ₹799 connects 5, both with
                  unlimited DMs. The Starter plan&rsquo;s 15-day free
                  trial needs no card and auto-downgrades to Free at
                  expiry, so the upgrade path never charges you silently.
                  The free plan in full detail is on{" "}
                  <a href="/free-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                    free Instagram DM automation
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── OpenDM vs global tools ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Comparison</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                open-autoDM vs <em>global tools</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The honest comparison, on the figures each tool
                  publishes. ManyChat&rsquo;s figures are from
                  manychat.com/pricing, checked 5 December 2026.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Tool</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Billing</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Free plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Comment trigger</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Channels</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM</th>
                    <td className="px-5 py-4">₹, UPI checkout</td>
                    <td className="px-5 py-4">1,000 DMs/month, unlimited automations</td>
                    <td className="px-5 py-4">Included on Free</td>
                    <td className="px-5 py-4">Instagram only</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat</th>
                    <td className="px-5 py-4">$, prices exclude tax</td>
                    <td className="px-5 py-4">25 Active Contacts/month, max 4 live automations</td>
                    <td className="px-5 py-4">Pro-only ($39/mo)</td>
                    <td className="px-5 py-4">Instagram, WhatsApp, Messenger, TikTok, Telegram, email, SMS</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
            <div className="mt-5 max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                Where the global tool wins: WhatsApp alongside Instagram,
                multi-channel flows, AI replies, and a shared inbox for
                a team. If any of those is the job, ManyChat is the
                answer and the dollar price is the cost of it. Where the
                local tool wins: rupee billing with UPI, a free plan
                that covers a real month of comments, and the comment
                trigger included from the start. The full head-to-head
                is on the{" "}
                <a href="/alternatives/manychat" className="font-medium text-foreground underline underline-offset-4">
                  ManyChat alternative page
                </a>
                .
              </p>
            </div>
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
                Your comments are already in Hinglish — your <em>tool</em> should be too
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
