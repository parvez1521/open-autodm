import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  HowToJsonLd,
} from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /how-to-use-instagram-chatbot — SEO guide (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * What an Instagram chatbot actually does, picking the right tool
 * (Meta approval first), the first flow, keyword replies and
 * comment triggers, and what chatbots should never do. Only shipped
 * product facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299 with a 15-day free trial, no
 * card, auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers. No competitor prices on this page.
 */

const PAGE_TITLE = "How to Use an Instagram Chatbot (2026 Guide)";
const PAGE_DESCRIPTION =
  "How to use an Instagram chatbot the right way: set up comment-to-DM, keyword replies and lead delivery with Meta approval — no coding needed.";
const PAGE_PATH = "/how-to-use-instagram-chatbot";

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
    q: "What is an Instagram chatbot?",
    a: "Software that replies in Instagram DMs on your behalf when a person interacts first: a keyword comment triggers a public reply and a DM, a DM keyword triggers an inbox reply, and a Reel share triggers a DM. It runs through Meta's official API — it is not a bot that logs in as you.",
  },
  {
    q: "Do I need coding skills to use one?",
    a: "No. You pick a trigger, write the reply, and turn it on. The setup is three decisions — the post, the keyword, the DM — and about ten minutes the first time. Nothing on open-autoDM needs code.",
  },
  {
    q: "How do I pick the right Instagram chatbot?",
    a: "Check three things in this order: Meta approval first — the tool must run through Meta's official API with its own approved app; the comment-to-DM trigger included on the free plan, not locked behind a paid tier; and billing per account rather than per person messaged, so one viral post does not multiply your bill.",
  },
  {
    q: "How much does it cost?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "What should a chatbot never do?",
    a: "Never DM people who never interacted with you, never send bulk or mass DMs, never auto-DM new followers, and never reply to Story mentions automatically — Meta does not allow any of those. And never use a tool that asks for your Instagram password or logs in as you from a browser.",
  },
  {
    q: "Can a chatbot automate WhatsApp or TikTok too?",
    a: "Not with OpenDM — it automates Instagram DMs only. WhatsApp needs a separate tool, and TikTok has no public API for sending DMs to commenters. In open-autoDM, TikTok is video posting only.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["What it is", "Replies in DMs when a person interacts first"],
  ["Coding needed", "None — pick a trigger, write the reply"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Cost to start", "₹0, no card needed"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Connect Instagram",
    text: "Create a free open-autoDM account and connect your Instagram Business or Creator account through open-autoDM's own Meta app, approved by Meta for Instagram. Your Instagram password is never typed into open-autoDM.",
  },
  {
    name: "Set up your first flow",
    text: "Pick one post and one keyword, for example LINK for a guide. Write the short public reply everyone sees and the DM itself: confirm what they asked for, deliver the link, and ask one follow-up question.",
  },
  {
    name: "Test it and turn it on",
    text: "Comment the keyword from a second Instagram account and watch the public reply and the DM arrive. When both land, the flow works — turn it on and post.",
  },
];

export default function HowToUseInstagramChatbotPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Use an Instagram Chatbot", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
      />
      <HowToJsonLd
        scriptId="howto-jsonld"
        name={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        totalTime="PT10M"
        step={HOW_TO_STEPS}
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
            <span className="text-foreground">How to Use an Instagram Chatbot</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Use an Instagram Chatbot
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              An Instagram chatbot is not a robot that takes over your
              account. It is a set of replies you write once that go out
              on their own when a person interacts first. This guide
              explains what one actually does, how to pick the right
              tool, and how to set up your first flow in about ten
              minutes — no coding needed.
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
                href="/instagram-automation"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                What Instagram automation covers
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

        {/* ── What a chatbot actually does ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What an Instagram chatbot <em>actually</em> does
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Strip away the marketing and a chatbot does three
                  things. It watches for a trigger — a keyword comment, a
                  DM with a word, a Reel share. It matches that trigger to
                  a reply you wrote. And it sends the reply inside the
                  24-hour messaging window Meta allows. That is all. It
                  does not invent answers, it does not hold conversations
                  on its own, and it does not message people who never
                  interacted with you. The messages that go out are the
                  ones you wrote and approved.
                </p>
                <p>
                  The useful question is not how smart the chatbot is. It
                  is how fast the loop runs: comment, reply, DM, done — in
                  seconds, at any hour, for every comment after the first.
                  A creator who posts a Reel at midnight gets the same
                  replies as one who posts at noon, without sitting in the
                  inbox.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Picking the right tool ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Choosing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Picking the right tool <em>(Meta approval matters)</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Check three things, in this order. First, Meta approval:
                  the tool must run through Meta&rsquo;s official API with
                  its own approved app, and it must never ask for your
                  Instagram password. Second, the comment-to-DM trigger
                  included on the free plan, not locked behind a paid
                  tier — it is the trigger most creators use first, and a
                  tool that charges for it is charging for the front door.
                  Third, billing per account rather than per person
                  messaged, so one viral post does not multiply your bill.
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
                  title: "Comment trigger on Free",
                  body: "The trigger most creators use first should work on the free plan. On open-autoDM it does, with 1,000 DMs a month.",
                },
                {
                  title: "Billed per account",
                  body: "One price per Instagram account, not per person messaged. A viral post should grow your list, not your invoice.",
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

        {/* ── Setting up your first flow ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting up your <em>first flow</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A flow is one trigger and one reply. Start with the
                  offer your audience already asks about — a guide, a
                  price list, a waitlist — and build the flow around it.
                  Three decisions, about ten minutes the first time.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Connect Instagram",
                  body: "Create the free account and connect your Instagram Business or Creator account through open-autoDM's own Meta app, approved by Meta for Instagram. Your Instagram password is never typed into open-autoDM.",
                },
                {
                  n: "02",
                  title: "Set up your first flow",
                  body: "Pick one post and one keyword, for example LINK for a guide. Write the short public reply everyone sees and the DM itself: confirm what they asked for, deliver the link, and ask one follow-up question.",
                },
                {
                  n: "03",
                  title: "Test it and turn it on",
                  body: "Comment the keyword from a second Instagram account and watch the public reply and the DM arrive. When both land, the flow works. Turn it on and post.",
                },
              ].map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Keyword replies and comment triggers ───────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The triggers</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Keyword replies and <em>comment triggers</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The two triggers cover the two places people reach you.
                  A comment trigger starts in public: someone comments a
                  keyword on your Reel or post, the tool replies under the
                  comment so everyone watching sees it works, then sends
                  the DM. A DM keyword trigger starts in private: someone
                  messages you a word, and the reply lands in the inbox at
                  once. One turns comments into conversations; the other
                  clears the inbox queue. Most pages need both, and they
                  share the same writing rules: two or three lines, your
                  own words, one follow-up question.
                </p>
                <p>
                  For the comment side in detail, see{" "}
                  <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                    how comment-to-DM works
                  </a>
                  . The share trigger is the third route: someone shares
                  your Reel, and the tool DMs them. Reel-specific, and
                  best for freebies and waitlists on videos that travel.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What chatbots should never do ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Stay safe</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What chatbots should <em>never</em> do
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
                Set up your first flow in <em>ten minutes</em>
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
