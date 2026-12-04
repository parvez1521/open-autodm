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
 * /for-ecommerce — SEO use-case page (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * Comments are where sales leak, PRICE → DM the product link,
 * discount codes and drop alerts by DM, new-launch waitlists,
 * and Free vs paid for a store. Order updates are framed
 * honestly: a buyer comments TRACK and the tracking link arrives
 * by DM — OpenDM has no store integration that pushes order
 * status, and this page does not claim one. Only shipped product
 * facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299, Growth ₹499 (3 accounts),
 * Pro ₹799 (5 accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers. No competitor prices on this page.
 */

const PAGE_TITLE = "Instagram DM Automation for Ecommerce";
const PAGE_DESCRIPTION =
  "Ecommerce stores: turn Instagram comments into orders. Auto-DM product links, discount codes and order updates — no missed sales in the comments.";
const PAGE_PATH = "/for-ecommerce";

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
    q: "How does Instagram DM automation help an ecommerce store?",
    a: "It turns comments into orders. Someone comments PRICE on a product Reel, and the product link arrives by DM — in seconds, at any hour. No comment goes unanswered, no sale leaks out of the comments.",
  },
  {
    q: "Can customers check their order status by DM?",
    a: "Yes — as a reply, not a push. A buyer comments TRACK and the DM sends the tracking link. OpenDM does not push order updates on its own; the buyer asks, and the automation answers with the link.",
  },
  {
    q: "What keyword should a store use?",
    a: "One short word per offer: PRICE for the product link, DISCOUNT for a code, MENU for the catalogue, WAITLIST for a launch. The word goes in the caption and on screen, so nobody has to guess it.",
  },
  {
    q: "How many DMs can the free plan send for a store?",
    a: "The Free plan covers 1,000 DMs a month with unlimited automations, on one Instagram account. A store that passes 1,000 order and price DMs a month needs a paid plan — Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Do I need coding skills to set it up?",
    a: "No. You pick the post, choose the keyword, write the DM, and turn it on. Three decisions, about ten minutes the first time.",
  },
  {
    q: "Can I automate DMs to new followers to sell to them?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with you. Every sale starts with the person commenting or DMing first.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Where sales leak", "Unanswered price comments"],
  ["PRICE → DM", "Product link in seconds"],
  ["TRACK → DM", "Tracking link on request"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Accounts", "1 on Free and Starter, 3 on Growth, 5 on Pro"],
  ["Cost to start", "₹0, no card needed"],
];

export default function ForEcommercePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Automation for Ecommerce", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM automation for ecommerce stores: product links, discount codes and order tracking by DM. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Instagram DM Automation for Ecommerce</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation for Ecommerce Stores
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Your best salesperson on Instagram is a comment that gets
              answered. A shopper comments PRICE on a product Reel, and
              the product link arrives by DM — in seconds, at any hour.
              No comment goes unanswered, no sale leaks out of the
              comments, and nobody on your team sits in the inbox at
              midnight.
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
                href="/instagram-dm-lead-magnet-delivery"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How delivery works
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

        {/* ── Comments are where sales leak ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The leak</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comments are <em>where sales leak</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A product Reel does its job when the comments fill with
                  the same three questions: how much, where is the link,
                  is my size in stock. Every unanswered one is a sale that
                  walked away — not because the product was wrong, but
                  because the answer came too late. Shoppers do not wait
                  for office hours. They comment, they scroll on, and the
                  next store answers first.
                </p>
                <p>
                  The fix is not a bigger support team. It is answering
                  the question the moment it is asked, with the link
                  attached. The comment is the order; the DM is the
                  checkout.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── PRICE → DM ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                &ldquo;PRICE&rdquo; → <em>DM the product link</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The flow has four parts. The Reel shows the product in
                  use, with the word PRICE on screen. Someone comments
                  PRICE. The public reply confirms it where everyone can
                  see it — &ldquo;Sent, check your DMs.&rdquo; And the DM
                  carries the product link, the price, and the sizes in
                  stock, with one follow-up question: want me to hold your
                  size? Set it up once per product post: pick the post,
                  choose the keyword, write the DM, turn it on.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One keyword per product",
                  body: "PRICE on the Reel, MENU on the catalogue post, DISCOUNT on the sale post. The word matches the offer.",
                },
                {
                  title: "The DM is three lines",
                  body: "Confirm the product, deliver the link with price and stock, ask one question. Longer DMs read like a brochure.",
                },
                {
                  title: "The reply is public proof",
                  body: "Everyone watching sees the reply land. The comment section itself becomes the proof the store answers.",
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

        {/* ── Discount codes and drop alerts ─────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Offers</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Discount codes and <em>drop alerts by DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A discount code works best when it only exists in the
                  comments: comment DISCOUNT, and the code arrives by DM.
                  The code makes the comment feel worth writing, and the
                  DM makes the code feel personal — it arrived because you
                  asked, not because it was broadcast. The same shape
                  carries a drop: comment DROP, and the DM carries the
                  early-access link before the public post goes up.
                </p>
                <p>
                  Two rules. First, one code per offer, with a real
                  expiry — a code that never expires is not an offer. And
                  second, the DM delivers the code and the link, nothing
                  more. The discount is the message; the pitch is the
                  product.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── New launches: waitlists ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Launches</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                New launches: <em>comment-to-DM waitlists</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A launch Reel teases what is coming; the comment puts
                  the viewer on the list. Comment WAITLIST, and the DM
                  carries the sign-up link — early access and the launch
                  price when doors open. The waitlist does two jobs at
                  once: it counts demand before you order stock, and it
                  gives launch day an audience that already asked to be
                  told. The same flow works for restocks: comment RESTOCK,
                  and the DM sends the link the moment the size is back.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free vs paid ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan vs <em>paid for a store</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — enough for a store finding its
                  first winning Reel. When the comment volume passes
                  1,000 DMs a month, Starter at ₹299 a month adds
                  unlimited DMs with a 15-day free trial and no card. A
                  store running three accounts moves to Growth at ₹499 a
                  month; five accounts is Pro at ₹799 a month. The trial
                  never auto-charges — it returns to Free on its own. For
                  the full list, see{" "}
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
                Stop losing sales <em>in the comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One Reel, one keyword, one DM with the link. The Free plan covers 1,000 DMs a month, no card needed.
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
