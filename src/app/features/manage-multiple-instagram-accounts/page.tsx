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
 * /features/manage-multiple-instagram-accounts — SEO feature
 * page (2026-12-05, programmatic SEO batch 6, Tier 3, final
 * batch). Multi-account is the real account switcher
 * (src/components/dashboard/AccountSwitcher.tsx): switching
 * is instant client state, no logging out, and every list in
 * the console follows the selected account; automations are
 * scoped per Instagram account. Per-plan account limits
 * verified in src/lib/billing/catalogue.ts: Free 1, Starter
 * 1, Growth 3, Pro 5, Enterprise 25. Only shipped product
 * facts: Free plan 1,000 DMs a month, automations unlimited;
 * Starter ₹299, Growth ₹499, Pro ₹799, 15-day Starter-only
 * trial, no card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers, no competitor prices on
 * this page.
 */

const PAGE_TITLE = "Manage Multiple Instagram Accounts in OpenDM";
const PAGE_DESCRIPTION =
  "Manage multiple Instagram accounts from one OpenDM workspace: separate automations per account, per page — no logging in and out.";
const PAGE_PATH = "/features/manage-multiple-instagram-accounts";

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
    q: "How many Instagram accounts can I connect to OpenDM?",
    a: "Free and Starter cover 1 account, Growth covers 3 accounts, Pro covers 5 accounts and Enterprise covers 25. Each account gets its own automations, and the DM cap is per workspace: 1,000 DMs a month on Free, unlimited on paid plans.",
  },
  {
    q: "Can two accounts run the same automation?",
    a: "No. An automation belongs to one account — the one it was created under. To run the same flow on a second account, create the same automation there. That keeps each account's replies, keywords and DMs separate.",
  },
  {
    q: "Do I have to log out to switch accounts?",
    a: "No. The account switcher in the sidebar picks which connected account the whole console is looking at, instantly, without logging out. Automations, analytics and settings all follow the selected account.",
  },
  {
    q: "Do DMs from different accounts mix together?",
    a: "No. Each account's automations and analytics are separate, and the switcher shows one account at a time. A DM sent for account A never appears in account B's numbers.",
  },
  {
    q: "What does the free plan cover for multiple accounts?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. A second account needs Growth at ₹499 a month, which covers 3 accounts with a 15-day free trial on Starter first.",
  },
  {
    q: "Is this the same as managing client accounts for an agency?",
    a: "Yes, in the same way: one workspace holds the accounts, each with its own automations. Agencies usually run one automation per client, per campaign, so a trigger on client A never answers client B.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Switching", "Instant — no logging in and out"],
  ["Automations", "Separate per account"],
  ["Accounts", "1 on Free/Starter, 3 on Growth, 5 on Pro"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Analytics", "Per account, via the same switcher"],
  ["Cost to start", "₹0, no card needed"],
];

export default function ManageMultipleInstagramAccountsPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Manage Multiple Instagram Accounts", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Manage multiple Instagram accounts from one OpenDM workspace: separate automations per account, instant switching, no logging in and out. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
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
            <span className="text-foreground">Manage Multiple Instagram Accounts</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Manage Multiple Instagram Accounts
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              One account is simple. Two is a second login, a
              second inbox, a second set of automations to remember.
              Three is a spreadsheet. OpenDM holds every connected
              account in one workspace, each with its own
              automations, and the switcher moves between them
              instantly — no logging out, no second browser, no
              guessing which account a DM belongs to.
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
                For agencies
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

        {/* ── The multi-account problem ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The problem</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The multi-account problem for <em>creators and agencies</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A creator with a personal account and a brand
                  account answers the same question twice a day, in
                  two inboxes. An agency with five clients answers
                  it five times, in five logins, and one wrong reply
                  from the wrong account is a client lost. The work
                  is not the answering — it is keeping the accounts
                  apart while answering at all.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── One workspace, many accounts ───────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">One workspace</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                One workspace, <em>many accounts</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Every Instagram account you connect lives in the
                  same workspace. The sidebar switcher picks which
                  account the whole console is looking at — the
                  automations list, the analytics, the settings all
                  follow the selection. Switching is instant client
                  state, not a logout and a login, so moving from a
                  client account back to your own takes one click.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One click to switch",
                  body: "The switcher in the sidebar moves the whole console to the next account. No logout, no second browser, no password round-trip.",
                },
                {
                  title: "Nothing leaks across",
                  body: "Automations, DMs and analytics belong to one account. A trigger on client A never answers client B.",
                },
                {
                  title: "One DM cap, shared",
                  body: "The monthly DM cap is per workspace, not per account — 1,000 DMs a month on Free, unlimited on paid plans, shared across the accounts.",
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

        {/* ── Automations per account ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Per account</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Automations <em>per account</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  An automation belongs to one account — the one it
                  was created under. Its keyword, its DM and its
                  post are that account&apos;s, and its DMs count in
                  that account&apos;s analytics. To run the same flow
                  on a second account, create the same automation
                  there: the setup takes a minute, and the separation
                  is what keeps a client&apos;s replies from ever
                  sounding like another client&apos;s.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Switching without logging out ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Switching</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Switching accounts <em>without logging out</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The switcher lives in the sidebar, with one tab
                  for Instagram and one for Facebook, so the
                  connected accounts are always one click away. Pick
                  an account and the console follows: automations,
                  analytics, settings. Pick another and it follows
                  again. There is no sign-out step, no re-typing a
                  password, and no chance of answering from the
                  wrong account because the switch is the first
                  thing you see.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Plans and account limits ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Plans and <em>account limits</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Free and Starter cover 1 account, Growth covers 3
                  accounts, Pro covers 5 accounts and Enterprise
                  covers 25. Automations are unlimited on every
                  plan, Free included, so the limit is accounts, not
                  flows. The Free plan costs ₹0 and covers 1,000 DMs
                  a month; Starter at ₹299 a month adds unlimited DMs
                  with a 15-day free trial and no card. The trial
                  never auto-charges — it returns to Free on its
                  own. For the full list, see{" "}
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
                Every account, <em>one click apart</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One workspace, separate automations per account. The Free plan covers 1,000 DMs a month, no card needed.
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
