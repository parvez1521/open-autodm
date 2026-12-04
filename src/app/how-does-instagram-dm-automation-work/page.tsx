import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
} from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /how-does-instagram-dm-automation-work — SEO explainer (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * How the loop works end to end: trigger, match, window check,
 * send. Meta's official API vs bots, safety, and one real example.
 * Only shipped product facts: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers.
 */

const PAGE_TITLE = "How Does Instagram DM Automation Work?";
const PAGE_DESCRIPTION =
  "How does Instagram DM automation work? A comment triggers an automatic DM through Meta's official API — explained simply, with examples and a free plan.";
const PAGE_PATH = "/how-does-instagram-dm-automation-work";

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
    q: "How does Instagram DM automation work in simple terms?",
    a: "Someone interacts first — a keyword comment, a DM with a word, or a Reel share. Instagram tells the tool through Meta's official API, the tool matches the interaction to your automation, checks the 24-hour messaging window, and sends the DM you wrote. The whole loop takes seconds.",
  },
  {
    q: "Does the tool need my Instagram password?",
    a: "No. OpenDM connects through open-autoDM's own Meta app, approved by Meta for Instagram, and you sign in with your own Meta login. You grant three permissions: basic profile access, managing messages and managing comments. Your Instagram password is never typed into open-autoDM.",
  },
  {
    q: "Is Instagram DM automation safe for my account?",
    a: "Yes, when it runs through Meta's official API: the DM goes out only after the person interacts, inside the 24-hour messaging window, at most 180 DMs an hour, and one DM per person per automation per day. Tools that ask for your password or run browser bots pretending to be you are the ones that get accounts restricted.",
  },
  {
    q: "What happens if someone comments twice?",
    a: "They get one DM per automation per day. The second comment the same day does not trigger a second DM from the same automation, so one enthusiastic commenter cannot flood their own inbox — or yours.",
  },
  {
    q: "How much does it cost?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Can it automate WhatsApp or TikTok DMs too?",
    a: "No. OpenDM automates Instagram DMs only. WhatsApp needs a separate tool, and TikTok has no public API for sending DMs to commenters — in open-autoDM, TikTok is video posting only.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Trigger", "Keyword comment, DM keyword, or Reel share"],
  ["Route", "Meta's official API — no password, no bots"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Cost to start", "₹0, no card needed"],
];

export default function HowDoesInstagramDmAutomationWorkPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How Does Instagram DM Automation Work?", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How Does Instagram DM Automation Work?</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How Does Instagram DM Automation Work?
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A viewer comments a word, and a DM arrives seconds later.
              Nothing magical happens in between — Instagram tells the
              tool through Meta&rsquo;s official API, the tool matches
              the comment to your automation, checks the messaging window,
              and sends the DM you wrote. This page walks the whole loop,
              step by step.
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
                href="/instagram-dm-automation"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Instagram DM automation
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

        {/* ── The 10-second version ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The short version</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The 10-second <em>version</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  You set a keyword and a DM once. A viewer comments the
                  keyword on your post. Instagram notifies open-autoDM,
                  which replies to the comment publicly so everyone sees
                  commenting works, then sends the viewer your DM with the
                  link. That is the whole loop: trigger, match, reply, DM.
                  It runs whether you are awake or not, and it keeps
                  running for every comment after the first.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The trigger ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Step 1 — the trigger</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The trigger: comment, <em>keyword</em> or share
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Everything starts with the other person doing something
                  first. That is the rule Meta enforces, and it is what
                  separates automation from spam. There are three triggers,
                  and they all respect it.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Comment trigger",
                  body: "Someone comments your keyword on a Reel or a regular post. Comment-to-DM matches by post ID with no media-type filter, so photos and carousels work the same as Reels.",
                },
                {
                  title: "DM keyword trigger",
                  body: "Someone DMs you a word directly — PRICE, MENU, GUIDE — and gets the reply at once. Best for the questions your inbox gets every day.",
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

        {/* ── The DM ──────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Step 2 — the message</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The DM: <em>what gets sent</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Before anything is sent, the tool runs its checks. The
                  DM must go out inside the 24-hour messaging window — the
                  window Meta gives you after a person interacts. The tool
                  checks the window before every send, caps the rate at 180
                  DMs an hour, and sends at most one DM per person per
                  automation per day, so one enthusiastic commenter cannot
                  flood their own inbox. Only then does the DM go out: the
                  two or three lines you wrote, confirming what they asked
                  for, delivering the link, and asking one follow-up
                  question.
                </p>
                <p>
                  The public reply goes out first, as a Private Reply
                  within 7 days of the comment. It is one line — Sent,
                  check your DMs — and it does two jobs: it tells the
                  commenter where the link went, and it shows everyone else
                  watching that commenting works.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Official API vs bots ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The route</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Meta&rsquo;s official API <em>vs</em> bots
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  There are two ways a tool can automate Instagram, and
                  only one of them is allowed. The official route runs
                  through Meta&rsquo;s messaging API: Instagram itself
                  delivers the comment to the tool, and the tool sends the
                  DM back through the same API, with Meta&rsquo;s rules
                  enforced at every step. OpenDM uses this route, through
                  its own Meta app, approved by Meta for Instagram.
                </p>
                <p>
                  The other route is a bot: software that logs into
                  Instagram as you, usually by asking for your password,
                  and clicks around pretending to be you. Instagram detects
                  it — the login pattern, the speed, the device — and
                  restricts the account. Any tool that asks for your
                  Instagram password, promises bulk DMing, auto-DM to new
                  followers, or Story auto-replies is running the second
                  route, and it is your account that carries the risk.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Is it safe ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Is it <em>safe</em> for your account?
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Yes, on the official route, for the same reason a
                  scheduled post is safe: Instagram itself delivers the
                  event and the reply, and the tool stays inside the limits
                  Meta sets. The caps are the proof — 180 DMs an hour, the
                  24-hour window, one DM per person per automation per day.
                  A tool with no caps is a tool with no guardrails.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The Free plan runs the same safe route as every paid
                    plan: 1,000 DMs a month, unlimited automations, no
                    card. The only difference on paid plans is volume —
                    unlimited DMs from Starter ₹299 a month.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── A real example ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">End to end</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                A real example, <em>end to end</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A creator posts a Reel about a free checklist and pins
                  the word CHECKLIST in the caption. A viewer comments
                  CHECKLIST at 9:04 pm. Instagram notifies open-autoDM,
                  which matches the comment to the automation, replies
                  publicly — Sent, check your DMs — and sends the DM with
                  the checklist link, asking one question: want the
                  template version too? The viewer replies yes, and the
                  creator answers the next morning. One comment, one DM,
                  one conversation — and the same loop runs for the next
                  hundred comments without the creator touching the inbox.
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
                Now you know how the loop <em>works</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, set one keyword, and watch the first DM arrive. No card — the Free plan covers 1,000 DMs a month.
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
