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
 * /for-course-creators — SEO use-case page (2026-12-05,
 * programmatic SEO batch 5, Tier 3).
 * Free lessons, webinar registrations and enrolment
 * nudges for course creators. Only shipped product
 * facts: Free plan 1,000 DMs a month, 1 Instagram
 * account, automations unlimited; Starter ₹299, Growth
 * ₹499 (3 accounts), Pro ₹799 (5 accounts), 15-day
 * Starter-only trial, no card, auto-downgrade to Free.
 * No ratings, no testimonials, no invented numbers.
 * No competitor prices on this page.
 */

const PAGE_TITLE = "Instagram DM Automation for Course Creators";
const PAGE_DESCRIPTION =
  "Course creators: automate Instagram DMs to deliver free lessons and enrol students. Comment a keyword, the lesson link arrives by DM.";
const PAGE_PATH = "/for-course-creators";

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
    q: "How does DM automation help a course creator sell courses?",
    a: "A course Reel gets the same comments daily: send the free lesson, how do I enrol, what is the price. Automation answers each one by DM the moment it arrives — with the free lesson link or the enrolment page — instead of waiting for the creator to finish recording.",
  },
  {
    q: "Can it deliver a free lesson by DM?",
    a: "Yes. Set the keyword LESSON on the post and the DM carries the free lesson link. One keyword per lesson keeps it simple: LESSON for the free class, PRICE for the course price, ENROL for the enrolment page.",
  },
  {
    q: "Can it handle webinar and workshop registrations?",
    a: "Yes. Put WEBINAR on the announcement post and every commenter gets the registration link by DM. The registrations build themselves while the announcement Reel is still getting views.",
  },
  {
    q: "Can it nudge people to enrol without manual DMs?",
    a: "The enrolment nudge is a DM template you wrote yourself, sent to people who commented first. OpenDM does not message people who never interacted with you — the nudge only reaches someone who already asked for the lesson or the price.",
  },
  {
    q: "What does the free plan cover for a course launch?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. A launch sending free lessons stays well inside that. When the comment volume passes 1,000 DMs a month, Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Will it DM people who never messaged me?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with you. Every DM starts with the person commenting or DMing first.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["The problem", "Same course questions, every Reel"],
  ["LESSON → DM", "Free lesson link in seconds"],
  ["ENROL → DM", "Enrolment page instantly"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Accounts", "1 on Free and Starter, 3 on Growth, 5 on Pro"],
  ["Cost to start", "₹0, no card needed"],
];

export default function ForCourseCreatorsPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Automation for Course Creators", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM automation for course creators: free lesson delivery, webinar registrations and enrolment nudges by DM. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Instagram DM Automation for Course Creators</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation for Course Creators
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A course creator posts a Reel, and the comments arrive
              while the creator is recording the next lesson: send the
              free class, how do I enrol, what is the price. Each one
              is a future student, each one waiting hours for a reply.
              Automation sends the free lesson the moment someone
              asks — and the enrolment page with it.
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
                Lead magnet delivery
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

        {/* ── Selling courses from Reels comments ────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The problem</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Selling courses from <em>Reels comments</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A course sells on the free lesson. The viewer
                  watches thirty seconds, wants the full class, and
                  comments for the link. If the link arrives hours
                  later, the impulse is gone — the viewer has scrolled
                  on. If it arrives in seconds, the viewer is inside
                  the lesson while the Reel is still fresh in their
                  mind. The gap between comment and link is where
                  enrolments are won or lost.
                </p>
                <p>
                  The free lesson belongs in a DM that arrives
                  instantly, not in a bio link the viewer never opens.
                  One keyword per lesson, one DM with the link, and
                  the creator meets the student at enrolment instead
                  of in the inbox.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free lesson delivery by DM ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Free lessons</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free lesson <em>delivery by DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The flow is one keyword per lesson. LESSON on the
                  Reel sends the free class link by DM. When the
                  lesson changes, edit the one DM — every future
                  commenter gets the new version. Set it up once per
                  post: pick the post, choose the keyword, write the
                  DM, turn it on.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "One keyword per lesson",
                  body: "LESSON for the free class, PRICE for the course price, ENROL for the enrolment page. The word matches the question.",
                },
                {
                  title: "The DM is three lines",
                  body: "Confirm what they asked, deliver the link, ask one question. Longer DMs read like a sales page.",
                },
                {
                  title: "The reply is public proof",
                  body: "Everyone watching sees the reply land. The comment section itself becomes the proof the creator answers.",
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

        {/* ── Webinar and workshop registrations ─────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Webinars</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Webinar and workshop <em>registrations</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A webinar announcement Reel gets the same flood: how
                  do I register, is it free, when is it. Put WEBINAR
                  on the post and every commenter gets the registration
                  link by DM. The registrations build themselves while
                  the announcement is still getting views, and the
                  creator has a list of attendees before the first
                  slide is ready.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Enrolment nudges ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Enrolment</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Enrolment nudges <em>without manual DMs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The enrolment nudge is a DM template the creator
                  wrote themselves, sent to people who commented
                  first. Someone who asked for the free lesson gets
                  the enrolment link when the course opens — not a
                  cold pitch, a follow-up to a conversation they
                  started. OpenDM never messages people who never
                  interacted with the account, so the nudge only
                  reaches someone who already asked.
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
                Pricing for <em>a course launch</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — enough for a launch sending
                  free lessons. When the comment volume passes 1,000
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
                Send the lesson <em>while the Reel is fresh</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One post, one keyword, one DM with the link. The Free plan covers 1,000 DMs a month, no card needed.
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
