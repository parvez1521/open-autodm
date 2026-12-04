import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQJsonLd } from "next-seo";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /instagram-dm-automation-examples — SEO guide (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * Four real flows — lead magnet delivery, giveaway entries, waitlist
 * sign-ups, course and product sales — each with the post, the
 * trigger word, the public reply and the DM, plus a copy-paste
 * trigger-word list. Only shipped product facts: Free plan 1,000
 * DMs a month, 1 Instagram account, automations unlimited; Starter
 * ₹299 with a 15-day free trial, no card, auto-downgrade to Free.
 * No ratings, no testimonials, no invented numbers. No competitor
 * prices on this page.
 */

const PAGE_TITLE = "Instagram DM Automation Examples (Real Flows)";
const PAGE_DESCRIPTION =
  "Instagram DM automation examples that work: lead magnet delivery, giveaways, waitlists and course sales — each with the exact comment trigger to copy.";
const PAGE_PATH = "/instagram-dm-automation-examples";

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
    q: "What is an Instagram DM automation example?",
    a: "A complete flow: the post, the keyword someone comments, the public reply everyone sees, and the DM that follows. The examples on this page are flows any creator can copy — one trigger word, one reply, one DM.",
  },
  {
    q: "Do I need a different automation for each example?",
    a: "Yes — one automation per flow, per post. Each automation watches one post for one keyword and sends one DM. That separation is what keeps the right person getting the right file.",
  },
  {
    q: "What keyword should I use as the trigger?",
    a: "One short, obvious word that matches the offer: LINK for a link, GUIDE for a guide, PRICE for a price list, WAITLIST for a waitlist. Avoid clever words — the viewer has to guess nothing.",
  },
  {
    q: "How many DMs can the free plan send?",
    a: "The Free plan covers 1,000 DMs a month with unlimited automations, on one Instagram account. Paid plans have unlimited DMs — Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Can I automate DMs to new followers with these flows?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with you. Every flow on this page starts with the person commenting or DMing first.",
  },
  {
    q: "What happens if someone comments the wrong word?",
    a: "Nothing. The automation only fires on the exact keyword you set, so a wrong word is just a comment. That is also why the keyword belongs in the caption and on screen — people cannot trigger what they cannot see.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["What a flow is", "Post + keyword + public reply + DM"],
  ["Automations", "One per flow, per post — unlimited on every plan"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Trigger words", "One short word, matching the offer"],
  ["Safety cap", "180 DMs an hour, 24-hour window checked"],
  ["Cost to start", "₹0, no card needed"],
];

const EXAMPLES: {
  n: string;
  title: string;
  body: string;
  post: string;
  trigger: string;
  reply: string;
  dm: string;
}[] = [
  {
    n: "01",
    title: "Lead magnet delivery",
    body: "A creator posts a Reel about the three mistakes beginners make, and offers the full checklist in the comments. The comment is the order; the DM is the delivery.",
    post: "A Reel teaching one useful thing, ending with the offer on screen.",
    trigger: "CHECKLIST",
    reply: "Check your DMs — the checklist is on its way.",
    dm: "Here is the checklist from the Reel — the three mistakes and how to fix each one. Which one are you fixing first?",
  },
  {
    n: "02",
    title: "Giveaway entries",
    body: "A brand runs a giveaway on a product Reel. Commenting enters the draw, and the DM carries the entry link and the rules — no inbox backlog, no missed entries.",
    post: "A product Reel with the prize, the deadline and the entry word on screen.",
    trigger: "WIN",
    reply: "You are in — check your DMs for the entry link.",
    dm: "You are entered. Here is your entry link and the rules — the draw closes Friday, and the winner is announced here first.",
  },
  {
    n: "03",
    title: "Waitlist sign-ups",
    body: "A course creator opens a waitlist before launch. The Reel explains what is coming; the comment puts the viewer on the list, and the DM carries the sign-up link.",
    post: "A launch teaser Reel: what is coming, when, and the waitlist word.",
    trigger: "WAITLIST",
    reply: "You are on the list — check your DMs.",
    dm: "Here is the waitlist link. Join it and you get early access and the launch price when doors open.",
  },
  {
    n: "04",
    title: "Course and product sales",
    body: "A store posts a Reel of the product in use. Viewers who want the price comment one word, and the DM sends the product link — the comment never becomes a sales thread.",
    post: "A Reel showing the product in use, with the price word on screen.",
    trigger: "PRICE",
    reply: "Sent — check your DMs for the link.",
    dm: "Here is the product from the Reel, with the price and sizes in stock. Want me to hold your size?",
  },
];

const TRIGGERS: { word: string; use: string }[] = [
  { word: "LINK", use: "Any link — a guide, a video, a page." },
  { word: "GUIDE", use: "A free guide or lesson." },
  { word: "PRICE", use: "A price list or a product link." },
  { word: "MENU", use: "A menu, catalogue or price list." },
  { word: "WAITLIST", use: "A launch or drop waitlist." },
  { word: "JOIN", use: "A community, challenge or cohort." },
  { word: "FREE", use: "A freebie — a file, a plan, a template." },
  { word: "CHECKLIST", use: "A one-page checklist." },
  { word: "DISCOUNT", use: "A discount code." },
  { word: "CALL", use: "Booking a call or a visit." },
];

export default function InstagramDmAutomationExamplesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Automation Examples", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">Instagram DM Automation Examples</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation Examples
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A flow is four parts: the post, the keyword someone
              comments, the public reply everyone sees, and the DM that
              follows. These four examples are complete flows you can
              copy — lead magnets, giveaways, waitlists and sales — each
              with the exact trigger word to use.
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

        {/* ── How to read these examples ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Read first</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to read <em>these examples</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Each example lists the same four parts. The post is what
                  the viewer watches. The trigger is the one word they
                  comment. The public reply is the short line everyone
                  sees under the comment — it proves the system works, in
                  public. The DM is the message that follows: confirm what
                  was asked for, deliver the link, ask one follow-up
                  question. Copy the shape, change the words to your own.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One flow, one post",
                  body: "Each automation watches one post for one keyword. That separation keeps the right person getting the right file.",
                },
                {
                  title: "The keyword is the offer",
                  body: "The word matches what is offered — LINK for a link, PRICE for a price. Nobody has to guess.",
                },
                {
                  title: "The DM is three lines",
                  body: "Confirm, deliver, one follow-up question. Longer DMs read like a brochure and get ignored.",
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

        {/* ── The four flows ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flows</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four flows that <em>work</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 space-y-px overflow-hidden rounded-xl border border-border bg-border">
              {EXAMPLES.map((ex) => (
                <div key={ex.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{ex.n}</p>
                  <h3 className="mt-3 font-heading text-xl font-semibold">{ex.title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{ex.body}</p>
                  <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">The post</dt>
                      <dd className="mt-2 text-sm leading-relaxed">{ex.post}</dd>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Trigger word</dt>
                      <dd className="mt-2 text-sm font-semibold leading-relaxed">{ex.trigger}</dd>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Public reply</dt>
                      <dd className="mt-2 text-sm leading-relaxed">&ldquo;{ex.reply}&rdquo;</dd>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">The DM</dt>
                      <dd className="mt-2 text-sm leading-relaxed">&ldquo;{ex.dm}&rdquo;</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Trigger words ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Copy-paste</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Trigger words <em>that work</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
                One short, obvious word per offer. Avoid clever words —
                the viewer has to guess nothing. Put the word in the
                caption and on screen, so people cannot miss it.
              </p>
            </Reveal>
            <dl className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {TRIGGERS.map((term) => (
                <div key={term.word} className="bg-card p-5">
                  <dt className="text-sm font-semibold">{term.word}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{term.use}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="/instagram-dm-lead-magnet-delivery"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Lead magnet delivery
              </a>
              <a
                href="/templates"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                More templates
              </a>
            </div>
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
                Copy a flow, <em>post it tonight</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Pick the example closest to your offer, change the words to your own, and turn it on. The Free plan covers 1,000 DMs a month, no card needed.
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
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:opacity-90"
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
