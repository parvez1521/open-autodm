import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQJsonLd } from "next-seo";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /lead-magnet-ideas-for-instagram — SEO guide (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * Ten lead magnet ideas with examples, matching the magnet to the
 * audience, delivering it by DM automatically, and measuring what
 * worked. Distinct from /instagram-dm-lead-magnet-delivery (the
 * delivery mechanic) — this page is the ideas list. Only shipped
 * product facts: Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299 with a 15-day free trial, no
 * card, auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers. No competitor prices on this page.
 */

const PAGE_TITLE = "Lead Magnet Ideas for Instagram (with Examples)";
const PAGE_DESCRIPTION =
  "Lead magnet ideas for Instagram that actually get comments: checklists, free lessons, templates and discount codes — plus how to deliver each one by DM.";
const PAGE_PATH = "/lead-magnet-ideas-for-instagram";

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
    q: "What is a lead magnet on Instagram?",
    a: "A free, useful thing you offer in exchange for a follow-up: a checklist, a template, a free lesson, a discount code. On Instagram the exchange usually happens in the comments — someone comments a keyword, and the magnet arrives by DM.",
  },
  {
    q: "What makes a good lead magnet for Instagram?",
    a: "Three things: it solves one small problem right now, it fits in a single file or link, and it is specific to the Reel it is offered on. A generic 'free guide' gets ignored; a checklist for the exact problem in the Reel gets comments.",
  },
  {
    q: "How do I deliver a lead magnet by DM automatically?",
    a: "Set up a comment-to-DM automation: pick the post, choose a keyword like GUIDE, and write the DM with the download link. When someone comments the keyword, the public reply confirms it and the DM delivers the file. OpenDM's Free plan covers 1,000 DMs a month.",
  },
  {
    q: "How many lead magnets should I offer?",
    a: "One per offer, not one per post. Start with one magnet for your main audience, run it for a month, and check which posts drive the most DMs. Add a second only when the first one is converting.",
  },
  {
    q: "Do lead magnets work on a small account?",
    a: "Yes — often better than on a large one, because the audience is closer and the comments are real. A 2,000-follower account with 40 comments on a Reel can collect more usable leads than a 200,000-follower account with 4,000 emoji comments.",
  },
  {
    q: "What should I not offer as a lead magnet?",
    a: "Nothing that needs a call, a form, or a week of waiting. If the person has to do homework before they get value, the magnet fails. Keep it instant: a file, a link, a code.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Best format", "One file or link, solving one small problem"],
  ["Delivery", "Comment a keyword, the magnet arrives by DM"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Cost to start", "₹0, no card needed"],
  ["First step", "One magnet for your main audience"],
];

const IDEAS: { title: string; body: string; trigger: string }[] = [
  {
    title: "The one-page checklist",
    body: "A single page that turns a Reel into a task list. A fitness creator offers a 7-day starter checklist; a home creator offers a pre-move checklist. Easy to make, easy to use, easy to share.",
    trigger: "CHECKLIST",
  },
  {
    title: "A free mini-lesson",
    body: "Ten minutes of teaching, free, as a video or a short document. A language teacher offers the first lesson of a course; a designer offers a colour-theory lesson. The lesson sells the course without a sales pitch.",
    trigger: "LESSON",
  },
  {
    title: "A template pack",
    body: "Three to five files your audience can reuse at once: caption templates, a budget sheet, a content calendar. Templates work because the value is obvious before the download.",
    trigger: "TEMPLATES",
  },
  {
    title: "A discount code",
    body: "A code that only exists in the comments. A store offers 10% off the product in the Reel; a course creator offers an early-bird price. The code makes the comment feel worth writing.",
    trigger: "DISCOUNT",
  },
  {
    title: "A quiz result",
    body: "A short quiz that ends with a personalised result by DM: which plan fits you, which style suits you, what to fix first. The result is the magnet; the quiz is the hook.",
    trigger: "QUIZ",
  },
  {
    title: "A preset or wallpaper pack",
    body: "Five presets, five wallpapers, five Lightroom looks. Visual creators give away the look itself, and every download advertises the paid pack behind it.",
    trigger: "PRESETS",
  },
  {
    title: "A meal or workout plan",
    body: "One week, written out, no decisions left. A 7-day meal plan or a 7-day workout plan is the most requested freebie in fitness — and the easiest to deliver as a single file.",
    trigger: "PLAN",
  },
  {
    title: "A swipe file",
    body: "Twenty examples of the thing your audience struggles to write: hooks, cold emails, bios, headlines. A swipe file is fast to assemble from your own old work.",
    trigger: "SWIPE",
  },
  {
    title: "The free chapter",
    body: "Chapter one of the ebook, the guide, or the course — free, complete, useful on its own. If chapter one helps, the reader wants chapter two.",
    trigger: "CHAPTER",
  },
  {
    title: "A free audit or call",
    body: "Fifteen minutes of your time, booked through the DM: a profile audit, a portfolio review, a discovery call. The scarcest magnet — use it when the offer is high value and the volume is low.",
    trigger: "AUDIT",
  },
];

export default function LeadMagnetIdeasForInstagramPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Lead Magnet Ideas for Instagram", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">Lead Magnet Ideas for Instagram</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Lead Magnet Ideas for Instagram
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A lead magnet is the free thing that turns a viewer into a
              contact: a checklist, a template, a free lesson. On
              Instagram the exchange happens in the comments — someone
              comments a keyword, and the magnet arrives by DM. These ten
              ideas work because each one solves one small problem right
              now, and each one fits in a single file or link.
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
                href="/instagram-dm-lead-magnet-delivery"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How delivery works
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

        {/* ── What makes a lead magnet work ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The test</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What makes a lead magnet <em>work</em> on Instagram
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A magnet works when the viewer can picture using it
                  before they comment. That means three things. It solves
                  one small problem right now — not a whole topic, one
                  problem. It fits in a single file or link, so the DM
                  delivers it in one tap. And it is specific to the Reel
                  it is offered on: the checklist for the exact problem in
                  the Reel, not a generic guide for the whole niche.
                </p>
                <p>
                  The failure mode is the opposite: a vague, heavy magnet
                  that needs a form, a call, or a week of waiting. If the
                  person has to do homework before they get value, the
                  magnet fails — and the comment never comes. Keep it
                  instant, keep it small, keep it tied to the post.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 10 ideas ───────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The list</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                10 ideas, <em>with examples</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
                Each idea lists the keyword to comment. One keyword per
                magnet — the word is the offer, and the comment is the
                order.
              </p>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {IDEAS.map((idea, i) => (
                <div key={idea.title} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{idea.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{idea.body}</p>
                  <p className="mt-4 text-sm">
                    <span className="text-muted-foreground">Comment </span>
                    <span className="font-semibold text-foreground">{idea.trigger}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Matching the magnet ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Fit</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Matching the magnet to <em>your audience</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The right magnet depends on what your audience is trying
                  to do, not on what you sell. Beginners want checklists
                  and plans — things that remove decisions. Practitioners
                  want templates and swipe files — things that save time.
                  Buyers want discount codes and audits — things that
                  lower risk. If your comments keep asking the same
                  question, the magnet is the answer to that question in a
                  file.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Beginners: remove decisions",
                  body: "Checklists, meal plans, starter guides. The value is a first step that needs no thinking.",
                },
                {
                  title: "Practitioners: save time",
                  body: "Templates, swipe files, presets. The value is hours back, and the proof is the file itself.",
                },
                {
                  title: "Buyers: lower risk",
                  body: "Discount codes, free chapters, audits. The value is trying before paying, with nothing to lose.",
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

        {/* ── Delivering it by DM ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Delivery</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Delivering it by DM, <em>automatically</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The delivery is a comment-to-DM automation: pick the
                  post, choose the keyword, write the DM with the download
                  link. When someone comments the keyword, the public
                  reply confirms it and the DM delivers the file — in
                  seconds, at any hour. For the delivery mechanic in
                  detail, see{" "}
                  <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                    how lead magnet delivery works
                  </a>
                  .
                </p>
                <p>
                  Two rules keep delivery clean. First, the DM confirms
                  what was asked for, delivers the link, and asks one
                  follow-up question — three lines, no more. Second, one
                  magnet gets one keyword. Sharing a keyword across
                  magnets is how people get the wrong file.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Measuring ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Measure</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Measuring downloads <em>and sign-ups</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Count what matters: how many people commented the
                  keyword, how many DMs went out, and how many clicked the
                  link. OpenDM&rsquo;s analytics show which automations
                  get replies and which posts drive the most DMs, so the
                  winning magnet is visible in the numbers, not in a
                  feeling. Run one magnet for a month before judging it —
                  a Reel posted on a slow day says nothing about the
                  magnet itself.
                </p>
                <p>
                  The number to watch is the click rate on the link in the
                  DM, not the comment count. Comments are the top of the
                  funnel; clicks are the magnet doing its job. If comments
                  are high and clicks are low, the file is wrong. If both
                  are low, the Reel is wrong.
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
                  href="/for-creators"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Built for creators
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
                Pick one magnet, <em>post it tonight</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One file, one keyword, one Reel. The comments do the rest — the Free plan covers 1,000 DMs a month, no card needed.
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
