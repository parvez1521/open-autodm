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
 * /auto-dm-for-creators — SEO page (2026-12-05, programmatic SEO
 * batch 1, Tier 1).
 * Auto DM for creators: the comment-to-DM workflow, freebie and
 * lead-magnet delivery on autopilot, giveaways without the manual
 * DM slog, and what the Free plan's 1,000 DMs a month covers.
 * Only shipped product facts: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299, Growth
 * ₹499, Pro ₹799, 15-day free trial on Starter only, no card,
 * auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers.
 */

const PAGE_TITLE = "Auto DM for Creators: Instagram Automation";
const PAGE_DESCRIPTION =
  "Auto DM for creators: turn Instagram comments into DMs automatically. Send links, freebies and replies while you create — free plan available.";
const PAGE_PATH = "/auto-dm-for-creators";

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
    q: "What is auto DM for creators?",
    a: "Auto DM is the loop behind “comment LINK and I will send you the guide.” A viewer comments a keyword on your Reel or post, the tool replies to that comment publicly, and then it sends the commenter a private DM with your link. On open-autoDM it runs through Meta's official API, and it is approved by Meta for Instagram.",
  },
  {
    q: "How much does auto DM cost for a creator?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Most creators start there. Paid plans start at Starter ₹299 a month, with a 15-day free trial and no card asked upfront.",
  },
  {
    q: "Does auto DM work on Reels and regular posts?",
    a: "Yes. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular photo or carousel post triggers the same automation. Only the DM-share trigger is Reel-specific.",
  },
  {
    q: "Can I send a different link for each post?",
    a: "Yes. Automations are unlimited on every plan, so each post can have its own automation with its own keyword and its own DM. A giveaway, a lead magnet, a waitlist and a product launch can each run their own loop.",
  },
  {
    q: "Will auto DM get my account restricted?",
    a: "Not when it runs through Meta's official API with Meta's rules: the public reply goes out as a Private Reply within 7 days of the comment, and the DM is sent inside the 24-hour messaging window, checked before every send. Tools that ask for your password or run browser bots are the ones that get accounts restricted.",
  },
  {
    q: "What happens at the 1,000 DM limit on Free?",
    a: "Sending pauses when the 1,000-DM monthly allowance is used, and resumes the next month — or immediately if you upgrade to a paid plan, where DMs are unlimited. Automations are never paused by the cap.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Instagram accounts", "1 on Free, up to 5 on Pro"],
  ["Works on", "Reels, photos and carousels"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

export default function AutoDmForCreatorsPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Auto DM for Creators", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">Auto DM for Creators</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Auto DM for Creators
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Every creator knows the moment: a Reel takes off, the comments
              fill with &ldquo;link please&rdquo;, and the inbox becomes a
              second job. Auto DM is the loop that answers those comments
              for you — a viewer comments a word, the tool replies publicly,
              and the link lands in their DM while you are already filming
              the next video. This page shows how creators use it, what it
              costs, and where its limits honestly are.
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
                href="/for-creators"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                See it for creators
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

        {/* ── Losing links ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The problem</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How creators lose <em>links in comments</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A link in a caption is not a link — Instagram does not
                  make caption text clickable. So the link lives in the
                  comments: &ldquo;link please&rdquo;, &ldquo;DM me&rdquo;,
                  &ldquo;where is the guide?&rdquo;. Every one of those
                  comments is a person asking for the thing you made, and
                  every one of them needs an answer. Answer them all by hand
                  and the inbox eats the day you were going to spend
                  creating. Answer none of them and the link never arrives —
                  the lead cools, the freebie never gets read, the sale
                  never happens.
                </p>
                <p>
                  Auto DM closes that gap at the point of asking. The viewer
                  comments, the tool answers, the link arrives — in moments,
                  at any hour, for every comment after the first. The creator
                  does the work once, when writing the DM, and the loop does
                  it a thousand times after.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The workflow ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The workflow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment &ldquo;LINK&rdquo; → DM: <em>the workflow</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  n: "01",
                  title: "Say the word",
                  body: "Say the keyword out loud in the video and pin it in the caption. LINK for a link, GUIDE for a guide. Viewers need to know what to comment.",
                },
                {
                  n: "02",
                  title: "They comment",
                  body: "A viewer comments the keyword on the Reel or post. It works on Reels, photos and carousels — comment-to-DM matches by post ID, with no media-type filter.",
                },
                {
                  n: "03",
                  title: "Public reply",
                  body: "The tool replies to the comment publicly — Sent, check your DMs — so everyone watching sees that commenting works. That reply is social proof for the next commenter.",
                },
                {
                  n: "04",
                  title: "DM with the link",
                  body: "The commenter gets a private DM carrying your link, inside the 24-hour messaging window. Two or three lines: confirm what they asked for, deliver the link, ask one follow-up question.",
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
                The mechanics — the Private Reply window, the 24-hour DM
                window and the safety caps — are on the{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  comment-to-DM feature page
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Freebies on autopilot ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Lead magnets</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Delivering freebies and lead magnets <em>on autopilot</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A lead magnet only works if it arrives. A checklist, a
                  template, a free lesson, a preset pack — the creator makes
                  it once, and every commenter should get it within moments
                  of asking. With auto DM, each post carries its own
                  automation with its own keyword and its own DM, because
                  automations are unlimited on every plan. The Reel about
                  the checklist sends the checklist; the Reel about the
                  template sends the template. Nobody gets the wrong file,
                  and nobody waits for the creator to wake up.
                </p>
                <p>
                  The same loop carries the follow-up. The DM can ask one
                  question after the link lands — the email for the full
                  guide, the city for the workshop, the size for the drop.
                  That question is optional, and on Free it draws on the
                  100-follow-up monthly allowance. The delivery itself is
                  the DM, and the DM is what the Free plan&rsquo;s 1,000 a
                  month covers. For the full mechanics of delivery, see{" "}
                  <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                    Instagram DM lead magnet delivery
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Giveaways ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Giveaways</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Giveaways without the <em>manual DM slog</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Giveaways are where the inbox breaks. A Reel that asks
                  people to comment to enter can pull hundreds of entries in
                  an hour, and every entry expects an answer — the entry
                  link, the rules, the confirmation. Answer them by hand and
                  the giveaway owns your weekend. Auto DM answers each entry
                  the same way, in moments: the public reply confirms the
                  entry where everyone can see it, and the DM carries the
                  entry link or the rules.
                </p>
                <p>
                  Two honest limits apply. First, the safety caps: at most
                  180 DMs per hour, so a sudden flood is spread out rather
                  than blasted at once, and one DM per person per automation
                  per day, so a repeat commenter does not get messaged twice.
                  Second, the Free plan&rsquo;s 1,000-DM monthly allowance —
                  a giveaway that pulls more than a thousand entries in a
                  month will pause sending until the next month, or until
                  you move to a paid plan, where DMs are unlimited.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The loop runs through Meta&rsquo;s official API on
                    open-autoDM&rsquo;s own Meta app, approved by Meta for
                    Instagram, with exactly three permissions and no password
                    ever typed into open-autoDM.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plan ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The Free plan</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan: what 1,000 DMs a <em>month covers</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations. For most creators that is the whole
                  first campaign: a Reel a week, a few dozen comments each,
                  the link delivered to every one of them. A Reel that goes
                  viral is a good day, not a bigger bill — until the 1,000
                  allowance is used, at which point sending pauses and
                  resumes the next month.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Starter ₹299: unlimited DMs",
                  body: "One account, unlimited DMs, 100 AI drafts and 500 follow-ups a month. Starts with a 15-day free trial, no card.",
                },
                {
                  title: "Growth ₹499: 3 accounts",
                  body: "Three Instagram accounts, unlimited DMs, 500 AI drafts and 2,500 follow-ups a month. For a creator with a second page or a first client.",
                },
                {
                  title: "Pro ₹799: 5 accounts",
                  body: "Five accounts, unlimited DMs, 2,000 AI drafts and 10,000 follow-ups a month, with 730-day retention.",
                },
              ].map((plan) => (
                <li key={plan.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{plan.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{plan.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Reveal className="mt-10 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                Full comparison on the{" "}
                <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                  pricing page
                </a>
                . When a trial ends, the account auto-downgrades to Free
                instead of charging you, and your settings and automations
                are kept.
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
                Create more. Reply <em>less.</em>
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
                  href="/for-creators"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See it for creators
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
