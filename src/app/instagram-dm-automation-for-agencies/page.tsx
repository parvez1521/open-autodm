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
 * /instagram-dm-automation-for-agencies — SEO use-case page
 * (2026-12-05, programmatic SEO batch 5, Tier 3).
 * DM automation for agencies running client accounts.
 * Distinct from /for-agencies (the general agencies page)
 * — this page is DM automation specifically: per-client
 * automations, lead delivery, reporting, per-account
 * pricing. Only shipped product facts: Free plan 1,000
 * DMs a month, automations unlimited; Starter ₹299 (1
 * account), Growth ₹499 (3 accounts), Pro ₹799 (5
 * accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials,
 * no invented numbers. No competitor prices on this page.
 */

const PAGE_TITLE = "Instagram DM Automation for Agencies";
const PAGE_DESCRIPTION =
  "Agencies: run Instagram DM automation for clients from one place. Comment-to-DM, keyword replies and lead delivery — per client, per account.";
const PAGE_PATH = "/instagram-dm-automation-for-agencies";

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
    q: "Can an agency run DM automation for several clients in OpenDM?",
    a: "Yes — one workspace holds several Instagram accounts, and each account gets its own automations. A client's comment-to-DM flow runs on that client's account only, with that client's keywords and DMs. Starter covers 1 account, Growth 3 accounts, Pro 5 accounts.",
  },
  {
    q: "Do client automations mix with each other?",
    a: "No. Each automation belongs to one account and one post. A keyword on client A's Reel never triggers client B's DM, because the automation is set up per post on the account that owns it.",
  },
  {
    q: "Can we deliver lead magnets for clients by DM?",
    a: "Yes. The same comment-to-DM flow delivers the client's freebie: a comment with the keyword sends the download link by DM. The link is the client's own — OpenDM delivers it, it does not host it.",
  },
  {
    q: "How do we report DM automation results to a client?",
    a: "Each automation shows how many DMs it sent, so the report is simple: which post, which keyword, how many DMs went out. Pair that with the client's own booking or sales numbers and the result is visible without inventing a metric.",
  },
  {
    q: "What does the free plan cover for an agency?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. It fits a trial run for one client. Three client accounts need Growth at ₹499 a month; five need Pro at ₹799 a month. The 15-day free trial is Starter only and never auto-charges.",
  },
  {
    q: "Will it DM people who never messaged the client?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with the account. Every DM starts with the person commenting or DMing first.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["The job", "One workspace, many client accounts"],
  ["Per client", "Own automations, own keywords, own DMs"],
  ["Lead delivery", "Freebies and links by DM, per client"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Accounts", "1 on Starter, 3 on Growth, 5 on Pro"],
  ["Trial", "15 days, Starter only, never auto-charges"],
];

export default function InstagramDmAutomationForAgenciesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Automation for Agencies", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM automation for agencies: comment-to-DM, keyword replies and lead delivery per client account. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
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
            <span className="text-foreground">Instagram DM Automation for Agencies</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation for Agencies
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              An agency runs five client accounts, and every one of
              them gets the same comments: price, link, how do I
              book. Answering by hand means logging in and out all
              day, and the client still waits. Automation answers
              each client&apos;s comments on that client&apos;s
              account, with that client&apos;s words — and the agency
              sees which post sent how many DMs.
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
                href="/for-agencies"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Agencies overview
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

        {/* ── Managing DMs across client accounts ────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Client accounts</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Managing DMs across <em>client accounts</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The multi-account problem is not the number of
                  accounts — it is the logging in and out, and the
                  risk of answering a client&apos;s comment from the
                  wrong account. One workspace holds the accounts
                  together, and each account keeps its own
                  automations. Switch accounts without logging out,
                  and the DM that goes out carries the right
                  client&apos;s voice, because it was written for that
                  client&apos;s post.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── One automation per client, per campaign ────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Per client</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                One automation per client, <em>per campaign</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A campaign is one post, one keyword, one DM. Client
                  A&apos;s launch Reel gets LINK → the product link.
                  Client B&apos;s giveaway gets ENTER → the entry
                  link. The automations never mix, because each one is
                  tied to its own post on its own account. When the
                  campaign ends, turn that automation off; the
                  client&apos;s other flows keep running.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Separate by design",
                  body: "An automation belongs to one account and one post. A keyword on client A's Reel never triggers client B's DM.",
                },
                {
                  title: "Per-campaign on and off",
                  body: "Turn one campaign's automation off when it ends. The client's other automations keep running untouched.",
                },
                {
                  title: "Same setup, every client",
                  body: "Pick the post, choose the keyword, write the DM. The tenth client takes the same ten minutes as the first.",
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

        {/* ── Lead magnet delivery for clients ───────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Lead delivery</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Lead magnet delivery <em>for clients</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Clients pay for leads, and a lead magnet is how a
                  Reel turns into one. The comment keyword sends the
                  client&apos;s freebie link by DM — the guide, the
                  checklist, the discount code — the moment someone
                  asks. The link is the client&apos;s own; OpenDM
                  delivers it, it does not host it. The person who
                  asked is already in a DM thread with the client when
                  the agency follows up.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Reporting results ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Reporting</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Reporting results <em>to clients</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A client report needs one honest number: how many
                  DMs each automation sent. Each automation shows its
                  own count, so the report reads like a receipt — this
                  post, this keyword, this many DMs. Pair that with
                  the client&apos;s own booking or sales numbers and
                  the result is visible without inventing a metric the
                  tool never measured.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Plans and per-account pricing ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Plans and <em>per-account pricing</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The price follows the account count. Free costs ₹0,
                  needs no card, connects one Instagram account and
                  covers 1,000 DMs a month with unlimited automations
                  — a trial run for one client. One client account on
                  a paid plan is Starter at ₹299 a month, with a
                  15-day free trial that never auto-charges. Three
                  client accounts is Growth at ₹499 a month; five is
                  Pro at ₹799 a month. Every plan keeps automations
                  unlimited; only the DM cap and the account count
                  change. For the full list, see{" "}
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
                One workspace, <em>every client answered</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Start with one client on the Free plan — 1,000 DMs a month, no card — and add accounts as the roster grows.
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
