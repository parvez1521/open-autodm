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
 * /features/instagram-dm-analytics — SEO feature page
 * (2026-12-05, programmatic SEO batch 6, Tier 3, final
 * batch). Analytics is the real /analytics section, backed
 * by GET /api/analytics (src/app/api/analytics/route.ts) and
 * src/lib/analytics/aggregate.ts. Verified in code: Triggers
 * total, DMs delivered, failed count, per-day charts
 * (triggers by type, DMs delivered per day), a per-automation
 * table, a date range (default the last 30 days), a channel
 * filter (Instagram, Facebook, all) and a per-account filter;
 * button-flow starts/completions are tracked too. Analytics
 * counts what OpenDM did — triggers, deliveries, failures —
 * not whether someone read a DM. Only shipped product facts:
 * Free plan 1,000 DMs a month, 1 Instagram account,
 * automations unlimited; Starter ₹299, Growth ₹499
 * (3 accounts), Pro ₹799 (5 accounts), 15-day Starter-only
 * trial, no card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers, no competitor prices on
 * this page.
 */

const PAGE_TITLE = "Instagram DM Analytics: Track What Works";
const PAGE_DESCRIPTION =
  "Instagram DM analytics in OpenDM: see which automations get replies, which posts drive DMs, and where your leads come from.";
const PAGE_PATH = "/features/instagram-dm-analytics";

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
    q: "What does OpenDM's DM analytics show?",
    a: "Three totals — how many times an automation fired, how many DMs were delivered, and how many failed — plus per-day charts and a per-automation table. You can filter by date range, by channel (Instagram or Facebook) and by account, so the numbers are always for the account you are looking at.",
  },
  {
    q: "Can I see which post drives the most DMs?",
    a: "Yes — the per-automation table shows which automation drove the most DMs, and each automation is tied to the post behind it. The automation with the most DMs is the post your audience responds to most.",
  },
  {
    q: "Can I see which trigger words work best?",
    a: "Yes. The Triggers total breaks down by trigger type, so you can see whether comments, DM keywords or shares are doing the work — and which keyword automations fire most often. The word that fires most is the word your audience already uses.",
  },
  {
    q: "Does analytics show whether someone read the DM?",
    a: "No. Analytics counts what OpenDM did — triggers, DMs delivered, failures — not what the recipient did after. A delivered DM is counted; a read is not tracked.",
  },
  {
    q: "What does the free plan cover for analytics?",
    a: "Analytics is on every plan, Free included. The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. When the volume passes 1,000 DMs a month, Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Can I check analytics per Instagram account?",
    a: "Yes. The Analytics page has a per-account filter, and the account switcher picks which connected account the whole console is looking at. Each account's numbers stay separate.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Totals", "Triggers, DMs delivered, failed"],
  ["Charts", "Per-day triggers and DMs delivered"],
  ["Per automation", "Which automation drives the most DMs"],
  ["Filters", "Date range, channel, per account"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function InstagramDmAnalyticsPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Analytics", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM analytics: triggers, DMs delivered and failures, per-day charts and a per-automation table. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
              className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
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
            <span className="text-foreground">Instagram DM Analytics</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Analytics
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Automation without numbers is guessing. One Reel gets
              a hundred comments and ten DMs; another gets ten
              comments and a hundred DMs — and the difference is the
              whole strategy. Analytics shows which automations
              fire, which posts drive the DMs and which trigger
              words your audience actually uses, so the next post
              copies what worked instead of what felt right.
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
                href="/instagram-lead-generation"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How lead generation works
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

        {/* ── Why track DM automation ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why track</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why track DM automation <em>at all</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Likes and views tell you a post was seen. DMs tell
                  you it worked — someone wanted the link badly
                  enough to ask for it. Tracking which posts turn
                  into DMs is tracking which posts turn into leads,
                  and that is the only number that decides what to
                  post next. Without it, every new Reel is a fresh
                  guess.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What OpenDM shows you ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What you see</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What OpenDM <em>shows you</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Analytics page opens on three totals: how many
                  times an automation fired, how many DMs were
                  delivered, and how many failed. Below them, per-day
                  charts show triggers by type and DMs delivered per
                  day, and a per-automation table ranks every
                  automation by the DMs it drove. A date range
                  picker, a channel filter and a per-account filter
                  narrow every number to the slice you want — the
                  last 30 days by default, one account, one channel.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Three totals, always visible",
                  body: "Triggers, DMs delivered, failed. The failed count is there on purpose — a failed DM is a delivery to fix, not a number to hide.",
                },
                {
                  title: "Per-day charts",
                  body: "Triggers by type and DMs delivered per day, so a spike lines up with the post that caused it.",
                },
                {
                  title: "Per-automation table",
                  body: "Every automation ranked by the DMs it drove. The top row is the post and the keyword to copy next time.",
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

        {/* ── Which posts drive the most DMs ─────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Top posts</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Which posts drive <em>the most DMs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Each automation is tied to the post behind it, so
                  the per-automation table is also a per-post table.
                  The Reel with the most DMs is the format to repeat
                  — same hook, same keyword style, same kind of
                  offer. The post with comments but no DMs is the
                  opposite lesson: the audience watched, but nothing
                  in the post asked them to act.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Finding your best trigger words ────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Trigger words</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Finding your best <em>trigger words</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Triggers total breaks down by trigger type, so
                  you can see whether comments, DM keywords or
                  shares are doing the work — and which keyword
                  automations fire most often. The word that fires
                  most is the word your audience already uses; the
                  word that never fires is a word nobody would type.
                  Change one keyword at a time and watch the
                  per-day chart move.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── From numbers to decisions ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Decisions</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                From numbers <em>to decisions</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The routine is short. Once a week, open Analytics:
                  the top automation is the format to repeat, the
                  trigger word that fires most is the word to reuse,
                  and the failed count tells you whether a delivery
                  needs fixing. Then change one thing — one keyword,
                  one DM, one post format — and check the per-day
                  chart next week. Analytics is not a report to file;
                  it is the next post&apos;s brief.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pricing ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Analytics on <em>every plan</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Analytics is on every plan, Free included. The Free
                  plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations. When the volume passes 1,000
                  DMs a month, Starter at ₹299 a month adds unlimited
                  DMs with a 15-day free trial and no card. The trial
                  never auto-charges — it returns to Free on its own.
                  For the full list, see{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing
                  </a>
                  .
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
                Post what worked <em>again</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                The top automation is the next post&apos;s brief. The Free plan covers 1,000 DMs a month, no card needed.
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
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-opacity hover:opacity-90"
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
