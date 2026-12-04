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
 * /how-to-set-up-comment-to-dm — SEO guide (2026-12-05,
 * programmatic SEO batch 1, Tier 1).
 * Comment-to-DM only: what it is, picking the post, choosing the
 * keyword, writing the DM, and testing it from a second account.
 * Only shipped product facts: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers.
 */

const PAGE_TITLE = "How to Set Up Comment to DM on Instagram";
const PAGE_DESCRIPTION =
  "How to set up comment to DM on Instagram: pick a post, choose a keyword, write the DM. Live in minutes — Meta-approved, free plan available.";
const PAGE_PATH = "/how-to-set-up-comment-to-dm";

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
    q: "What is comment to DM on Instagram?",
    a: "Comment to DM is the loop behind “comment LINK and I will send you the guide.” A viewer comments a keyword you chose on your Reel or post. The tool replies to that comment publicly, then sends the commenter a private DM carrying your link. On open-autoDM it runs through Meta's official API.",
  },
  {
    q: "How long does it take to set up comment to DM?",
    a: "About 10 minutes: pick the post, choose one keyword, write the public reply and the DM, then test it by commenting from a second account. The Free plan covers the setup and the first 1,000 DMs a month, no card needed.",
  },
  {
    q: "Does comment to DM work on regular posts, or only Reels?",
    a: "Both. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel, a photo or a carousel post triggers the same automation.",
  },
  {
    q: "What keyword should I use?",
    a: "One short word, easy to type and hard to misspell — GUIDE for a guide, LINK for a link, WAITLIST for what is coming next. Say it out loud in the video and pin it in the caption, so viewers know exactly what to comment.",
  },
  {
    q: "Do I need a Business or Creator account?",
    a: "Yes. Instagram's messaging API is only available to Business and Creator accounts. Switching from a personal account in the Instagram app takes about a minute and is free.",
  },
  {
    q: "Is comment to DM allowed by Instagram?",
    a: "Yes, when it runs through Meta's official API with Meta's rules: the public reply goes out as a Private Reply within 7 days of the comment, and the DM is sent inside the 24-hour messaging window, checked before every send. open-autoDM is approved by Meta for Instagram.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Setup time", "About 10 minutes"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Works on", "Reels, photos and carousels"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Pick the post",
    text: "Choose a Reel or a regular post that already promises something specific — a free guide, a checklist, a template, a waitlist. The post is the trigger. Start with one post so you can test the loop properly before you scale it to every post.",
  },
  {
    name: "Choose the keyword",
    text: "Pick one short word that is easy to type and hard to misspell, for example GUIDE for a guide or LINK for a link. Say the word out loud in the video and pin it in the caption so viewers know what to comment.",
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

export default function HowToSetUpCommentToDmPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Set Up Comment to DM on Instagram", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How to Set Up Comment to DM on Instagram</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Set Up Comment to DM on Instagram
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Comment to DM is the loop behind &ldquo;comment LINK and I
              will send you the guide.&rdquo; A viewer comments a word, the
              tool replies to that comment publicly, and then it sends the
              commenter a private DM with your link. Setting it up is four
              moves — pick the post, choose the keyword, write the DM, test
              it — and it takes about ten minutes. This guide does it the
              way it actually works on open-autoDM.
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

        {/* ── What comment-to-DM is ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What comment-to-DM <em>is</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment-to-DM turns a comment into a private conversation.
                  You choose a post and a keyword. When a viewer comments
                  that keyword, two things happen within moments: the tool
                  replies to the comment publicly — &ldquo;Sent, check your
                  DMs&rdquo; — so everyone watching sees that commenting
                  works, and it sends the commenter a DM carrying your link,
                  offer or next step. The loop runs for every comment after
                  the first, whether you are awake or not.
                </p>
                <p>
                  It works because it runs through Meta&rsquo;s official API,
                  on open-autoDM&rsquo;s own Meta app, approved by Meta for
                  Instagram. The public reply is a Private Reply, which Meta
                  allows within 7 days of the comment. The DM is sent inside
                  the 24-hour messaging window, checked before every send.
                  Nothing here asks for your Instagram password, and nothing
                  runs a browser bot pretending to be you.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Before you start ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Before you start</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Before you start: <em>what you need</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  An Instagram Business or Creator account — the messaging
                  API is only available to those two account types, and
                  switching from personal in the Instagram app takes about a
                  minute. A post with a clear offer — a free guide, a
                  checklist, a template, a waitlist. And the link the DM
                  will deliver. That is the whole list. The Free plan covers
                  the rest: one account, 1,000 DMs a month, unlimited
                  automations, no card.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The four steps ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The setup, in <em>four steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  n: "01",
                  title: "Step 1: pick the post",
                  body: "Choose a Reel or a regular post that already promises something specific. The post is the trigger. Start with one post, so you can test the loop properly — you can point the same automation at every post later.",
                },
                {
                  n: "02",
                  title: "Step 2: choose the keyword",
                  body: "One short word, easy to type and hard to misspell. GUIDE for a guide, LINK for a link, WAITLIST for what is coming next. Say it out loud in the video and pin it in the caption.",
                },
                {
                  n: "03",
                  title: "Step 3: write the DM",
                  body: "Two messages: the public reply everyone sees, and the DM itself. Confirm what they asked for, deliver the link, and ask one follow-up question. Two or three lines is enough — a DM that reads like a person, not a brochure.",
                },
                {
                  n: "04",
                  title: "Step 4: connect and turn it on",
                  body: "Connect Instagram through open-autoDM's Meta app — three permissions, no password typed into open-autoDM — then switch the automation on. Nothing runs until you turn it on.",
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
                The mechanics behind the trigger — the Private Reply window,
                the 24-hour DM window and the safety caps — are on the{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  comment-to-DM feature page
                </a>
                , and the same loop on every post is on{" "}
                <a href="/instagram-comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  Instagram comment to DM
                </a>
                .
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
                Testing it with your <em>own comment</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment the keyword on the post from a second Instagram
                  account and watch both messages arrive: the public reply
                  under your comment, and the DM with the link. If the
                  public reply lands but the DM does not, the 24-hour
                  messaging window is the usual cause — the tool checks it
                  before every send and never sends outside it. If nothing
                  arrives, the automation is probably still off, or the
                  keyword in the comment does not match the keyword you set.
                  When both land, the automation is live.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    Three safety caps run on every plan, Free included: at
                    most 180 DMs per hour, one DM per person per automation
                    per day, and a traffic guard that pauses sending when
                    volume spikes. They protect the account, not the billing.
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
                Your next post can answer its own <em>comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, pick a post and a keyword, and watch a real comment turn into a real DM. No card — the loop is free.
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
