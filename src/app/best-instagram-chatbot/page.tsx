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
 * /best-instagram-chatbot — SEO comparison (2026-12-05,
 * programmatic SEO batch 1, Tier 1).
 * What "best" means for an Instagram chatbot, OpenDM vs ManyChat
 * compared on verified figures, what to avoid, and how to pick in
 * five minutes. Only shipped product facts: Free plan 1,000 DMs a
 * month, 1 Instagram account, automations unlimited; Starter ₹299,
 * Growth ₹499, Pro ₹799, 15-day free trial on Starter only, no
 * card, auto-downgrade to Free. ManyChat figures verified
 * 5 Dec 2026 against manychat.com/pricing and its help centre via
 * independent pricing trackers: Free $0 with 25 Active Contacts a
 * month and 4 live automations; Essential $17/mo ($14 annual) with
 * 250 contacts; Pro $39/mo ($29 annual) with 2,500 contacts and
 * comment triggers. No ratings, no testimonials, no invented
 * numbers.
 */

const PAGE_TITLE = "Best Instagram Chatbot for DMs (2026)";
const PAGE_DESCRIPTION =
  "The best Instagram chatbot for DMs, compared honestly: Meta-approved automation vs spammy bots. See what to check before you pick one.";
const PAGE_PATH = "/best-instagram-chatbot";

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
    q: "What is the best Instagram chatbot?",
    a: "The best one for you is the one that runs through Meta's official API, includes the comment-to-DM trigger on its free plan, and charges per account rather than per person messaged. On open-autoDM, the Free plan covers 1,000 DMs a month with unlimited automations and the comment trigger included. On ManyChat, the Free plan covers 25 Active Contacts a month and comment triggers are a Pro feature at $39 a month.",
  },
  {
    q: "Is there a free Instagram chatbot?",
    a: "Yes. open-autoDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. ManyChat's Free plan costs $0, needs no card, and covers 25 Active Contacts a month with at most 4 live automations.",
  },
  {
    q: "Are Instagram chatbots safe for my account?",
    a: "They are safe when they run through Meta's official API: the public reply goes out as a Private Reply within 7 days of the comment, and the DM is sent inside the 24-hour messaging window, checked before every send. What gets accounts restricted is the opposite — tools that ask for your password, run browser bots pretending to be you, or blast messages to people who never interacted with you.",
  },
  {
    q: "What is the difference between a chatbot and comment-to-DM?",
    a: "A chatbot is the whole system that replies in DMs. Comment-to-DM is the most common trigger inside it: a viewer comments a keyword on your post, and the chatbot replies publicly and sends the DM. open-autoDM is built around that trigger; ManyChat is a flow builder where comment-to-DM is one of many triggers, and a Pro feature.",
  },
  {
    q: "Do I need a Business or Creator account?",
    a: "Yes. Instagram's messaging API — the official route every approved automation tool uses — is only available to Business and Creator accounts. A personal account cannot connect. Switching from personal to Creator in the Instagram app takes about a minute and is free.",
  },
  {
    q: "What happens when my 15-day trial ends?",
    a: "On open-autoDM, your account auto-downgrades to the Free plan. Your settings and automations are kept, paid-only features are paused, and you are never charged without choosing a paid plan.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Free plan", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Instagram accounts", "1 on Free"],
  ["Comment trigger", "Included from Free"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

export default function BestInstagramChatbotPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Best Instagram Chatbot for DMs", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">Best Instagram Chatbot for DMs</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Best Instagram Chatbot for DMs
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              &ldquo;Best&rdquo; is doing a lot of work in that search, so
              this page starts by defining it. The best Instagram chatbot
              is the one that runs through Meta&rsquo;s official API,
              includes the comment-to-DM trigger without an upgrade, and
              charges in a way you can predict before your next post goes
              viral. Below, open-autoDM and ManyChat are compared on the
              figures each tool publishes on its own pricing page, and the
              last section is a five-minute checklist you can run on any
              tool before you pick one.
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
                open-autoDM vs ManyChat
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

        {/* ── What "best" means ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The test</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What &ldquo;best&rdquo; means for an Instagram chatbot
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Four checks, in order. First, Meta approval: the tool
                  connects through Meta&rsquo;s official API with your own
                  Meta login, and never asks for your Instagram password.
                  Second, the trigger you actually want: comment-to-DM —
                  a viewer comments a keyword and gets the link by DM —
                  included from the start, not held for a higher tier.
                  Third, honest billing: a free plan whose limit you can
                  state in one sentence, and paid plans whose price does
                  not move when a post takes off. Fourth, scope: the tool
                  does one job well instead of promising every channel at
                  once.
                </p>
                <p>
                  Run any chatbot through those four checks and the field
                  narrows fast. A flow builder with fifty triggers fails
                  the second check when its comment trigger sits behind a
                  paywall. A tool that bills per person messaged fails the
                  third check the month a Reel goes viral. A tool that
                  needs your password fails the first check outright.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── OpenDM ───────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">open-autoDM</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                open-autoDM: comment-to-DM, <em>included</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  open-autoDM does one job: it turns Instagram comments
                  into DMs. A viewer comments the keyword you chose on your
                  Reel or post, the tool replies publicly so everyone
                  watching sees that commenting works, and it sends the
                  commenter a private DM carrying your link. Someone can
                  also DM you the keyword directly and get the same reply,
                  and someone who shares your Reel can get a DM through the
                  share trigger. It runs through the official Meta API on
                  open-autoDM&rsquo;s own Meta app, approved by Meta for
                  Instagram.
                </p>
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — and the comment trigger is
                  included from the start. Paid plans are Starter ₹299 a
                  month for 1 account, Growth ₹499 for 3, and Pro ₹799 for
                  5, all with unlimited DMs. The Starter plan starts with
                  a 15-day free trial, no card asked upfront, and
                  auto-downgrades to Free at expiry instead of charging
                  you. The price never moves with the number of people
                  messaged: a viral Reel is a good day, not a bigger bill.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Comment trigger included on Free",
                  body: "The trigger most creators want is not an upgrade. It works from the free plan, on Reels and regular posts alike.",
                },
                {
                  title: "Per account, not per person",
                  body: "Plans charge by Instagram accounts connected, not by how many people message you. No per-contact overage fees.",
                },
                {
                  title: "Meta-approved for Instagram",
                  body: "The connection uses the official Meta API with exactly three permissions, and your Instagram password is never typed in.",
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

        {/* ── ManyChat ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">ManyChat</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                ManyChat: the flow builder, billed <em>per contact</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  ManyChat is the biggest name in this niche, and an
                  official Meta Business Partner. It is a flow builder
                  across Instagram, WhatsApp, Messenger, TikTok, Telegram,
                  email and SMS, with AI replies, broadcasts and a shared
                  inbox. Its pricing, rebuilt on 2 March 2026, is billed
                  by Active Contacts — a real person you interact with in
                  a billing month — not by accounts. The figures below are
                  from manychat.com/pricing, checked 5 December 2026;
                  prices exclude tax.
                </p>
                <p>
                  The Free plan costs $0 and covers 25 Active Contacts a
                  month with at most 4 live automations and 2 channels.
                  Essential is $17 a month ($14 billed yearly) for 250
                  contacts, with $0.10 charged for each extra contact.
                  Pro is $39 a month ($29 billed yearly) for 2,500
                  contacts, with $0.05 per extra contact — and Pro is the
                  tier where comment-to-DM triggers, WhatsApp and AI
                  replies live. So the free plan cannot fire a DM from a
                  comment at all, and a post that performs well can push
                  a paid account past its contact allowance and add
                  overage fees to the invoice.
                </p>
                <p>
                  That is not a flaw in ManyChat so much as a different
                  shape: it is built for businesses running conversations
                  across many channels, and it charges for the audience
                  those conversations reach. If WhatsApp is part of your
                  funnel, ManyChat covers it and open-autoDM does not —
                  open-autoDM is Instagram only, and that alone settles
                  the choice for some people. The full head-to-head is on
                  the{" "}
                  <a href="/alternatives/manychat" className="font-medium text-foreground underline underline-offset-4">
                    ManyChat alternative page
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What to avoid ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Red flags</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What to avoid: bots that break Instagram&rsquo;s rules
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Not every tool calling itself a chatbot is playing by
                  the same rules. The patterns that get accounts
                  restricted are consistent: tools that ask for your
                  Instagram password, browser bots that log in pretending
                  to be you, bulk or mass DMing to people who never
                  interacted with you, and messages sent outside
                  Meta&rsquo;s windows. A legitimate chatbot sends the
                  public reply as a Private Reply within 7 days of the
                  comment, and the DM inside the 24-hour messaging window
                  — checked before every send.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    One more check before you pay for anything: search the
                    tool&rsquo;s pricing page for the free plan&rsquo;s
                    real limit. &ldquo;Free&rdquo; that covers 25 people
                    a month is a trial with a different name, and a free
                    plan that cannot fire the trigger you want is not a
                    free plan for your use case.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plans compared ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Comparison</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plans <em>compared</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The free plan is where most creators start, and where
                  the two tools differ most. ManyChat&rsquo;s figures are
                  from manychat.com/pricing, checked 5 December 2026.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Tool</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Free plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">What the free plan covers</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Comment trigger</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">First paid step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM</th>
                    <td className="px-5 py-4">₹0</td>
                    <td className="px-5 py-4">1,000 DMs/month, unlimited automations, 1 account</td>
                    <td className="px-5 py-4">Included on Free</td>
                    <td className="px-5 py-4">Starter ₹299/mo, unlimited DMs</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat</th>
                    <td className="px-5 py-4">$0</td>
                    <td className="px-5 py-4">25 Active Contacts/month, max 4 live automations, 2 channels</td>
                    <td className="px-5 py-4">Pro-only ($39/mo)</td>
                    <td className="px-5 py-4">Essential $17/mo, 250 contacts</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
            <p className="mt-5 text-sm text-muted-foreground">
              Read the table by the column that matters to you: if you
              want the comment trigger without paying, only one free plan
              here has it. If you want WhatsApp alongside Instagram, only
              one tool here has it at all.
            </p>
          </div>
        </section>

        {/* ── How to pick ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Decision</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to pick in <em>five minutes</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Check Meta approval first",
                  body: "Does the tool connect through Meta's official API with your own login? If it asks for your Instagram password, stop there.",
                },
                {
                  n: "02",
                  title: "Find the comment trigger's tier",
                  body: "Open the pricing page and check which plan includes comment-to-DM. If the trigger you want needs Pro, the free plan is not for you.",
                },
                {
                  n: "03",
                  title: "Read the free plan's real limit",
                  body: "State it in one sentence: 1,000 DMs a month, or 25 people a month. Then ask whether your last viral post would have fit inside it.",
                },
                {
                  n: "04",
                  title: "Work out the viral month",
                  body: "Take your best post's comment count and price it on each tool: per-contact overages climb fast, per-account pricing does not move.",
                },
                {
                  n: "05",
                  title: "Test it from a second account",
                  body: "Comment the keyword from another account and watch the reply and the DM arrive. If they land, the chatbot works — pick it and post.",
                },
                {
                  n: "06",
                  title: "Match the scope to the job",
                  body: "Instagram only? Pick the Instagram tool. WhatsApp and five channels? Pick the flow builder. Scope is the tiebreaker, not features.",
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
                If the checklist points to the Instagram-only tool, the
                free plan is ready now — no card, and the comment trigger
                works from the first automation. Full pricing, including
                Creator Studio and team seats, is on the{" "}
                <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                  pricing page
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
                Pick the chatbot that answers your comments <em>free</em>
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
