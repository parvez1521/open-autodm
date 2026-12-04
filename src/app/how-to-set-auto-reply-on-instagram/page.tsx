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
 * /how-to-set-auto-reply-on-instagram — SEO guide (2026-12-05,
 * programmatic SEO batch 2, Tier 1).
 * DM inbox auto-reply: someone DMs you a keyword and gets the
 * reply at once. Distinct from /auto-reply-instagram-comments,
 * which is about replying to comments — this page is about replies
 * inside the DM inbox, via DM keyword triggers. Only shipped
 * product facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299 with a 15-day free trial, no
 * card, auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers.
 */

const PAGE_TITLE = "How to Set Auto Reply on Instagram DMs";
const PAGE_DESCRIPTION =
  "How to set auto reply on Instagram DMs: write your reply once, and it goes out automatically. Setup takes minutes — Meta-approved, free plan available.";
const PAGE_PATH = "/how-to-set-auto-reply-on-instagram";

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
    q: "What is an auto reply on Instagram DMs?",
    a: "A reply you write once that goes out on its own when someone DMs you a keyword — PRICE gets the price list, MENU gets the menu, TIMING gets the hours. It runs through Meta's official API and only replies to people who message you first.",
  },
  {
    q: "Is DM auto-reply different from comment auto-reply?",
    a: "Yes. Comment auto-reply starts in public: someone comments a keyword on your post, the tool replies under the comment and sends a DM. DM auto-reply starts in private: someone messages you the word, and the reply lands in the inbox at once. Most pages need both, and they share the same writing rules.",
  },
  {
    q: "How much does it cost?",
    a: "Nothing to start. OpenDM's Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Paid plans start at Starter ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Will the auto-reply sound like a bot?",
    a: "Only if you write it like one. Two or three lines in your own words, confirming what they asked for and delivering the link, with one follow-up question. Read it out loud — if it sounds like a brochure, shorten it until it sounds like you.",
  },
  {
    q: "Is auto-reply safe for my account?",
    a: "Yes, when it runs through Meta's official API: the reply goes out only after the person messages you, inside the 24-hour messaging window, at most 180 DMs an hour, and one DM per person per automation per day. Tools that ask for your password or run browser bots are the ones that get accounts restricted.",
  },
  {
    q: "Can I auto-reply to every DM, even without a keyword?",
    a: "No — and that is by design. A reply needs a trigger: the person DMs you a keyword, comments a keyword, or shares your Reel. There is no auto-reply to every incoming DM, no auto-DM to new followers, and no bulk DMing. If a tool promises those, it is not playing by Meta's rules.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["What it is", "A written-once reply to a DM keyword"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const HOW_TO_STEPS: { name: string; text: string }[] = [
  {
    name: "Pick the repeated question",
    text: "Open your inbox and find the question you answer every day — a price, a menu, a timing, a location. That repeated reply is your first auto-reply. One trigger, one message, one job.",
  },
  {
    name: "Write the reply once",
    text: "Two or three lines in your own words: confirm what they asked for, deliver the link, and ask one follow-up question. Keep it specific — a price question gets the price list, not a sales pitch.",
  },
  {
    name: "Set the keyword and test it",
    text: "In open-autoDM, create a DM keyword trigger with your word and your reply, turn it on, then DM the keyword to the page from a second account. When the reply arrives, the auto-reply is live.",
  },
];

export default function HowToSetAutoReplyOnInstagramPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "How to Set Auto Reply on Instagram DMs", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">How to Set Auto Reply on Instagram DMs</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Set Auto Reply on Instagram DMs
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              An auto reply on Instagram DMs is a reply you write once
              that goes out on its own — when someone DMs you the
              keyword. It clears the questions your inbox gets every day,
              and it takes about ten minutes to set up. This guide covers
              the writing, the setup, and the mistakes to avoid.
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
                href="/auto-reply-instagram-comments"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Comment auto-reply, explained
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

        {/* ── Auto-reply vs manual replies ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Auto-reply <em>vs</em> manual replies
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Manual replies are the default: every DM waits for you,
                  and the inbox becomes a queue you clear by hand. An
                  auto-reply covers the repeated 80 percent — the price,
                  the menu, the hours, the link — so you have time for the
                  human 20 percent: the negotiation, the complaint, the
                  custom question. The automation does not replace you. It
                  gives the repeated questions an instant answer and hands
                  you back the rest.
                </p>
                <p>
                  The line is simple. A repeated, factual question gets an
                  auto-reply. Anything that needs judgement stays manual.
                  If the reply needs a custom quote or a decision only you
                  can make, say so in the auto-reply itself and point to
                  when you answer.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Writing a good auto-reply ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Writing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Writing a good auto-reply <em>message</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A good auto-reply is two or three lines in your own
                  words. Confirm what they asked for, deliver the link, and
                  ask one follow-up question. A price question gets the
                  price list link, not a sales pitch. A location question
                  gets the address and the hours. Read the reply out loud —
                  if it sounds like a brochure, shorten it until it sounds
                  like you.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "PRICE → the price list",
                  body: "Here is the price list — the starter pack is on page 1. Want me to hold a slot for this week?",
                },
                {
                  title: "MENU → the menu",
                  body: "Today's menu is here — the special is at the top. Book a table from the same link.",
                },
                {
                  title: "TIMING → the hours",
                  body: "We are open 10 to 9, all days. The quietest time to visit is before noon.",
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

        {/* ── Setting it up ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting it up in <em>open-autoDM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The setup is a DM keyword trigger: the person messages
                  you a word, and the tool sends the reply. Three
                  decisions, about ten minutes the first time.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Pick the repeated question",
                  body: "Open your inbox and find the question you answer every day — a price, a menu, a timing, a location. That repeated reply is your first auto-reply. One trigger, one message, one job.",
                },
                {
                  n: "02",
                  title: "Write the reply once",
                  body: "Two or three lines in your own words: confirm what they asked for, deliver the link, and ask one follow-up question. Keep it specific — a price question gets the price list, not a sales pitch.",
                },
                {
                  n: "03",
                  title: "Set the keyword and test it",
                  body: "In open-autoDM, create a DM keyword trigger with your word and your reply, turn it on, then DM the keyword to the page from a second account. When the reply arrives, the auto-reply is live.",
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
                For the public side of the same idea — replying to
                comments — see{" "}
                <a href="/auto-reply-instagram-comments" className="font-medium text-foreground underline underline-offset-4">
                  auto reply Instagram comments
                </a>
                . The two triggers share the same writing rules, and most
                pages need both.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Testing ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Testing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Testing before you go <em>live</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Never trust an auto-reply you have not watched fire. DM
                  the keyword to the page from a second account and watch
                  the reply arrive. Then try a word that is not a keyword —
                  nothing should come back. If the reply lands for the right
                  word and stays silent for the wrong one, the trigger is
                  set correctly. Then tell your audience the word exists:
                  pin it in your bio, say it in a Story, put it in the
                  caption. An auto-reply nobody knows about answers
                  nobody.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Common mistakes ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Mistakes</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Common <em>mistakes</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The first mistake is one reply for everything — a single
                  generic message for every keyword. It reads like a bot
                  because it is one. The second is a keyword nobody can
                  spell: a long phrase, a word with two spellings, a word
                  in a language your audience does not type. Keep keywords
                  short, common, and easy to type. The third is never
                  checking: set the trigger, test it once, and then forget
                  it for a month. Read the replies it sends once a week.
                  If the same follow-up question keeps coming back, the
                  reply is missing something — add it.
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
                Write it once, and the inbox answers <em>itself</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, set your first keyword, and give the repeated questions an instant answer. No card — the Free plan covers 1,000 DMs a month.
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
