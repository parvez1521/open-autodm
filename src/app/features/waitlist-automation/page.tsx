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
 * /features/waitlist-automation — SEO feature page (2026-12-05,
 * programmatic SEO batch 6, Tier 3, final batch).
 * Waitlists run on the real comment-to-DM and DM-keyword
 * machinery: the built-in Waitlist template
 * (src/lib/automation/templates.ts) is a dm-reply flow on the
 * keyword WAITLIST, and the same keyword works on a launch post
 * via comment-to-DM. Only shipped product facts: Free plan
 * 1,000 DMs a month, 1 Instagram account, automations
 * unlimited; Starter ₹299, Growth ₹499 (3 accounts), Pro ₹799
 * (5 accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. Honest framing, documented here:
 * OpenDM delivers the signup link by DM — it does NOT store
 * the waitlist and does NOT send launch-day emails or blast
 * the list (no mass messaging). The waitlist itself lives on the
 * creator's own page or form. No ratings, no testimonials, no
 * invented numbers, no competitor prices on this page.
 */

const PAGE_TITLE = "Instagram Waitlist Automation via DM";
const PAGE_DESCRIPTION =
  "Build an Instagram waitlist on autopilot: comment \"WAITLIST\" and the signup link arrives by DM. Launches, drops and courses — no manual replies.";
const PAGE_PATH = "/features/waitlist-automation";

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
    q: "How does an Instagram waitlist work with OpenDM?",
    a: "Someone comments WAITLIST on your launch post — or DMs you the word WAITLIST — and the signup link arrives by DM instantly. The waitlist itself lives on your own page or form, where the person signs up. OpenDM delivers the link; it does not store the waitlist.",
  },
  {
    q: "Is there a built-in waitlist template?",
    a: "Yes. OpenDM ships a Waitlist template on the keyword WAITLIST: the DM says you are on the waitlist and that you will hear as soon as it opens, with the signup link beside it. Change the word, the message and the link to match your launch.",
  },
  {
    q: "Can the waitlist run from a comment and from a DM?",
    a: "Both. Put WAITLIST on a Reel and every comment with the word gets the signup link by DM. The same keyword also works when someone DMs it to you directly. One keyword, two doors into the same waitlist.",
  },
  {
    q: "Does OpenDM email the waitlist on launch day?",
    a: "No. OpenDM does not store email addresses and does not send launch-day emails — and it never bulk-DMs a list. On launch day, post that it is live and let comment-to-DM carry the buy link: everyone who comments gets it by DM, one person at a time.",
  },
  {
    q: "What does the free plan cover for a waitlist?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. A launch waitlist of a few hundred people fits easily. When the volume passes 1,000 DMs a month, Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Will it DM people who never asked to join?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with you. Every waitlist DM starts with the person commenting or DMing the keyword first.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Keyword", "WAITLIST — comment or DM"],
  ["What arrives", "Signup link, by DM, instantly"],
  ["Template", "Built-in Waitlist template"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Accounts", "1 on Free and Starter, 3 on Growth, 5 on Pro"],
  ["Cost to start", "₹0, no card needed"],
];

export default function WaitlistAutomationPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram Waitlist Automation via DM", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram waitlist automation: comment or DM WAITLIST and the signup link arrives by DM. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Instagram Waitlist Automation via DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram Waitlist Automation via DM
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A launch post goes up and the comments arrive faster
              than anyone can answer them: waitlist, I am in, save
              me a spot. Each one is a buyer waiting to be counted.
              Automation answers every one of them the moment they
              ask, with the signup link in their DMs — while you are
              still finishing the launch.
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

        {/* ── Why waitlists work ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why waitlists</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why waitlists work <em>on Instagram</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A waitlist turns vague interest into a counted
                  queue. Someone who joins a waitlist has already
                  decided the launch matters to them — they are not
                  browsing, they are waiting. On Instagram that
                  decision happens in the comments, in the minutes
                  after a Reel goes up, and it cools fast if nobody
                  answers. The signup link has to arrive while the
                  excitement is still there, not hours later when the
                  feed has moved on.
                </p>
                <p>
                  That is what the DM is for. It carries the link to
                  the person who asked, privately, the moment they
                  ask — no bio link to hunt for, no form to find, no
                  reply that arrives after the launch sold out.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The comment-keyword waitlist flow ──────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The comment-keyword <em>waitlist flow</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The flow is one keyword. Put WAITLIST on the launch
                  Reel and every comment with the word gets the
                  signup link by DM. The same keyword works when
                  someone DMs it to you directly — OpenDM ships a
                  Waitlist template for exactly that. One keyword,
                  two doors into the same list, and the DM is three
                  lines: you are on the waitlist, here is what
                  happens next, here is the link.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One keyword, two doors",
                  body: "WAITLIST in a comment or in a DM — both get the signup link. The person chooses how to ask; the answer is the same.",
                },
                {
                  title: "The DM is three lines",
                  body: "Confirm they are on the list, say what happens next, deliver the link. Longer DMs read like a sales page.",
                },
                {
                  title: "The list lives where you keep it",
                  body: "The signup link points at your own page or form. OpenDM delivers the link — it does not store names or emails.",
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

        {/* ── Setting it up ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting it up <em>in OpenDM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Start from the Waitlist template: the keyword
                  WAITLIST, the opening message and the signup link
                  are already filled in. Point the link at your own
                  waitlist page, then attach the keyword to the
                  launch post so comments with the word get the DM
                  too. Turn it on before the Reel goes up — the first
                  comments arrive within minutes, and every one of
                  them is a person who wants to be counted.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Launch day ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Launch day</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Launch day: turning the <em>waitlist into sales</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The waitlist did its job the moment people joined:
                  they are already in a DM thread with you. On launch
                  day, post that it is live and let comment-to-DM
                  carry the buy link — everyone who comments gets it
                  by DM, one person at a time. OpenDM does not send
                  launch-day emails and never bulk-DMs a list, so the
                  launch post itself is the announcement, and the DM
                  is the delivery.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Waitlists for courses and products ─────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Use cases</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Waitlists for <em>courses and products</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The same flow fits a course cohort, a product drop
                  and a limited batch. A course creator uses WAITLIST
                  for the next cohort and the DM carries the
                  curriculum link. A product drop uses DROP and the
                  DM carries the early-access link. The keyword
                  changes; the mechanics do not — one word, one DM,
                  one signup link, while the person is still
                  interested.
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
                Pricing that <em>fits a launch</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — enough for a waitlist of a
                  few hundred people. When the launch volume passes
                  1,000 DMs a month, Starter at ₹299 a month adds
                  unlimited DMs with a 15-day free trial and no card.
                  The trial never auto-charges — it returns to Free
                  on its own. For the full list, see{" "}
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
                  href="/instagram-dm-automation-examples"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  More automation examples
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
                Count the queue <em>while it is forming</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One keyword, one DM with the signup link. The Free plan covers 1,000 DMs a month, no card needed.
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
