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
 * /how-to-send-automated-dms-on-instagram — SEO guide (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * The three legitimate ways to send automated DMs on Instagram,
 * the comment-to-DM setup, keyword replies, and what gets accounts
 * flagged. Only shipped product facts: Free plan 1,000 DMs a month,
 * 1 Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers. ManyChat figures are not
 * used on this page.
 */

const PAGE_TITLE = "How to Send Automated DMs on Instagram";
const PAGE_DESCRIPTION =
  "How to send automated DMs on Instagram the right way: comment triggers, keyword replies and lead delivery — Meta-approved, no spam, no bans.";
const PAGE_PATH = "/how-to-send-automated-dms-on-instagram";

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
    q: "Can you send automated DMs on Instagram?",
    a: "Yes, three ways, all through Meta's official API: a comment trigger sends a DM when someone comments a keyword, a DM keyword trigger replies when someone messages you the word, and a share trigger sends a DM when someone shares your Reel. What you cannot automate is cold outreach — there is no bulk DMing and no auto-DM to new followers.",
  },
  {
    q: "Is sending automated DMs against Instagram's rules?",
    a: "Not when the tool runs through Meta's official messaging API with Meta's rules: the DM goes out inside the 24-hour messaging window, and the public reply is sent as a Private Reply within 7 days of the comment. Tools that ask for your Instagram password or run browser bots pretending to be you are the ones that get accounts restricted.",
  },
  {
    q: "How many automated DMs can I send for free?",
    a: "On open-autoDM, the Free plan covers 1,000 DMs a month with unlimited automations and no card. Paid plans have unlimited DMs: Starter ₹299 a month, Growth ₹499 a month, Pro ₹799 a month. Every plan is capped for safety at 180 DMs an hour.",
  },
  {
    q: "Do automated DMs work on regular posts or only Reels?",
    a: "Both. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular photo or carousel post triggers the same automation. Only the DM-share trigger is Reel-specific.",
  },
  {
    q: "What should the automated DM say?",
    a: "Confirm what the person asked for, deliver the link, and ask one follow-up question — two or three lines at most. A DM that reads like a person gets replies; a DM that reads like a brochure gets ignored.",
  },
  {
    q: "Can I automate DMs on WhatsApp or TikTok the same way?",
    a: "No. OpenDM automates Instagram DMs only. WhatsApp automation needs a separate tool, and TikTok has no public API for sending DMs to commenters — in open-autoDM, TikTok is video posting only.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Legitimate ways", "Comment trigger, DM keyword, share trigger"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Pick the post and the keyword",
    text: "Choose the Reel or post that carries the offer and one short keyword for it, for example LINK for a guide or PRICE for a price list. Say the word in the video and pin it in the caption so viewers know what to comment.",
  },
  {
    name: "Write the public reply and the DM",
    text: "Write the short public reply everyone sees, such as Sent, check your DMs, and the DM itself: confirm what they asked for, deliver the link, and ask one follow-up question. Keep the DM to two or three lines.",
  },
  {
    name: "Turn the automation on and test it",
    text: "Create the automation in open-autoDM, turn it on, then comment the keyword from a second Instagram account. When the public reply and the DM both arrive, the automation is live.",
  },
];

export default function HowToSendAutomatedDmsOnInstagramPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Send Automated DMs on Instagram", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How to Send Automated DMs on Instagram</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Send Automated DMs on Instagram
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Sending automated DMs on Instagram is not one trick. It is
              three legitimate triggers, all running through Meta&rsquo;s
              official API: a comment keyword, a DM keyword, and a Reel
              share. This guide covers each one, the setup, and the lines
              you must not cross — because the wrong kind of automation is
              what gets accounts restricted.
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

        {/* ── The 3 legitimate ways ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The options</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The 3 legitimate ways to automate DMs
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Every automated DM on Instagram starts with the other
                  person doing something first. That is the rule Meta
                  enforces, and it is what separates automation from spam.
                  The three triggers below all respect it. Anything that
                  messages people who never interacted with you does not.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Comment trigger",
                  body: "Someone comments a keyword on your Reel or post, and the tool replies publicly and sends the DM. The most common route, and the one this guide sets up below.",
                },
                {
                  title: "DM keyword trigger",
                  body: "Someone DMs you a word — PRICE, MENU, GUIDE — and gets the reply instantly. Best for the questions your inbox gets every day.",
                },
                {
                  title: "Share trigger",
                  body: "Someone shares your Reel, and the tool DMs them. Reel-specific, and best for freebies and waitlists on videos that travel.",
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

        {/* ── Comment-to-DM, step by step ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment-to-DM, <em>step by step</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The comment trigger is where most creators start, because
                  it turns the busiest place on your page — the comments —
                  into the quietest one: your inbox, handled. The setup is
                  the same three decisions every time, and it takes about
                  ten minutes the first time and two minutes after that.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Pick the post and the keyword",
                  body: "Choose the Reel or post that carries the offer and one short keyword for it. LINK for a guide, PRICE for a price list, WAITLIST for what is coming next. Say the word out loud in the video and pin it in the caption, so viewers know what to comment.",
                },
                {
                  n: "02",
                  title: "Write the reply and the DM",
                  body: "Write two messages. The public reply everyone sees should be one line — Sent, check your DMs. The DM confirms what they asked for, delivers the link, and asks one follow-up question. Two or three lines, no more.",
                },
                {
                  n: "03",
                  title: "Turn it on and test it",
                  body: "Create the automation in open-autoDM and turn it on, then comment the keyword from a second Instagram account. When the public reply and the DM both arrive, the automation is live. If either is missing, the automation is still off or the keyword does not match.",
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
                For the mechanics of the trigger in detail, see{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>
                . The same pattern covers lead magnets, giveaways and
                waitlists — only the keyword and the link change.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Keyword replies in DMs ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Inbox replies</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Keyword replies <em>in DMs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The second trigger lives entirely inside the inbox. A
                  follower DMs you a word and gets the answer at once — no
                  post involved, no comment needed. It is the right tool
                  for the questions that arrive daily: PRICE, MENU, TIMING,
                  LOCATION. Set one trigger per repeated question, and the
                  inbox stops being a queue you clear by hand.
                </p>
                <p>
                  Keep the reply short and specific. A price question gets
                  the price list link, not a sales pitch. A location
                  question gets the address and the hours. If the reply
                  needs a human — a custom quote, a complaint — say so in
                  the message itself and point to when you answer.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What gets accounts flagged ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Stay safe</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What gets accounts <em>flagged</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Instagram restricts accounts that behave like bots, and
                  the patterns are consistent: DMing people who never
                  messaged you, sending the same message to hundreds of
                  accounts at once, and using tools that ask for your
                  Instagram password or log in as you from a browser. Any
                  tool promising bulk DMing, auto-DM to new followers, or
                  Story auto-replies is promising something Meta does not
                  allow — and it is your account that carries the risk, not
                  the tool.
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

        {/* ── Testing ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Testing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Testing your first <em>automation</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Never trust an automation you have not watched fire.
                  Comment the keyword from a second account and watch both
                  messages arrive: the public reply under your comment, and
                  the DM with the link. Then DM the keyword to the same
                  account and check that reply too. Two triggers, two
                  tests, five minutes — and after that, the inbox answers
                  itself.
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
                Your comments can answer <em>themselves</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, pick a keyword, and send your first automated DM today. No card — the Free plan covers 1,000 DMs a month.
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
