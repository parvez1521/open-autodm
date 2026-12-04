import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  SoftwareApplicationJsonLd,
} from "next-seo";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /alternatives/instachamp — SEO alternatives page
 * (2026-12-05, programmatic SEO batch 4, Tier 2).
 * Gate 6, verified live 5 Dec 2026 on InstaChamp's own
 * page (customers.ai/instachamp): VIP Edition free —
 * Story Mention, Q&A keywords and DM autoresponder, 10
 * branding-free sends, 250 contacts, up to 5 keywords, up
 * to 5 Story Mention replies; Platinum — 500 branding-free
 * sends, 1,000 contacts, conversation paths, unlimited
 * keywords, unlimited Story Mention replies, phone and
 * email collection in DMs; extra sends $5 per 1,000, extra
 * contacts $10 per 500. The page lists NO Platinum price,
 * and third-party reads disagree ($9.95 promotion vs $19
 * list) — so NO Platinum price is claimed here, the same
 * cut Batch 2 made for conflicting prices. OpenDM facts
 * only as shipped: Free plan 1,000 DMs a month, 1 Instagram
 * account, automations unlimited; Starter ₹299, Growth
 * ₹499 (3 accounts), Pro ₹799 (5 accounts), 15-day
 * Starter-only trial, no card, auto-downgrade to Free. No
 * ratings, no testimonials, no invented numbers.
 */

const PAGE_TITLE = "InstaChamp Alternative: OpenDM for Instagram";
const PAGE_DESCRIPTION =
  "Looking for an InstaChamp alternative? OpenDM automates Instagram DMs from comments and keywords — Meta-approved, with a free plan to start.";
const PAGE_PATH = "/alternatives/instachamp";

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
    q: "What is InstaChamp?",
    a: "InstaChamp is the Instagram and Facebook DM autoresponder inside Customers.ai — the company formerly known as MobileMonkey. It sends preset, keyword-triggered replies to DMs, post comments, Story mentions and Story reactions through Meta's official API.",
  },
  {
    q: "How much does InstaChamp cost?",
    a: "The VIP Edition is free, with 250 contacts and 10 branding-free sends. The Platinum plan's price is not published on its own page, and third-party reads disagree about it — so no figure is quoted here. Check the live page before you pay.",
  },
  {
    q: "What does OpenDM do differently?",
    a: "No contact caps and no metered sends. OpenDM's Free plan covers 1,000 DMs a month with unlimited automations on one Instagram account, and paid plans have unlimited DMs. OpenDM also adds the DM share trigger on Reels, lead magnet delivery and cross-posting to Facebook.",
  },
  {
    q: "Does OpenDM answer Story mentions?",
    a: "No. InstaChamp answers Story mentions and Story reactions; OpenDM does not automate Story replies. If Story mentions are the job, InstaChamp is the better fit.",
  },
  {
    q: "What does the free plan cover?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. A creator that passes 1,000 DMs a month needs a paid plan — Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Is OpenDM approved by Meta?",
    a: "Yes — Meta-approved for Instagram, through the official Meta API. That is not the same as the paid blue-tick program, which OpenDM does not claim.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["InstaChamp free", "VIP Edition, 250 contacts"],
  ["InstaChamp paid", "Platinum, 1,000 contacts"],
  ["InstaChamp sends", "Metered branding-free sends"],
  ["OpenDM free", "1,000 DMs/month, no contact cap"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function InstaChampAlternativePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/best-instagram-dm-automation-tools` },
          { name: "InstaChamp Alternative: OpenDM for Instagram", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
      />
      <SoftwareApplicationJsonLd
        scriptId="software-application-jsonld"
        type="SoftwareApplication"
        name="open-autoDM"
        description="An InstaChamp alternative for Instagram DM automation: comment-to-DM and keyword replies with no contact caps, Meta-approved. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <a href="/alternatives/best-instagram-dm-automation-tools" className="transition-colors hover:text-foreground">Alternatives</a>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-foreground">InstaChamp Alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              An InstaChamp Alternative for Instagram DM Automation
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              InstaChamp is the Instagram DM autoresponder that
              MobileMonkey built, now living inside Customers.ai. It
              answers DMs, comments and Story mentions with preset
              keyword replies — and it counts everything: contacts
              capped at 250 or 1,000, branding-free sends metered by
              the thousand. If your audience keeps growing past those
              caps, the bill grows with it. OpenDM counts differently:
              by account, not by contact.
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
                What free covers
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

        {/* ── Why switch from InstaChamp ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why switch</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why switch <em>from InstaChamp</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  InstaChamp&apos;s plans stop at 250 or 1,000
                  contacts, and the sends without its branding are
                  metered — 10 free, then 500 on Platinum, then $5
                  per 1,000 extra sends and $10 per 500 extra
                  contacts. A Reel that goes viral does not just bring
                  comments; it brings contacts, and every contact
                  past the cap is a top-up. The pricing page does not
                  even publish the Platinum price — third-party reads
                  disagree about it — so the real cost only shows up
                  after you sign up.
                </p>
                <p>
                  The second reason is scope. InstaChamp replies with
                  preset messages only — there is no AI agent in the
                  DM, and its parent company&apos;s AI targets
                  website visitors, not Instagram DMs. If the job is
                  comment-to-DM at volume, the caps are the product.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── OpenDM vs InstaChamp ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The difference</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                OpenDM vs InstaChamp: <em>what differs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM bills per Instagram account, not per contact.
                  The Free plan covers 1,000 DMs a month with
                  unlimited automations and no contact cap; paid plans
                  have unlimited DMs. A viral month costs the same as
                  a quiet month. OpenDM also adds what InstaChamp does
                  not: the DM share trigger on Reels, lead magnet
                  delivery, and cross-posting to Facebook. What
                  OpenDM does not add is Story-mention replies —
                  InstaChamp answers Story mentions, OpenDM does not
                  automate Story replies.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "No contact caps",
                  body: "Free covers 1,000 DMs a month with no contact limit; paid plans have unlimited DMs. Growth never raises the bill by itself.",
                },
                {
                  title: "Per-account billing",
                  body: "Free covers 1 account; Starter ₹299, Growth ₹499 for 3 accounts, Pro ₹799 for 5. The bill follows accounts, not contacts.",
                },
                {
                  title: "More than replies",
                  body: "DM share trigger on Reels, lead magnet delivery and cross-posting to Facebook — not just preset keyword replies.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Setting up comment-to-DM ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting up <em>comment-to-DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Step 1: connect Instagram and pick the post or Reel.
                  Step 2: choose the keyword — one short word, shown
                  in the caption and on screen. Step 3: write the DM —
                  three lines, link included — and turn it on. The
                  comment gets a public reply where everyone can see
                  it, and the DM arrives within seconds. Test it from
                  a second account before the post goes live.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plan ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan: what <em>1,000 DMs/month covers</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — and unlike InstaChamp&apos;s
                  free tier, there is no 250-contact cap and no
                  branding on the first ten sends only. When the
                  comment volume passes 1,000 DMs a month, Starter at
                  ₹299 a month adds unlimited DMs with a 15-day free
                  trial and no card. InstaChamp&apos;s Platinum price
                  is not published on its own page — check it live
                  before you compare. For the full OpenDM list, see{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing
                  </a>
                  .
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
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

        {/* ── FAQ ─────────────────────────────────────────── */}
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
                No caps on <em>who you reach</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                1,000 DMs a month on Free, no contact cap, no metered sends. Start free, no card needed.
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
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-opacity hover:opacity-90"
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
