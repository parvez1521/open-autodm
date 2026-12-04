import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQJsonLd } from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /what-is-instagram-automation — SEO guide (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * What Instagram automation is in plain words, what it can and
 * must never do, Meta-approved vs grey-area tools, and where
 * OpenDM fits — including the Roman-Hindi "automation tool kya
 * hai" explanation this keyword asks for. This file is allowlisted
 * in tests/english-ui-sweep.test.ts for that section (same
 * precedent as /comment-dm-meaning in batch 1): the Hindi section
 * is article content, not product UI copy. Only shipped product
 * facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299 with a 15-day free trial,
 * no card, auto-downgrade to Free. No ratings, no testimonials,
 * no invented numbers. No competitor prices on this page.
 */

const PAGE_TITLE = "What Is Instagram Automation? (Simple Guide)";
const PAGE_DESCRIPTION =
  "What is Instagram automation, in plain words: tools that reply to comments and DMs for you. What is safe, what is not, and where OpenDM fits.";
const PAGE_PATH = "/what-is-instagram-automation";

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
    q: "What is Instagram automation?",
    a: "Software that replies to comments and DMs on your behalf when a person interacts first: a keyword comment triggers a public reply and a DM, a DM keyword triggers an inbox reply, a Reel share triggers a DM. It runs through Meta's official API — it never logs in as you.",
  },
  {
    q: "Automation tool kya hai?",
    a: "Automation tool ek aisa software hai jo aapke Instagram comments aur DMs ka jawab khud bhejta hai. Jaise koi comment mein LINK likhe, to tool turant DM bhej deta hai — aapko har baar manually reply nahi karna padta. Ye tool Meta ke official API se chalta hai, aapka password kabhi nahi mangta.",
  },
  {
    q: "Is Instagram automation safe for my account?",
    a: "Yes, when it runs through Meta's official API and only replies after the person interacts first, inside the 24-hour messaging window, at most 180 DMs an hour. It is not safe when a tool logs in as you from a browser, sends bulk DMs, or auto-DMs new followers — Meta does not allow any of those.",
  },
  {
    q: "What can Instagram automation not do?",
    a: "It cannot DM people who never interacted with you, send bulk or mass DMs, auto-DM new followers, reply to Story mentions automatically, or hold a real conversation on its own. The messages that go out are the ones you wrote and approved.",
  },
  {
    q: "How much does Instagram automation cost?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Do I need coding skills to use it?",
    a: "No. You pick a trigger, write the reply, and turn it on. The setup is three decisions — the post, the keyword, the DM — and about ten minutes the first time.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["In one line", "Replies you wrote, sent when a person interacts first"],
  ["Runs through", "Meta's official API — never your password"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Cost to start", "₹0, no card needed"],
];

export default function WhatIsInstagramAutomationPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "What Is Instagram Automation?", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">What Is Instagram Automation?</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              What Is Instagram Automation?
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Instagram automation is software that replies to comments
              and DMs for you — not a robot that takes over your account.
              You write the replies once. When a person interacts first,
              the reply goes out on its own, in seconds, at any hour.
              That is the whole idea, and this guide explains what it can
              do, what it must never do, and how to tell a safe tool from
              a risky one.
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
                href="/how-does-instagram-dm-automation-work"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How it works, step by step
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

        {/* ── The one-paragraph answer ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The answer</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The <em>one-paragraph</em> answer
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Instagram automation watches for a trigger — a keyword
                  comment, a DM with a word, a Reel share — matches it to
                  a reply you wrote, and sends that reply inside the
                  24-hour messaging window Meta allows. It does not invent
                  answers, it does not hold conversations on its own, and
                  it does not message people who never interacted with
                  you. The useful question is not how smart the tool is.
                  It is how fast the loop runs: comment, reply, DM, done
                  — in seconds, at any hour, for every comment after the
                  first.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What it can do ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What it does</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What Instagram automation <em>can do</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Reply to keyword comments",
                  body: "Someone comments LINK on your Reel, and the link arrives by DM. The public reply proves it works, in public.",
                },
                {
                  title: "Answer DM keywords",
                  body: "Someone messages you a word — PRICE, MENU, GUIDE — and the reply lands in the inbox at once.",
                },
                {
                  title: "DM Reel sharers",
                  body: "Someone shares your Reel, and the tool DMs them. Reel-specific, and best for freebies and waitlists.",
                },
                {
                  title: "Deliver lead magnets",
                  body: "Checklists, templates, free lessons — the file goes out by DM the moment the keyword is commented.",
                },
                {
                  title: "Run giveaways",
                  body: "Comment-to-enter, with the entry link by DM. No inbox backlog, no missed entries.",
                },
                {
                  title: "Cross-post to Facebook",
                  body: "Your video goes to your Facebook Page without re-uploading. Instagram and YouTube cross-posting is coming soon.",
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
            <p className="mt-10 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
              For the mechanic in detail, see{" "}
              <a href="/instagram-automation" className="font-medium text-foreground underline underline-offset-4">
                what Instagram automation covers
              </a>{" "}
              and{" "}
              <a href="/auto-dm" className="font-medium text-foreground underline underline-offset-4">
                how auto DM works
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── What it must never do ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Stay safe</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What it must <em>never</em> do
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The list is short and worth memorising. Never DM people
                  who never interacted with you. Never send bulk or mass
                  DMs. Never auto-DM new followers. Never reply to Story
                  mentions automatically. Never use a tool that asks for
                  your Instagram password or logs in as you from a browser.
                  Meta does not allow any of those, and it is your account
                  that carries the risk — not the tool that promised them.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The safe route is narrow on purpose: the DM goes out
                    only after the person interacts, inside the 24-hour
                    messaging window, at most 180 DMs an hour, and one DM
                    per person per automation per day. OpenDM enforces all
                    of it on every plan, including Free.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Meta-approved vs grey-area ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The dividing line</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Meta-approved vs <em>grey-area tools</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The dividing line is the API. A Meta-approved tool runs
                  through Meta&rsquo;s official API with its own approved
                  app, and it never touches your password. A grey-area tool
                  logs in as you from a browser, or pretends to be the
                  Instagram app itself. The first kind is what Meta built
                  the API for. The second kind is what gets accounts
                  flagged — and the flag lands on your account, not on the
                  tool.
                </p>
                <p>
                  Three checks before you pick any tool. First, Meta
                  approval: the tool must run through the official API
                  with its own approved app. Second, no password: if it
                  asks for your Instagram password, walk away. Third, the
                  trigger list: if it promises new-follower DMs, Story
                  auto-replies or bulk DMing, it is promising things Meta
                  does not allow.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── How OpenDM fits ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">OpenDM</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How OpenDM <em>fits in</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM is the narrow, safe kind: comment-to-DM with
                  keyword triggers, DM keyword triggers, and a Reel share
                  trigger, all through Meta&rsquo;s official API with its
                  own app approved by Meta for Instagram. The Free plan
                  costs ₹0, needs no card, connects one Instagram account
                  and covers 1,000 DMs a month with unlimited automations.
                  Paid plans start at Starter ₹299 a month with a 15-day
                  free trial, and the trial needs no card and never
                  auto-charges — it returns to Free on its own.
                </p>
                <p>
                  What OpenDM does not do is the same list as above, on
                  purpose: no DMs to people who never interacted, no bulk
                  DMing, no new-follower auto-DMs, no Story auto-replies,
                  no WhatsApp or TikTok DM automation. TikTok in OpenDM
                  is video posting only.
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
                  href="/pricing"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See pricing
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
                Try the safe kind, <em>free</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, pick a keyword, and let the comments answer themselves. No card — the Free plan covers 1,000 DMs a month.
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
