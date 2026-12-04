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
 * /alternatives/chatfuel — SEO alternatives page (2026-12-05,
 * programmatic SEO batch 4, Tier 2).
 * Gate 6, verified live 5 Dec 2026 on Chatfuel's own help
 * center (chatfuel.com/docs/billing/chatfuel-plans-and-pricing,
 * updated 16 Oct 2026): Business $20 a month with $20 in
 * credits, 1 bot; Agency $100 a month with $100 in credits,
 * up to 3 bots; Agency S $225, M $440, L $850, XL $2,050;
 * 7-day free trial with $15 in credits; every plan includes
 * all channels (WhatsApp, Instagram, Facebook, TikTok,
 * website), unlimited contacts and unlimited teammates;
 * prices in US dollars. No other Chatfuel price is claimed.
 * OpenDM facts only as shipped: Free plan 1,000 DMs a
 * month, 1 Instagram account, automations unlimited;
 * Starter ₹299, Growth ₹499 (3 accounts), Pro ₹799
 * (5 accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers.
 */

const PAGE_TITLE = "Chatfuel Alternative: Instagram DM Automation";
const PAGE_DESCRIPTION =
  "A simpler Chatfuel alternative for Instagram DMs. OpenDM turns comments into automatic DMs with Meta approval — no flow builder, no coding.";
const PAGE_PATH = "/alternatives/chatfuel";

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
    q: "What is Chatfuel built for?",
    a: "Chatfuel is a no-code AI agent that answers customers on WhatsApp, Instagram, Messenger, TikTok and your website. You pay for a plan, and the plan comes with a wallet of credits in US dollars — AI replies, WhatsApp templates and Meta's messaging fees all come out of the same wallet.",
  },
  {
    q: "How much does Chatfuel cost?",
    a: "Business is $20 a month with $20 in credits, for one bot. Agency starts at $100 a month with $100 in credits. Every plan starts with a 7-day free trial with $15 in credits. Figures checked 5 December 2026 on Chatfuel's own help center — Chatfuel reprices often, so confirm the current price on its own pricing page.",
  },
  {
    q: "What does OpenDM do differently?",
    a: "One job only: Instagram comment-to-DM and keyword DMs, through the official Meta API, approved by Meta for Instagram. No AI agent to train, no credit wallet to watch, no flow builder — pick the post, choose the keyword, write the DM, turn it on.",
  },
  {
    q: "Does OpenDM have a free plan?",
    a: "Yes. The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Chatfuel has no free plan — only the 7-day trial.",
  },
  {
    q: "When should I pick Chatfuel instead?",
    a: "When WhatsApp AI agents are part of the job, or when you need one agent across five channels in a single builder. If Instagram comment-to-DM is the whole job, OpenDM is simpler and cheaper.",
  },
  {
    q: "Is OpenDM approved by Meta?",
    a: "Yes — Meta-approved for Instagram, through the official Meta API. That is not the same as the paid blue-tick program, which OpenDM does not claim.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Chatfuel from", "$20/month, Business plan"],
  ["Chatfuel trial", "7 days, $15 in credits"],
  ["Chatfuel billing", "Credit wallet, US dollars"],
  ["OpenDM from", "₹0 Free, Starter ₹299/month"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function ChatfuelAlternativePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/best-instagram-dm-automation-tools` },
          { name: "Chatfuel Alternative: Instagram DM Automation", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="A simpler Chatfuel alternative for Instagram DMs: comment-to-DM and keyword replies, Meta-approved, no flow builder. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Chatfuel Alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Chatfuel Alternative for Instagram DMs
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Chatfuel is a full AI agent: it answers customers on
              WhatsApp, Instagram, Messenger, TikTok and your website,
              and every reply draws from a wallet of credits. That is
              the right tool when the job is an AI agent across five
              channels. When the job is one thing — a comment on
              Instagram gets a DM back — the agent, the wallet and the
              builder are weight you do not need.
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

        {/* ── What Chatfuel is built for ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What Chatfuel is</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What Chatfuel is built for <em>(and what it is not)</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Chatfuel is built for businesses that want an AI
                  agent answering customers wherever they write: an
                  AI Co-pilot sets it up by chat, the agent answers on
                  every channel, and the bill is a plan plus a wallet
                  of credits that AI replies, WhatsApp templates and
                  Meta&apos;s messaging fees all draw from. Every plan
                  includes all channels, unlimited contacts and
                  unlimited teammates.
                </p>
                <p>
                  What it is not is a simple comment-to-DM tool. There
                  is no free plan — only a 7-day trial with $15 in
                  credits — and the price moves with what the agent
                  uses, not just with the plan. If your Instagram
                  comments need a link by DM and nothing else, you are
                  paying for an agent to do a keyword&apos;s job.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── OpenDM's simpler approach ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The difference</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                OpenDM&apos;s <em>simpler approach</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM does one job: someone comments a keyword on
                  your post or Reel, and the link arrives by DM. There
                  is no agent to train, no credit wallet to watch, no
                  flow builder. The setup is three decisions — pick
                  the post, choose the keyword, write the DM — and the
                  automation runs through the official Meta API,
                  approved by Meta for Instagram. The DM is the one
                  you wrote; AI drafting helps you write it, with 20
                  drafts a month on Free, but the message that goes
                  out is the one you approved.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "No builder, no wallet",
                  body: "Comment-to-DM and keyword DMs. The price is the plan — nothing draws from a credit balance.",
                },
                {
                  title: "Per-account billing",
                  body: "Free covers 1 account with 1,000 DMs a month; paid plans add accounts and unlimited DMs. The bill follows accounts, not usage.",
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

        {/* ── How comment-to-DM works ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How comment-to-DM <em>works</em>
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

        {/* ── Pricing comparison ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Pricing comparison, <em>verified live</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Chatfuel&apos;s Business plan is $20 a month with
                  $20 in credits, for one bot; Agency starts at $100
                  a month with $100 in credits. Every plan starts
                  with a 7-day free trial with $15 in credits, and
                  prices are in US dollars. Figures checked 5
                  December 2026 on Chatfuel&apos;s own help center.
                  OpenDM publishes one price list in rupees: Free ₹0
                  with 1,000 DMs a month, Starter ₹299 a month,
                  Growth ₹499 a month for 3 accounts, Pro ₹799 a
                  month for 5 accounts, with a 15-day free trial on
                  Starter and no card. The trial never auto-charges —
                  it returns to Free on its own. For the full list,
                  see{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── When to pick which ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">When to pick which</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                When to pick <em>which</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Pick Chatfuel when the job is an AI agent answering
                  customers on WhatsApp, Instagram, Messenger, TikTok
                  and your website from one builder — and you are
                  comfortable paying from a credit wallet in dollars.
                  Pick OpenDM when Instagram comment-to-DM is the
                  whole job and you want a free plan that covers it,
                  per-account billing in rupees, and a setup that
                  takes ten minutes. The honest test is the comment
                  section: if the question is always &ldquo;where is
                  the link&rdquo;, the keyword already answers it.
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
                One job, no <em>agent to train</em>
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
