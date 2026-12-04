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
 * /alternatives/mobilemonkey — SEO alternatives page
 * (2026-12-05, programmatic SEO batch 4, Tier 2).
 * MobileMonkey rebranded to Customers.ai in March 2023;
 * its main product today is website visitor identification
 * for ecommerce brands, and its Instagram DM automation
 * lives on as InstaChamp. Gate 6, verified live 5 Dec 2026:
 * third-party reads of Customers.ai pricing disagree with
 * each other by a wide margin, and the
 * vendor prices visitor identification by Klaviyo profile
 * count — so NO price is claimed for Customers.ai here, the
 * same cut Batch 2 made. OpenDM facts only as shipped:
 * Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299, Growth ₹499
 * (3 accounts), Pro ₹799 (5 accounts), 15-day Starter-only
 * trial, no card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers.
 */

const PAGE_TITLE = "MobileMonkey Alternative for Instagram DM";
const PAGE_DESCRIPTION =
  "Looking for a MobileMonkey alternative? OpenDM automates Instagram comment-to-DM with Meta approval — simple setup, no chatbot builder needed.";
const PAGE_PATH = "/alternatives/mobilemonkey";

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
    q: "Is MobileMonkey still a chatbot builder?",
    a: "No. MobileMonkey rebranded to Customers.ai in March 2023, and its main product today is website visitor identification for ecommerce brands — identifying anonymous website visitors and feeding them into email and ad retargeting. Its Instagram DM automation lives on as a separate product, InstaChamp.",
  },
  {
    q: "How much does Customers.ai cost?",
    a: "There is no single published price for its chat automation. Its pricing page prices visitor identification, and third-party reads of its plans disagree with each other — so no figure is quoted here. Check its pricing page live before you buy.",
  },
  {
    q: "What does OpenDM do differently?",
    a: "One job only: Instagram comment-to-DM and keyword DMs, through the official Meta API, approved by Meta for Instagram. No chatbot builder to learn, no visitor tracking, no credit wallet — pick the post, choose the keyword, write the DM, turn it on.",
  },
  {
    q: "Does OpenDM do what InstaChamp does?",
    a: "Most of it: comment-to-DM, keyword-triggered DMs, and the DM share trigger on Reels. What it does not do is Story-mention replies — InstaChamp answers Story mentions, OpenDM does not automate Story replies.",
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
  ["MobileMonkey today", "Rebranded to Customers.ai (2023)"],
  ["Its main product", "Website visitor identification"],
  ["Its Instagram tool", "InstaChamp, a side product now"],
  ["OpenDM's job", "Instagram comment-to-DM only"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function MobileMonkeyAlternativePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/best-instagram-dm-automation-tools` },
          { name: "MobileMonkey Alternative for Instagram DM", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="A simpler MobileMonkey alternative for Instagram DM automation: comment-to-DM and keyword replies, Meta-approved. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">MobileMonkey Alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              A Simpler MobileMonkey Alternative for Instagram
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              MobileMonkey was one of the first chatbot builders for
              Messenger and Instagram. Then it rebranded to
              Customers.ai, and the company moved on: its main product
              today is website visitor identification, and its
              Instagram DM tool lives on as InstaChamp. If the job
              you want done is Instagram comment-to-DM, you no longer
              need the company that used to do it — you need a tool
              built only for that job.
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
                href="/features/comment-to-dm"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How comment-to-DM works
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

        {/* ── Why people look for an alternative ──────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why switch</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why people look for a <em>MobileMonkey alternative</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  People do not leave MobileMonkey because the chatbot
                  builder broke. They leave because the company&apos;s
                  centre of gravity moved. The product that gets the
                  development, the pricing page and the sales push is
                  visitor identification for ecommerce brands — a
                  different buyer, a different budget, a different
                  problem. The Instagram tool is still there, under
                  the InstaChamp name, but it is a side product now.
                </p>
                <p>
                  The second reason is price shape. Customers.ai
                  prices its main product for visitor identification,
                  and there is no single published price for chat
                  automation — third-party reads of its plans disagree
                  with each other, so no figure is quoted on this
                  page. A creator who only wants comment-to-DM ends
                  up paying a visitor-identification price for an
                  Instagram job.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What OpenDM does differently ───────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The difference</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What OpenDM does <em>differently</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM does one job: someone comments a keyword on
                  your post or Reel, and the link arrives by DM. There
                  is no flow builder to learn, no visitor tracking, no
                  credit wallet. The setup is three decisions — pick
                  the post, choose the keyword, write the DM — and the
                  automation runs through the official Meta API,
                  approved by Meta for Instagram.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One job, no builder",
                  body: "Comment-to-DM and keyword DMs. Nothing to build, nothing to maintain, no flows to debug.",
                },
                {
                  title: "Per-account billing",
                  body: "Free covers 1 account with 1,000 DMs a month; paid plans add accounts and unlimited DMs. The bill follows accounts, not contacts.",
                },
                {
                  title: "A free plan that works",
                  body: "₹0, no card, 1,000 DMs a month with unlimited automations — the comment trigger included from the start.",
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

        {/* ── Comment-to-DM in 3 steps ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment-to-DM in <em>3 steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Step 1: connect Instagram and pick the post or Reel.
                  Step 2: choose the keyword — one short word, shown
                  in the caption and on screen. Step 3: write the DM —
                  three lines, link included — and turn it on. Test it
                  from a second account before the post goes live: the
                  comment gets a public reply, and the DM arrives
                  within seconds.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pricing ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Pricing: OpenDM vs the <em>chatbot-builder route</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM publishes one price list: Free ₹0 with 1,000
                  DMs a month, Starter ₹299 a month, Growth ₹499 a
                  month for 3 accounts, Pro ₹799 a month for 5
                  accounts. The Starter trial runs 15 days with no
                  card and never auto-charges — it returns to Free on
                  its own. Customers.ai publishes no single price for
                  chat automation; its pricing page prices visitor
                  identification, and its Instagram tool is priced
                  separately as InstaChamp. Check both live pages
                  before you pay — and compare what the free plan
                  actually covers, not just the headline price. For
                  the full list, see{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Who should switch ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Who should switch</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Who should switch <em>(and who should not)</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Switch if Instagram comment-to-DM is the whole job
                  and you want a free plan that covers it, with
                  per-account billing and no builder to maintain. Do
                  not switch if you need website visitor
                  identification and Klaviyo retargeting — that is
                  what Customers.ai is built for now, and it is good
                  at it. And if Story-mention replies matter to you,
                  know that InstaChamp answers them and OpenDM does
                  not automate Story replies.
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
                  href="/alternatives/manychat"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  OpenDM vs ManyChat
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
                One job, done <em>properly</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Comment-to-DM, keyword replies, no builder. The Free plan covers 1,000 DMs a month, no card needed.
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
