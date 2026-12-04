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
 * /alternatives/best-instagram-dm-automation-tools — SEO comparison
 * page (2026-12-05, programmatic SEO batch 2, Tier 1).
 * How to judge a DM automation tool, OpenDM, ManyChat, the other
 * options, and free plans compared. Competitor facts verified live
 * 5 Dec 2026 (checklist gate 6): ManyChat's own pricing page plus
 * independent pricing roundups agree — Free $0 for 25 Active
 * Contacts a month, Essential $17/mo ($14 annual) for 250, Pro
 * $39/mo ($29 annual) for 2,500, per-contact overages, WhatsApp
 * and AI from Pro, 14-day trial on paid plans, no card on Free.
 * Chatfuel and Customers.ai (formerly MobileMonkey) are described
 * only in general terms — their prices conflict across sources, so
 * no price is claimed for them. OpenDM facts only as shipped:
 * Free plan 1,000 DMs a month, 1 Instagram account, automations
 * unlimited; Starter ₹299 with a 15-day free trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials, no invented
 * numbers. This page does not call OpenDM "the best" — it compares
 * the tools against the criteria and lets the reader pick.
 */

const PAGE_TITLE = "Best Instagram DM Automation Tools (2026)";
const PAGE_DESCRIPTION =
  "The best Instagram DM automation tools compared honestly — features, free plans and pricing. See why creators pick OpenDM for comment-to-DM.";
const PAGE_PATH = "/alternatives/best-instagram-dm-automation-tools";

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
    q: "What is the best Instagram DM automation tool?",
    a: "It depends on what you need. If you want comment-to-DM on a free plan with billing per account, open-autoDM fits: Free covers 1,000 DMs a month with unlimited automations. If you need WhatsApp, Messenger and email in one builder, ManyChat fits — its Free plan covers 25 Active Contacts a month, and paid plans start at Essential $17 a month. Judge by Meta approval first, then by what the free plan actually covers.",
  },
  {
    q: "How much does ManyChat cost?",
    a: "ManyChat's Free plan costs $0 and covers 25 Active Contacts a month. Essential is $17 a month ($14 a month billed annually) for 250 contacts, and Pro is $39 a month ($29 a month billed annually) for 2,500 contacts, with a per-contact overage past each allowance. Paid plans have a 14-day free trial. Figures checked 5 December 2026 — ManyChat reprices often, so confirm the current price on its own pricing page.",
  },
  {
    q: "Is there a free Instagram DM automation tool?",
    a: "Yes. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations, including the comment-to-DM trigger. ManyChat's Free plan costs $0 and covers 25 Active Contacts a month with up to 4 live automations.",
  },
  {
    q: "Does OpenDM work with WhatsApp?",
    a: "No. OpenDM is Instagram only — comment-to-DM on Reels and posts through the official Meta API, approved by Meta for Instagram. If you need WhatsApp alongside Instagram, ManyChat covers both, starting on its Pro plan.",
  },
  {
    q: "What should I check before picking a tool?",
    a: "Four things: Meta approval first — the tool must run through Meta's official API and never ask for your Instagram password; what the free plan actually covers, counted in DMs or contacts; whether billing is per account or per person messaged; and whether the comment-to-DM trigger works on the free plan.",
  },
  {
    q: "Can I switch tools later?",
    a: "Yes. There is no one-click migration between tools, so moving means setting up your automations again: create the account, connect Instagram, build one automation with your keyword and DM, test it from a second account, and then move the keyword over. Start with your highest-volume post and move the rest one at a time.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Judge by", "Meta approval, free-plan cover, billing model"],
  ["OpenDM Free", "₹0 — 1,000 DMs/month, unlimited automations"],
  ["ManyChat Free", "$0 — 25 Active Contacts/month, 4 automations"],
  ["ManyChat paid", "Essential $17/mo, Pro $39/mo (checked 5 Dec 2026)"],
  ["Billing", "Per account (OpenDM) vs per contact (ManyChat)"],
  ["WhatsApp", "ManyChat yes, from Pro; OpenDM Instagram only"],
];

export default function BestInstagramDmAutomationToolsPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/manychat` },
          { name: "Best Instagram DM Automation Tools", item: `${SITE_URL}${PAGE_PATH}` },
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
            <a href="/alternatives/manychat" className="transition-colors hover:text-foreground">Alternatives</a>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-foreground">Best Instagram DM Automation Tools</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Best Instagram DM Automation Tools Compared
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              &ldquo;Best&rdquo; depends on what you need: a free plan
              that covers real volume, WhatsApp alongside Instagram, or
              a flow builder for every channel. This page compares the
              tools on the four things that decide the choice — Meta
              approval, what free actually covers, the billing model, and
              which channels each one runs — with the prices checked on 5
              December 2026.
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
                href="/alternatives/manychat"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                OpenDM vs ManyChat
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

        {/* ── How to judge ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The criteria</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to judge a DM automation <em>tool</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Four checks, in this order. First, Meta approval: the
                  tool must run through Meta&rsquo;s official API with its
                  own approved app, and it must never ask for your
                  Instagram password. A tool that logs in as you from a
                  browser is not a tool — it is a risk to your account.
                  Second, what the free plan actually covers, counted in
                  DMs or contacts — &ldquo;free&rdquo; means nothing until
                  you know the number. Third, the billing model: per
                  account or per person messaged. Per-contact billing
                  grows with every viral post; per-account billing does
                  not. Fourth, which channels it runs: Instagram only, or
                  WhatsApp and Messenger alongside it.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Meta approval first",
                  body: "The tool runs through Meta's official API with its own approved app. No password, no browser bots, no grey area.",
                },
                {
                  title: "Free means a number",
                  body: "Count what free covers: 1,000 DMs a month, or 25 Active Contacts a month. One viral post blows past 25 contacts in a day.",
                },
                {
                  title: "Billing model",
                  body: "Per account or per person messaged. Per-contact billing grows with every viral post; per-account billing stays flat.",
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

        {/* ── OpenDM ──────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">OpenDM</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                OpenDM: Instagram only, <em>per account</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM automates Instagram DMs and nothing else:
                  comment-to-DM on Reels and posts, DM keyword triggers,
                  and the share trigger for Reels — all through
                  Meta&rsquo;s official API, approved by Meta for
                  Instagram. The Free plan costs ₹0, needs no card,
                  connects one Instagram account and covers 1,000 DMs a
                  month with unlimited automations, including the
                  comment-to-DM trigger. Paid plans are billed per
                  Instagram account: Starter ₹299 a month for 1 account,
                  Growth ₹499 a month for 3, Pro ₹799 a month for 5 — with
                  unlimited DMs on every paid plan and a 15-day free trial
                  on Starter, no card, auto-downgrade to Free.
                </p>
                <p>
                  What it does not do is just as clear. No WhatsApp, no
                  Messenger, no TikTok DMs — TikTok in open-autoDM is
                  video posting only. No bulk DMing, no auto-DM to new
                  followers, no Story auto-replies, and no AI that answers
                  on its own: the messages that go out are the ones you
                  wrote and approved.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── ManyChat ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">ManyChat</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                ManyChat: the multi-channel <em>flow builder</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  ManyChat is the biggest name in this space and an
                  Official Meta Business Partner. It is a flow builder
                  across Instagram, WhatsApp, Messenger, TikTok, Telegram,
                  Email and SMS: you build conversation flows with
                  branching logic, broadcasts and a shared inbox, and the
                  same builder covers every channel. WhatsApp and AI
                  features start on the Pro plan.
                </p>
                <p>
                  The billing model is the thing to understand before you
                  pick it. ManyChat bills per Active Contact — a real
                  person you interact with during the billing month. The
                  Free plan costs $0 and covers 25 Active Contacts a
                  month, with 2 channels, 1 user and up to 4 live
                  automations, and needs no card. Essential is $17 a month
                  ($14 a month billed annually) for 250 contacts, and Pro
                  is $39 a month ($29 a month billed annually) for 2,500
                  contacts, with a per-contact overage past each allowance
                  and a 14-day free trial on paid plans. Figures checked 5
                  December 2026 — ManyChat reprices often, so confirm the
                  current price on its own pricing page.
                </p>
                <p>
                  The arithmetic is what matters. One Reel that performs
                  well can push a 25-contact Free plan past its limit in a
                  day, and every contact past the allowance adds an overage
                  fee. If your audience grows, the bill grows with it.
                  That is the trade for the multi-channel builder: more
                  channels, and a bill that scales with people.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="/alternatives/manychat"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Full OpenDM vs ManyChat comparison
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The other options ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The other options</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The other options, <em>honestly</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Beyond the two above, the space has chatbot builders
                  like Chatfuel — AI agents for WhatsApp, Instagram,
                  Facebook and TikTok — and Customers.ai, formerly
                  MobileMonkey, which shifted from chatbots towards lead
                  capture and multi-channel marketing. Both are real tools
                  with real users. Their prices change often and the
                  sources disagree on the current figures, so this page
                  claims no price for them: check the vendor&rsquo;s own
                  pricing page before you commit, and judge them by the
                  same four checks — Meta approval, what free covers, the
                  billing model, and the channels.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plans compared ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Free plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plans compared — what &ldquo;free&rdquo; <em>really</em> covers
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Two free plans, two different units. OpenDM counts DMs:
                  1,000 a month, unlimited automations, comment-to-DM
                  included, no card. ManyChat counts people: 25 Active
                  Contacts a month, up to 4 live automations, no card. A
                  single Reel with a keyword can bring hundreds of
                  commenters in a day — on OpenDM Free that is a few
                  hundred of 1,000 DMs, on ManyChat Free that is past the
                  whole month&rsquo;s allowance. The question is not which
                  free plan exists. It is which free plan survives your
                  first good post.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {[
                {
                  n: "OpenDM Free",
                  title: "₹0 — 1,000 DMs a month",
                  body: "One Instagram account, unlimited automations, comment-to-DM trigger included, no card. Paid plans from Starter ₹299 a month, billed per account, unlimited DMs.",
                },
                {
                  n: "ManyChat Free",
                  title: "$0 — 25 Active Contacts a month",
                  body: "Two channels, one user, up to 4 live automations, no card. Paid plans from Essential $17 a month, billed per contact, with overages past the allowance. Figures checked 5 December 2026.",
                },
              ].map((card) => (
                <div key={card.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{card.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Which tool fits which creator ───────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Picking</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Which tool fits <em>which creator</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Pick OpenDM if Instagram is the whole job: comment-to-DM
                  on Reels and posts, keyword replies in the inbox, and a
                  bill that stays flat per account while your audience
                  grows. Pick ManyChat if the funnel spans channels — a
                  lead who starts on Instagram and finishes on WhatsApp —
                  and you want one builder for all of it, with a bill that
                  scales per contact. Pick a chatbot builder like Chatfuel
                  if the job is AI agents answering questions across
                  WhatsApp and the website as well as Instagram.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    Whichever you pick, the safety test is the same: Meta
                    approval first, the tool never asks for your Instagram
                    password, and the DM goes out only after the person
                    interacts. Everything else is a trade-off you choose
                    on purpose.
                  </span>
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
                  href="/free-instagram-dm-automation"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  What free actually covers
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
                Pick by the numbers, <em>not the pitch</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Try the free plan that survives your first good post. No card — OpenDM Free covers 1,000 DMs a month with unlimited automations.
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
