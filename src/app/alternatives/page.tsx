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
 * /alternatives — SEO alternatives index page (2026-12-05,
 * programmatic SEO batch 5, Tier 3).
 * The hub for every live alternatives page: ManyChat,
 * best-tools, MobileMonkey, Chatfuel, InstaChamp, LinkDM
 * and ReplyKaro. Only shipped product facts: Free plan
 * 1,000 DMs a month, 1 Instagram account, automations
 * unlimited; Starter ₹299, Growth ₹499 (3 accounts),
 * Pro ₹799 (5 accounts), 15-day Starter-only trial, no
 * card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers. No competitor prices
 * on this page.
 */

const PAGE_TITLE = "Instagram Automation Alternatives | OpenDM";
const PAGE_DESCRIPTION =
  "Compare the best alternatives to ManyChat, Chatfuel, MobileMonkey and more. OpenDM is the simple, Meta-approved option for Instagram DMs.";
const PAGE_PATH = "/alternatives";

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
    q: "What is the best alternative to ManyChat for Instagram DMs?",
    a: "It depends on what you need. If you want comment-to-DM and keyword replies without a flow builder, OpenDM is the simpler option: connect Instagram, pick a keyword, write the DM. If you need a full chatbot with branching flows across many channels, a builder like ManyChat fits better. The full comparison is on the ManyChat alternative page.",
  },
  {
    q: "Do I need Meta approval for an Instagram DM automation tool?",
    a: "Yes, for anything that sends DMs on your behalf. A tool that works through Meta's official API needs Meta's approval for the permissions it uses. OpenDM is Meta-approved for Instagram. A tool that skips approval is usually automating through unofficial means, and that is what gets accounts flagged.",
  },
  {
    q: "Is there a free alternative for Instagram DM automation?",
    a: "OpenDM's Free plan costs ₹0, needs no card and covers 1,000 DMs a month with unlimited automations. That is enough to run comment-to-DM on your best posts and see whether automation earns its keep before you pay anything.",
  },
  {
    q: "How do I pick between the alternatives?",
    a: "Check three things in order: Meta approval, whether the tool does the one job you need (usually comment-to-DM), and what the free plan honestly covers. A tool that is cheap but unapproved, or free but capped at a handful of DMs, costs more than its price.",
  },
  {
    q: "Can I switch from another tool to OpenDM?",
    a: "Yes. The setup is the same whatever you used before: connect your Instagram account, pick the post, choose the keyword, write the DM. Your old tool's flows do not transfer, so rebuild the two or three automations that matter and leave the rest behind.",
  },
  {
    q: "What does OpenDM not do that other tools do?",
    a: "OpenDM does not build branching chatbot flows, does not automate TikTok or WhatsApp DMs, does not auto-reply to Stories, and does not auto-DM new followers. If you need those, a bigger chatbot platform is the honest pick. If you need comment-to-DM done simply, OpenDM is the smaller tool for the job.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["The question", "Meta approval first, price second"],
  ["OpenDM", "Comment-to-DM, keyword replies, lead delivery"],
  ["Free plan", "1,000 DMs/month, no card, ₹0"],
  ["Paid plans", "Starter ₹299, Growth ₹499, Pro ₹799"],
  ["Trial", "15 days, Starter only, never auto-charges"],
  ["Alternatives listed", "7 live comparison pages below"],
];

const ALTERNATIVES: { name: string; href: string; line: string }[] = [
  {
    name: "ManyChat",
    href: "/alternatives/manychat",
    line: "The big chatbot builder — full flows across channels, priced per contact.",
  },
  {
    name: "Best Instagram DM automation tools",
    href: "/alternatives/best-instagram-dm-automation-tools",
    line: "The whole field compared honestly — features, free plans and pricing.",
  },
  {
    name: "MobileMonkey",
    href: "/alternatives/mobilemonkey",
    line: "A chatbot builder that grew into a wider platform — heavier than comment-to-DM needs.",
  },
  {
    name: "Chatfuel",
    href: "/alternatives/chatfuel",
    line: "Built for chatbot flows — powerful, and more setup than a simple DM automation.",
  },
  {
    name: "InstaChamp",
    href: "/alternatives/instachamp",
    line: "An Instagram automation tool with a free tier — compare its limits with OpenDM's.",
  },
  {
    name: "LinkDM",
    href: "/alternatives/linkdm",
    line: "Links in DMs first, automation second — OpenDM goes further with comment-to-DM.",
  },
  {
    name: "ReplyKaro",
    href: "/alternatives/replykaro",
    line: "An India-built DM tool with ₹ pricing — see how its plans compare with OpenDM's.",
  },
];

export default function AlternativesIndexPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Automation Alternatives", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM automation alternatives compared: ManyChat, Chatfuel, MobileMonkey, InstaChamp, LinkDM, ReplyKaro and more. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Instagram DM Automation Alternatives</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation Alternatives
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Most people looking for an alternative are not looking
              for a different tool — they are looking for a simpler
              one, or a cheaper one, or one that does not ask them to
              build a chatbot to send a DM. This page lists the real
              alternatives and says plainly what each one is for, so
              you can pick the one that matches the job.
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
                href="/free-instagram-dm-automation"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                What free covers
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

        {/* ── Why people switch ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why people switch</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why people switch <em>automation tools</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The usual story is the same in every switch. The
                  first tool was picked for a feature nobody uses now
                  — a flow builder, a multi-channel inbox, an AI
                  assistant — and the bill kept growing while the job
                  stayed the same: a comment arrives, a DM goes out.
                  Or the free plan turned out to cover so little that
                  the first real post blew through it. Or the setup
                  never finished because the tool needed a flow drawn
                  before a single DM could go out.
                </p>
                <p>
                  A switch is worth it when the new tool does the one
                  job in fewer steps for less money. It is not worth it
                  when it only moves the same complexity to a different
                  dashboard. The pages below compare each alternative
                  against that test.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Alternatives by use case ───────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Alternatives by use case</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Alternatives <em>by use case</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  There is no single best alternative — there is a
                  best fit for the job. A creator sending freebies from
                  Reels needs comment-to-DM and nothing else. An
                  agency running ten client accounts needs per-account
                  automations and a price that scales. A business that
                  wants a chatbot with branching conversations needs a
                  builder, and should pick one knowingly. Each page
                  below starts from the use case, not the feature list.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {ALTERNATIVES.map((item) => (
                <li key={item.name} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">
                      <a href={item.href} className="underline underline-offset-4">{item.name}</a>
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.line}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Free vs paid ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Free vs paid</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free vs paid: <em>what to check first</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  "Free" means three different things across these
                  tools. Sometimes it means a few DMs a month and then
                  a paywall. Sometimes it means a free trial that
                  auto-charges. Sometimes it means a real free plan
                  with a stated cap. Before comparing prices, read the
                  free plan's own words: how many DMs, how many
                  accounts, how many automations, and what happens at
                  the limit. OpenDM's Free plan is 1,000 DMs a month,
                  one Instagram account, unlimited automations, no
                  card — and when it ends, the plan returns to Free on
                  its own, because the 15-day trial never auto-charges.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Meta approval ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The Meta-approval question</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The <em>Meta-approval</em> question
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A DM automation tool works through Meta's official
                  API, and Meta approves the permissions it uses. That
                  approval is the difference between automation that
                  Instagram tolerates and automation that gets an
                  account flagged. OpenDM is Meta-approved for
                  Instagram. Any alternative you consider should be
                  asked the same question — approved for which
                  permissions, and by whom — before its price is
                  compared with anything. A cheaper tool without
                  approval is not a bargain; it is a risk to the
                  account it runs on.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pick your alternative ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Decision guide</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Pick your <em>alternative</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  If the job is comment-to-DM, keyword replies and lead
                  magnet delivery, and the budget is a solo creator's,
                  OpenDM's Free plan covers the first 1,000 DMs a
                  month and Starter at ₹299 a month adds unlimited DMs
                  with a 15-day free trial. If the job is branching
                  chatbot flows across channels, read the ManyChat and
                  Chatfuel pages and pick the builder that fits. If the
                  job is links in DMs only, read the LinkDM page. If
                  you want the whole field side by side, start with
                  the{" "}
                  <a href="/alternatives/best-instagram-dm-automation-tools" className="font-medium text-foreground underline underline-offset-4">
                    best tools comparison
                  </a>
                  . For the full list, see{" "}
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
                Pick the tool that <em>fits the job</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Start with the free plan — 1,000 DMs a month, no card — and switch only if the job outgrows it.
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
