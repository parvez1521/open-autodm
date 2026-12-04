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
 * /features/keyword-dm-triggers — SEO feature page (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * The DM keyword trigger: what it is, how it differs from
 * comment-to-DM, setup, the best trigger words, and lead magnets
 * via keyword DMs. Only shipped product facts: Free plan 1,000 DMs
 * a month, 1 Instagram account, automations unlimited; Starter
 * ₹299 with a 15-day free trial, no card, auto-downgrade to Free.
 * No ratings, no testimonials, no invented numbers.
 */

const PAGE_TITLE = "Instagram DM Keyword Triggers That Reply";
const PAGE_DESCRIPTION =
  "Set up Instagram DM keyword triggers: when someone DMs a word, they get your reply instantly. Lead magnets, links and answers — on autopilot.";
const PAGE_PATH = "/features/keyword-dm-triggers";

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
    q: "What is a DM keyword trigger?",
    a: "A rule you set once: when someone DMs you a specific word, they get the reply you wrote, instantly. PRICE gets the price list, MENU gets the menu, GUIDE gets the guide. It runs through Meta's official API and only replies to people who message you first.",
  },
  {
    q: "How is it different from comment-to-DM?",
    a: "Comment-to-DM starts in public: someone comments a keyword on your post, the tool replies under the comment and sends a DM. A DM keyword trigger starts in private: someone messages you the word, and the reply lands in the inbox at once. One turns comments into conversations; the other clears the inbox queue.",
  },
  {
    q: "How much does it cost?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations — DM keyword triggers included. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "What makes a good trigger word?",
    a: "Short, common, and easy to type. One word beats a phrase, and a word your audience already types beats a clever one. LINK, PRICE, MENU, GUIDE, WAITLIST. Avoid words with two spellings or words in a language your audience does not type.",
  },
  {
    q: "Can one keyword send different replies?",
    a: "One trigger sends one reply, so give each job its own word: GUIDE for the guide, TEMPLATE for the template, WAITLIST for the waitlist. That also tells you which offer pulls best — count the DMs per keyword.",
  },
  {
    q: "Is it safe for my account?",
    a: "Yes, when it runs through Meta's official API: the reply goes out only after the person messages you, inside the 24-hour messaging window, at most 180 DMs an hour, and one DM per person per automation per day. Tools that ask for your password or run browser bots are the ones that get accounts restricted.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["What it is", "A written-once reply to a DM keyword"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Best words", "LINK, PRICE, MENU, GUIDE, WAITLIST"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

export default function KeywordDmTriggersPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Features", item: `${SITE_URL}/features/comment-to-dm` },
          { name: "Instagram DM Keyword Triggers", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram auto DM tool: a keyword DM gets an instant reply. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <a href="/features/comment-to-dm" className="transition-colors hover:text-foreground">Features</a>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-foreground">Instagram DM Keyword Triggers</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Keyword Triggers
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A DM keyword trigger is a reply you write once that goes
              out on its own — when someone DMs you the word. PRICE gets
              the price list, GUIDE gets the guide, WAITLIST gets the
              signup link. No comment needed, no post involved, just the
              inbox answering itself.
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

        {/* ── What a DM keyword trigger is ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The feature</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What a DM keyword <em>trigger</em> is
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A trigger is a rule: when this word arrives, send this
                  reply. You set the word and the reply once, and the tool
                  watches your inbox for it. The person has to message you
                  first — the reply never goes out to someone who did not
                  ask — and it goes out inside the 24-hour messaging
                  window Meta allows, checked before every send. One
                  trigger, one job: the price question gets the price list,
                  the menu question gets the menu.
                </p>
                <p>
                  The difference from a saved reply is the trigger itself.
                  A saved reply still waits for you to tap it. A keyword
                  trigger fires on its own, at any hour, for every person
                  who sends the word. The inbox stops being a queue you
                  clear by hand and becomes a set of answers that run
                  themselves.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── How it differs from comment-to-DM ───────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The difference</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How it differs from <em>comment-to-DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment-to-DM starts in public: someone comments a
                  keyword on your Reel or post, the tool replies under the
                  comment so everyone watching sees it works, then sends
                  the DM. A DM keyword trigger starts in private: someone
                  messages you the word, and the reply lands in the inbox
                  at once. One turns comments into conversations; the other
                  clears the inbox queue.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {[
                {
                  title: "Comment trigger",
                  body: "Best for offers on posts: a guide, a price list, a waitlist. The public reply is the proof that commenting works, and the DM delivers what was asked for.",
                },
                {
                  title: "DM keyword trigger",
                  body: "Best for the questions your inbox gets daily: PRICE, MENU, TIMING. One trigger per repeated question, and the inbox stops being a queue you clear by hand.",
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
            <Reveal className="mt-10 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                Most pages need both. For the comment side in detail, see{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Setting one up ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting one up in <em>open-autoDM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Three decisions, about ten minutes the first time. Pick
                  the repeated question, write the reply once, set the
                  keyword — and test it from a second account before you
                  tell anyone the word exists.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Pick the repeated question",
                  body: "Open your inbox and find the question you answer every day — a price, a menu, a timing, a location. That repeated reply is your first trigger. One trigger, one message, one job.",
                },
                {
                  n: "02",
                  title: "Write the reply once",
                  body: "Two or three lines in your own words: confirm what they asked for, deliver the link, and ask one follow-up question. Read it out loud — if it sounds like a brochure, shorten it until it sounds like you.",
                },
                {
                  n: "03",
                  title: "Set the keyword and test it",
                  body: "In open-autoDM, create a DM keyword trigger with your word and your reply, turn it on, then DM the keyword to the page from a second account. When the reply arrives, the trigger is live.",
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

        {/* ── Best trigger words ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Words that work</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Best trigger words, <em>with examples</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A good trigger word is short, common, and easy to type.
                  One word beats a phrase, and a word your audience already
                  types beats a clever one. Avoid words with two spellings
                  or words in a language your audience does not type — a
                  trigger nobody can spell answers nobody.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "LINK",
                  body: "The all-rounder. Works for any guide, template or freebie — say it in the video and pin it in the caption.",
                },
                {
                  title: "PRICE",
                  body: "For anything with a cost. The reply carries the price list link and one follow-up question.",
                },
                {
                  title: "GUIDE",
                  body: "For lead magnets. The reply delivers the guide and asks whether they want the template version too.",
                },
                {
                  title: "MENU",
                  body: "For food and cafés. The reply carries today's menu and the booking link in one message.",
                },
                {
                  title: "WAITLIST",
                  body: "For what is coming next. The reply carries the signup link and the launch date.",
                },
                {
                  title: "TIMING",
                  body: "For hours and slots. The reply carries the hours and the quietest time to visit.",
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

        {/* ── Lead magnets via keyword DMs ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Lead magnets</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Lead magnets via <em>keyword DMs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The strongest use of a DM keyword trigger is lead magnet
                  delivery. A creator offers a free checklist in a Reel,
                  a viewer DMs CHECKLIST, and the reply carries the
                  download link at once — no comment needed, no waiting.
                  Give each magnet its own word — GUIDE for the guide,
                  TEMPLATE for the template — and the DM count per keyword
                  tells you which offer pulls best. For the delivery side
                  in detail, see{" "}
                  <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                    Instagram DM lead magnet delivery
                  </a>
                  .
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The safety numbers run on every plan: at most 180 DMs
                    an hour, the 24-hour messaging window checked before
                    every send, and one DM per person per automation per
                    day. The Free plan covers the test and the first real
                    campaign: 1,000 DMs a month and unlimited automations,
                    no card.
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
                  href="/auto-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  What auto DM covers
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
                One word in, the right reply <em>out</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, set your first keyword, and let the inbox answer itself. No card — the Free plan covers 1,000 DMs a month.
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
