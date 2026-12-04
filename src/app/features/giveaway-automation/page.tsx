import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  SoftwareApplicationJsonLd,
} from "next-seo";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /features/giveaway-automation — SEO feature page (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * Why giveaways break the inbox, comment-to-enter automation,
 * picking winners fairly, announcing results by DM, and the rules
 * to follow. OpenDM delivers the entry link and records who
 * entered — it does not pick winners, and this page does not claim
 * it does. Only shipped product facts: Free plan 1,000 DMs a
 * month, 1 Instagram account, automations unlimited; Starter ₹299
 * with a 15-day free trial, no card, auto-downgrade to Free. No
 * ratings, no testimonials, no invented numbers. No competitor
 * prices on this page.
 */

const PAGE_TITLE = "Instagram Giveaway Automation (Comment to DM)";
const PAGE_DESCRIPTION =
  "Run Instagram giveaways without the DM backlog: comments trigger automatic DMs with entry links. Fair, fast and Meta-approved.";
const PAGE_PATH = "/features/giveaway-automation";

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
    q: "How does giveaway automation work on Instagram?",
    a: "You post the giveaway Reel with one entry word, for example WIN. Someone comments the word, the public reply confirms the entry, and the DM carries the entry link and the rules. Every entry gets the same reply, in seconds, at any hour.",
  },
  {
    q: "Does OpenDM pick the giveaway winner?",
    a: "No. OpenDM delivers the entry link and records who entered through the automation — the draw itself is yours to run. Pick the winner fairly from the entries, outside the tool, and announce it by DM.",
  },
  {
    q: "What should the entry DM say?",
    a: "Three lines: confirm the entry, deliver the entry link and the rules, and state the deadline. Nothing more — the entry DM is a receipt, not a sales pitch.",
  },
  {
    q: "How many DMs can the free plan send during a giveaway?",
    a: "The Free plan covers 1,000 DMs a month with unlimited automations, on one Instagram account. A giveaway that passes 1,000 entries needs a paid plan — Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Can a giveaway get my account flagged?",
    a: "It can, if the giveaway asks people to do things Meta forbids — mass tagging, follow-for-follow chains, or fake entries. Keep the entry to one comment with one keyword, state the rules clearly, and never ask for follows as the price of entry.",
  },
  {
    q: "Do I need coding skills to set it up?",
    a: "No. You pick the post, choose the keyword, write the DM, and turn it on. Three decisions, about ten minutes the first time.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Entry", "One comment with one keyword"],
  ["Reply", "Public confirmation + DM with the entry link"],
  ["Winner picking", "Fair draw from the entries, run by you"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Cost to start", "₹0, no card needed"],
];

export default function GiveawayAutomationPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Features", item: `${SITE_URL}/features/comment-to-dm` },
          { name: "Instagram Giveaway Automation", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram giveaway automation: comment-to-enter with the entry link by DM. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Instagram Giveaway Automation</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram Giveaway Automation
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A giveaway that works fills your inbox faster than you can
              answer it. That is the problem automation solves: someone
              comments one word, the public reply confirms the entry, and
              the DM carries the entry link and the rules — the same
              reply for every entry, in seconds, at any hour. No backlog,
              no missed entries, no copy-paste at midnight.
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
                href="/instagram-dm-automation-examples"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                See a giveaway flow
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

        {/* ── Why giveaways break your inbox ─────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The problem</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why giveaways <em>break your inbox</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A giveaway Reel does two things at once: it pulls
                  comments, and it pulls the same question hundreds of
                  times — &ldquo;how do I enter?&rdquo;, &ldquo;is this
                  real?&rdquo;, &ldquo;where is the link?&rdquo;. Answering
                  by hand means the first fifty people get a reply and the
                  rest get silence, and silence reads as a scam. The
                  giveaway does not fail because the prize is wrong. It
                  fails because the inbox cannot keep up with the entry
                  rate.
                </p>
                <p>
                  The fix is not a bigger inbox. It is removing the inbox
                  from the entry path: the comment itself is the entry,
                  and the DM is the receipt. Every entry gets the same
                  reply, instantly, whether it is the first or the
                  five-hundredth.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Comment-to-enter ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment-to-enter, <em>the automated way</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The flow has four parts. The Reel shows the prize, the
                  deadline and the entry word on screen — WIN, ENTER,
                  GIVEAWAY. Someone comments the word. The public reply
                  confirms the entry where everyone can see it. And the DM
                  carries the entry link and the rules. Set it up once:
                  pick the post, choose the keyword, write the DM, turn it
                  on. For the full flow with the exact words, see{" "}
                  <a href="/instagram-dm-automation-examples" className="font-medium text-foreground underline underline-offset-4">
                    the giveaway example
                  </a>
                  .
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Pick the post and the word",
                  body: "One Reel, one entry word. The word goes in the caption and on screen, so nobody has to guess it.",
                },
                {
                  n: "02",
                  title: "Write the entry DM",
                  body: "Three lines: confirm the entry, deliver the entry link and the rules, state the deadline.",
                },
                {
                  n: "03",
                  title: "Turn it on and post",
                  body: "Test it with your own comment first. When the reply and the DM both land, the giveaway is live.",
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

        {/* ── Picking winners ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The draw</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Picking winners <em>without the mess</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM delivers the entry link and records who entered
                  through the automation — it does not pick the winner,
                  and no honest tool should claim to. The draw is yours:
                  collect the entries, remove duplicates and anyone who
                  broke the rules, and draw fairly — a random draw from
                  the entry list, on record. Publish the method with the
                  result. A giveaway whose draw nobody can check is a
                  giveaway nobody trusts twice.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One entry per person",
                  body: "Say it in the rules and enforce it in the draw. Duplicates are the first thing to remove.",
                },
                {
                  title: "Draw on record",
                  body: "Screen-record the draw or publish the entry list with the winner marked. Proof beats promises.",
                },
                {
                  title: "Announce where they entered",
                  body: "The result goes out in the same place the giveaway ran — a post, a Reel, and a DM to the winner.",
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

        {/* ── Announcing results ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">After the draw</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Announcing results <em>by DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The winner gets a DM first, before the public post —
                  with the prize, how to claim it, and the deadline to
                  reply. Everyone else gets nothing automated: a mass
                  &ldquo;you lost&rdquo; DM is spam, and Meta&rsquo;s
                  rules do not allow messaging people who never asked for
                  it. The public announcement carries the result for the
                  rest. If the winner does not reply by the deadline, draw
                  again and say so publicly.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Rules to follow ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The rules</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Rules to follow: <em>no spam, no fake entries</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Keep the entry to one comment with one keyword. Never
                  ask people to tag ten friends or follow five accounts as
                  the price of entry — that is what gets giveaways flagged.
                  State the prize, the deadline, the entry method and the
                  draw method in the caption, and keep the DM to the same
                  facts. And never buy entries or run a draw with a
                  pre-chosen winner: the fastest way to lose an audience
                  is a giveaway they can tell is fixed.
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
                Run the next giveaway <em>without the backlog</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One Reel, one word, one DM. The entries answer themselves — the Free plan covers 1,000 DMs a month, no card needed.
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
