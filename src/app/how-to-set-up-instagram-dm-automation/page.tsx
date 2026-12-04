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
 * /how-to-set-up-instagram-dm-automation — SEO guide (2026-12-05,
 * programmatic SEO batch 1, Tier 1).
 * The full setup: what DM automation does and does not do, what you
 * need before you start, the three setup steps, and a live test.
 * Only shipped product facts: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers.
 */

const PAGE_TITLE = "How to Set Up Instagram DM Automation";
const PAGE_DESCRIPTION =
  "Learn how to set up Instagram DM automation in minutes: connect your account, pick a keyword, write the DM. No coding, Meta-approved, free plan available.";
const PAGE_PATH = "/how-to-set-up-instagram-dm-automation";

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
    q: "How long does it take to set up Instagram DM automation?",
    a: "About 10 minutes. Connect Instagram through open-autoDM's own Meta app, pick a post and a keyword, write the public reply and the DM, then test it from a second account. Nothing runs until you turn the automation on.",
  },
  {
    q: "Do I need a Business or Creator account?",
    a: "Yes. Instagram's messaging API — the official route every approved automation tool uses — is only available to Business and Creator accounts. A personal account cannot connect. Switching from personal to Creator in the Instagram app takes about a minute and is free.",
  },
  {
    q: "Is Instagram DM automation free to set up?",
    a: "Yes. The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month, with a 15-day free trial and no card asked upfront.",
  },
  {
    q: "Will automation get my account banned?",
    a: "Not when it runs through Meta's official API with Meta's rules: the public reply goes out as a Private Reply within 7 days of the comment, and the DM is sent inside the 24-hour messaging window, checked before every send. What gets accounts restricted is the opposite — tools that ask for your password or run browser bots pretending to be you.",
  },
  {
    q: "What happens when my 15-day trial ends?",
    a: "Your account auto-downgrades to the Free plan. Your settings and automations are kept, paid-only features are paused, and you are never charged without choosing a paid plan.",
  },
  {
    q: "Can I automate DMs on Reels and regular posts?",
    a: "Yes. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular photo or carousel post triggers the same automation. Only the DM-share trigger is Reel-specific.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Setup time", "About 10 minutes"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Instagram accounts", "1 on Free"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Connect Instagram",
    text: "Create a free open-autoDM account and connect your Instagram Business or Creator account through open-autoDM's own Meta app, approved by Meta for Instagram. You grant three permissions: basic profile access, managing messages and managing comments. Your Instagram password is never typed into open-autoDM.",
  },
  {
    name: "Pick the trigger keyword",
    text: "Choose one short word that is easy to type and hard to misspell, for example LINK for a guide or WAITLIST for what is coming next. Say the word out loud in the video and pin it in the caption so viewers know what to comment.",
  },
  {
    name: "Write the public reply and the DM",
    text: "Write two messages: the short public reply everyone sees, such as Sent, check your DMs, and the DM itself, which confirms what the commenter asked for and delivers the link. Keep the DM to two or three lines and ask one follow-up question.",
  },
  {
    name: "Test it with your own comment",
    text: "Comment the keyword on the post from a second Instagram account and watch the public reply and the DM arrive. If both land, the automation works. Turn it on and post.",
  },
];

export default function HowToSetUpInstagramDmAutomationPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Set Up Instagram DM Automation", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How to Set Up Instagram DM Automation</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Set Up Instagram DM Automation
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Setting up Instagram DM automation is three decisions and one
              test: connect your account, pick the word people comment, and
              write the DM that word sends. The whole thing takes about ten
              minutes, needs no coding, and runs through Meta&rsquo;s
              official API — the same route every approved tool uses. This
              guide walks through each step the way it actually works on
              open-autoDM, and says plainly what automation does not do.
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

        {/* ── What DM automation does ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What DM automation does (and does <em>not</em> do)
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  DM automation answers people who have already reached out
                  to you. Someone comments a keyword on your Reel or post,
                  and the tool replies to that comment publicly — so everyone
                  watching sees that commenting works — then sends the
                  commenter a private DM carrying your link, offer or next
                  step. Someone can also DM you the keyword directly and get
                  the same reply, and someone who shares your Reel can get a
                  DM through the share trigger. The loop runs whether you are
                  awake or not, and it keeps running for every comment after
                  the first.
                </p>
                <p>
                  What it does not do matters just as much. It does not DM
                  people who never interacted with you — there is no bulk or
                  mass DMing, and no auto-DM to new followers. It does not
                  reply to Story mentions automatically, and it does not
                  automate WhatsApp or TikTok DMs (TikTok in open-autoDM is
                  video posting only). If a tool promises any of those, it is
                  not playing by Meta&rsquo;s rules, and it is your account
                  that carries the risk.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What you need ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Before you start</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What you need <em>before</em> you start
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Three things, none of which costs anything. First, an
                  Instagram Business or Creator account — the messaging API
                  is only available to those two account types, and switching
                  from a personal account in the Instagram app takes about a
                  minute. Second, a post with a clear offer: a free guide, a
                  checklist, a template, a waitlist. The post is the trigger;
                  the keyword is the handle people grab. Third, the link or
                  file the DM will deliver — the guide itself, the signup
                  page, the discount code.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Business or Creator account",
                  body: "Required by Instagram's messaging API. Switching from personal is free and takes about a minute in the app.",
                },
                {
                  title: "One post with an offer",
                  body: "A Reel or regular post that already promises something specific — a guide, a checklist, a waitlist.",
                },
                {
                  title: "The thing the DM delivers",
                  body: "The link, file or signup page itself. Write the DM around it, not the other way round.",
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

        {/* ── The three steps ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The setup, in <em>three steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Step 1: connect Instagram",
                  body: "Create the free account and connect Instagram through open-autoDM's own Meta app, approved by Meta for Instagram. You grant exactly three permissions — basic profile access, managing messages and managing comments — and you sign in with your own Meta login. Your Instagram password is never typed into open-autoDM.",
                },
                {
                  n: "02",
                  title: "Step 2: pick your trigger keyword",
                  body: "Choose one short word, easy to type and hard to misspell. GUIDE for a guide, WAITLIST for what is coming next. Say it out loud in the video and pin it in the caption, so viewers know what to comment. One automation can watch a single post or every post — start with one post, so you can test it properly.",
                },
                {
                  n: "03",
                  title: "Step 3: write the DM",
                  body: "Write two messages: the public reply everyone sees (Sent, check your DMs) and the DM itself. Confirm what they asked for, deliver the link, and ask one follow-up question. Keep it to two or three lines — a DM that reads like a person, not a brochure.",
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
                For the mechanics of the comment trigger in detail, see{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>
                . The same three steps cover the other triggers too — a DM
                keyword trigger watches your inbox instead of a post, and the
                share trigger watches Reel shares.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Testing ──────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Testing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Testing it <em>live</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Never trust an automation you have not watched fire.
                  Comment the keyword on the post from a second Instagram
                  account and watch both messages arrive: the public reply
                  under your comment, and the DM with the link. If either is
                  missing, check the two usual causes — the automation is
                  still off, or the keyword in the comment does not match
                  the keyword you set. When both land, turn the automation
                  on and post.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The Free plan covers this test and the first real
                    campaign: 1,000 DMs a month and unlimited automations, no
                    card. The safety caps run on every plan — at most 180 DMs
                    per hour, the 24-hour messaging window checked before
                    every send, and one DM per person per automation per day.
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
                Ten minutes from now, your comments can answer <em>themselves</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your first keyword live. No card — the loop is free.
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
