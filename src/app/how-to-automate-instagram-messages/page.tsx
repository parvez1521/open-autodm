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
 * /how-to-automate-instagram-messages — SEO guide (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * What automating Instagram messages really means, auto-replies
 * vs comment triggers, the first automation, writing DMs that do
 * not sound like bots, and measuring what worked. Only shipped
 * product facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299 with a 15-day free trial, no
 * card, auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers.
 */

const PAGE_TITLE = "How to Automate Instagram Messages (2026)";
const PAGE_DESCRIPTION =
  "How to automate Instagram messages without losing the human touch: auto-replies, comment triggers and DM flows that feel personal — free plan available.";
const PAGE_PATH = "/how-to-automate-instagram-messages";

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
    q: "What does it mean to automate Instagram messages?",
    a: "It means replies go out on their own when a person interacts first: a comment keyword triggers a public reply and a DM, a DM keyword triggers an inbox reply, and a Reel share triggers a DM. It does not mean messaging people who never interacted with you — there is no bulk DMing and no auto-DM to new followers.",
  },
  {
    q: "Will automated messages sound like a bot?",
    a: "Only if you write them like one. Short replies in your own words, two or three lines, one follow-up question, and no brochure language. The tools that sound robotic are the ones with long templated paragraphs; the ones that feel personal are the ones that confirm what the person asked for and deliver the link.",
  },
  {
    q: "How much does it cost to automate Instagram messages?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Is automating Instagram messages safe for my account?",
    a: "Yes, when it runs through Meta's official API: the DM goes out inside the 24-hour messaging window, at most 180 DMs an hour, and one DM per person per automation per day. What gets accounts restricted is the opposite — tools that ask for your password or run browser bots pretending to be you.",
  },
  {
    q: "Can I automate messages on WhatsApp and TikTok too?",
    a: "Not with OpenDM — it automates Instagram DMs only. WhatsApp needs a separate tool, and TikTok has no public API for sending DMs to commenters. In open-autoDM, TikTok is video posting only.",
  },
  {
    q: "How do I know if my automations are working?",
    a: "Watch two numbers: how many keyword comments arrive, and how many DMs get sent. If comments arrive but DMs do not, the automation is off or the keyword does not match. If DMs go out but nobody replies, the DM copy needs rewriting — shorter, more specific, one question.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["What it covers", "Comment triggers, DM keywords, share trigger"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Pick the one message you repeat most",
    text: "Look at your inbox and find the question you answer every day — a price, a link, a timing. That repeated reply is your first automation. One trigger, one message, one job.",
  },
  {
    name: "Write the reply the way you would say it",
    text: "Two or three lines in your own words: confirm what they asked for, deliver the link, and ask one follow-up question. Read it out loud — if it sounds like a brochure, shorten it until it sounds like you.",
  },
  {
    name: "Connect the trigger and test it live",
    text: "In open-autoDM, create the automation with your keyword and your reply, turn it on, then test it from a second account: comment the keyword on the post, or DM the keyword to the page. When both messages land, it is live.",
  },
];

export default function HowToAutomateInstagramMessagesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Automate Instagram Messages", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How to Automate Instagram Messages</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Automate Instagram Messages
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Automating Instagram messages means the replies you already
              write by hand start going out on their own — when a person
              interacts first. This guide explains what that covers, how
              the two main triggers differ, how to write DMs that still
              sound like you, and how to tell whether it is working.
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

        {/* ── What it really means ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What &ldquo;automating messages&rdquo; <em>really</em> means
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The phrase sounds bigger than it is. Nobody is handing
                  their whole inbox to a robot. Automating messages means
                  the replies you send twenty times a day — the price, the
                  link, the timing — are written once and sent on their own
                  when the right person asks. Everything else stays manual:
                  the negotiation, the complaint, the custom question. The
                  automation covers the repeated 80 percent so you have
                  time for the human 20 percent.
                </p>
                <p>
                  The boundary is fixed by Meta, not by the tool. A reply
                  goes out only after the person interacts — a comment, a
                  DM, a share — and only inside the 24-hour messaging
                  window. There is no bulk DMing, no auto-DM to new
                  followers, and no reply to Story mentions. If a tool
                  promises those, it is not playing by the rules, and it is
                  your account that carries the risk.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Auto-replies vs comment triggers ────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The two triggers</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Auto-replies <em>vs</em> comment triggers
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The two triggers look similar and do different jobs. A
                  comment trigger starts in public: someone comments a
                  keyword on your Reel or post, the tool replies under the
                  comment so everyone watching sees it works, then sends
                  the DM. An auto-reply starts in private: someone DMs you
                  a word, and the reply lands in the inbox at once. One
                  turns comments into conversations; the other clears the
                  inbox queue.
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
                  title: "DM auto-reply",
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
                Most pages need both, and they share the same writing
                rules. For the comment side in detail, see{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Setting up your first automation ────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting up your <em>first</em> automation
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Start with one repeated message, not five. Pick the
                  question your inbox gets every day, write the reply the
                  way you would say it, connect one trigger, and test it
                  from a second account. The first automation teaches you
                  the shape; the second one takes two minutes.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Pick the repeated message",
                  body: "Open your inbox and find the question you answer every day — a price, a link, a timing. That repeated reply is your first automation. One trigger, one message, one job.",
                },
                {
                  n: "02",
                  title: "Write it the way you say it",
                  body: "Two or three lines in your own words: confirm what they asked for, deliver the link, and ask one follow-up question. Read it out loud. If it sounds like a brochure, shorten it until it sounds like you.",
                },
                {
                  n: "03",
                  title: "Connect it and test it live",
                  body: "In open-autoDM, create the automation with your keyword and your reply, turn it on, then test it from a second account: comment the keyword on the post, or DM the keyword to the page. When both messages land, it is live.",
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

        {/* ── Writing DMs that do not sound like bots ─────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Writing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Writing DMs that do <em>not</em> sound like bots
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The difference between a DM that gets a reply and one
                  that gets ignored is rarely the offer. It is the shape.
                  Short beats long, specific beats generic, and one
                  question beats a paragraph. &ldquo;Here is the guide you
                  asked for — the checklist is on page 2. Want the template
                  version too?&rdquo; gets an answer. A five-line
                  introduction with three links does not.
                </p>
                <p>
                  Three habits keep the human touch. First, write in the
                  first person, the way you talk on camera. Second, deliver
                  the thing before the pitch — the link first, the offer
                  second. Third, end with one question, not a menu of
                  options. A DM is a conversation, and conversations have
                  one next step at a time.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Measuring what worked ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Measuring</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Measuring what <em>worked</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Two numbers tell you almost everything: how many keyword
                  comments arrive, and how many DMs get sent. If comments
                  arrive but DMs do not, the automation is off or the
                  keyword does not match — a setup problem. If DMs go out
                  but nobody replies, the DM copy needs rewriting — shorter,
                  more specific, one question. If both numbers climb and
                  replies come back, the loop is working, and the next step
                  is a second trigger, not a bigger tool.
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
                Write it once, and it answers <em>itself</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, automate your most repeated reply, and give the inbox back its evenings. No card — the Free plan covers 1,000 DMs a month.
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
