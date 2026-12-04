import type { Metadata } from "next";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  softwareApplicationJsonLd,
  type FaqEntry,
} from "@/lib/seo/schema";
import { PLANS } from "@/lib/billing/catalogue";

/**
 * /instagram-lead-generation — SEO page (batch 2, 2026-12-02, page 6).
 * "Instagram Lead Generation" angle: comments and DMs as intent
 * signals, the funnel (post CTA → keyword comment → public reply →
 * DM with lead magnet → follow-up), lead-magnet examples, and
 * measuring with analytics. Honest scope: leads arrive as DM
 * conversations inside Instagram — there is no lead-capture form
 * (removed 2026-12-01), no email capture and no contact list, so
 * none of those are claimed. Facts verified in code: keyword
 * matching exact and case-insensitive; comment triggers match on
 * the post ID with no media-type filter; follow-up messages with a
 * delay (default 60 minutes); templates Giveaway / Free guide /
 * Waitlist; analytics show DMs sent per automation; caps 180
 * DMs/hour, 24-hour window, 1 DM per person per automation per day.
 * No testimonials, no ratings, no invented numbers. Checkout is
 * live, so trial mentions state the live 15-day trial (Starter only), no card needed.
 */
const TITLE = "Instagram Lead Generation: Turn Comments into Leads with Auto DM";
const DESCRIPTION =
  "Instagram lead generation that turns commenters into leads: keyword comment → public reply → DM with your lead magnet → follow-up. 1,000 DMs a month on Free, unlimited on paid plans.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/instagram-lead-generation" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/instagram-lead-generation",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "What is Instagram lead generation?",
    a: "Instagram lead generation turns people who engage with your posts into people you can talk to. A viewer comments a keyword, gets a public reply, and receives a DM with your lead magnet. The lead is the conversation that follows: they asked for something, you delivered it, and the DM thread stays open for the next step.",
  },
  {
    q: "How does a comment become a lead?",
    a: "Four steps. The post asks viewers to comment a keyword for something specific. The automation replies publicly under the comment, then sends a DM with a reveal button. The viewer taps the button and gets the link. From there the DM thread is yours: answer questions, send a follow-up, and talk to someone who already said yes once.",
  },
  {
    q: "What makes a good lead magnet for Instagram?",
    a: "Something specific that fits in a DM: a short guide, a checklist, a template, a waitlist spot, or a discount link. It should be the thing the post promised, nothing more. A vague magnet gets vague comments; a specific one gets people who actually want it.",
  },
  {
    q: "Do I get the lead's email address?",
    a: "No. Leads arrive as Instagram DM conversations, not email addresses — there is no form to fill in. You talk to them inside Instagram, where they already are, and the follow-up message keeps the thread warm. If you need an email, ask for it in the conversation itself.",
  },
  {
    q: "Is Instagram lead generation safe for my account?",
    a: "It runs through the official Meta API on OpenDM's own Meta app, approved by Meta for Instagram. You never type your Instagram password into open-autoDM. Built-in caps apply on every plan: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
  },
  {
    q: "How much does Instagram lead generation cost?",
    a: "The Free plan is ₹0 and includes 1,000 DMs a month and unlimited automations for one Instagram account. Paid plans are Starter ₹299, Growth ₹499 and Pro ₹799 per month, for more accounts, unlimited DMs and more AI drafting and follow-ups. The Starter plan starts with a 15-day free trial, no card needed.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function InstagramLeadGenerationPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Instagram Lead Generation", path: "/instagram-lead-generation" },
        ])}
      />

      {/* Header — mirrors the landing chrome. */}
      <header className="relative z-10 border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
          <a href="/" className="flex items-center gap-3" aria-label="open-autoDM home">
            <LogoMark className="h-8 w-8" />
            <LogoWordmark className="text-[15px]" />
          </a>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
            <a href="/instagram-lead-generation" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Lead Generation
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
            <span className="text-foreground">Instagram Lead Generation</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram Lead Generation: turn commenters into <em>leads</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A comment is an intent signal: someone stopped scrolling,
              read your post, and asked for something. Lead generation
              catches that moment — keyword comment, public reply, DM
              with your lead magnet, follow-up — and turns it into a
              conversation you can continue. No forms, no landing page,
              no waiting. The Free plan is enough to start.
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
                href="/pricing"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                See pricing
              </a>
            </div>
          </Reveal>
          <Reveal className="mt-12 max-w-3xl">
            <figure>
              <picture className="contents">
                <source srcSet="/images/hero-comments.avif" type="image/avif" />
                <source srcSet="/images/hero-comments.webp" type="image/webp" />
                <img
                  src="/images/hero-comments.webp"
                  alt="Comments on an Instagram post asking for the link"
                  className="w-full rounded-xl border border-border"
                />
              </picture>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                Every comment asking for the link is a lead raising its hand.
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* ── What a lead is ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What a lead <em>is</em> on Instagram
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A lead on Instagram is not an email address. It is a
                  person who asked for something and is now talking to
                  you in a DM thread. The comment was the ask, the DM is
                  the delivery, and the thread stays open for whatever
                  comes next: a question, a next step, a purchase. That
                  thread is the asset. Everything else — the post, the
                  keyword, the magnet — exists to open it.
                </p>
                <p>
                  That is why the comment matters more than the like. A
                  like is a nod; a comment with your keyword is a request
                  with words in it. The person typed something specific,
                  which means they want something specific, which means
                  they are the warmest audience a post can produce. Lead
                  generation on Instagram is the work of catching those
                  requests the moment they arrive and answering them
                  before the moment passes.
                </p>
                <p>
                  The funnel has no form in it. There is no page to load
                  and no field to fill: the viewer comments, the
                  automation replies publicly, and the DM delivers the
                  magnet through a reveal button. The friction that kills
                  most funnels — the click away, the form, the wait — is
                  not in this one, because the whole exchange happens
                  inside Instagram, where the viewer already is.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The funnel ───────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The funnel</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four steps from post to <em>lead</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Step one, the post makes a specific promise and asks for
                  a keyword: comment GUIDE and the guide is yours. Step
                  two, the automation replies publicly under the comment,
                  confirming it worked, which shows every other viewer
                  that commenting gets an answer. Step three, the DM
                  arrives with the message and a reveal button; the viewer
                  taps it and the lead magnet link appears. Step four, the
                  follow-up arrives later — 60 minutes by default — and
                  checks in with the people who got the DM.
                </p>
                <p>
                  Matching is exact and case-insensitive: the comment has
                  to be the keyword on its own, so LINK matches and Link!
                  matches, but a sentence that happens to contain the word
                  does not fire. That keeps the leads clean — only people
                  who actually asked get a DM, so the threads you open are
                  with people who wanted the thing.
                </p>
                <p>
                  Each automation pairs one post with its own keyword and
                  its own DM, so different posts can run different magnets
                  at the same time. GUIDE can deliver your free guide
                  while WAITLIST opens a signup, each with its own message
                  and button. The analytics page shows how many DMs each
                  automation sent, so you can see which post is producing
                  leads and which is not.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Lead magnets ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Lead magnets</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Magnets that <em>work</em> in a DM
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {[
                {
                  name: "Free guide",
                  body: "A short guide that solves one problem the post names. The DM delivers it through the reveal button, and the follow-up asks whether it helped. The most common magnet there is.",
                },
                {
                  name: "Checklist or template",
                  body: "A one-page checklist or a template the viewer can use today. Small, specific and immediately useful beats long and vague — the commenter asked for one thing, not a course.",
                },
                {
                  name: "Waitlist spot",
                  body: "A place on the waitlist for something coming soon. The DM confirms the signup and carries the next step. Good for launches, where the lead is the signup itself.",
                },
                {
                  name: "Discount or offer link",
                  body: "A discount link for the product the post shows. The commenter asked for the price or the link, and the DM carries both. The thread stays open for questions before buying.",
                },
              ].map((t) => (
                <Reveal key={t.name}>
                  <h3 className="font-heading text-lg font-semibold">{t.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The rule for all four is the same: the magnet must be
                  the thing the post promised, nothing more. A vague
                  magnet gets vague comments from people who do not know
                  what they asked for. A specific one gets people who
                  actually want it — and those are the only leads worth
                  having. Ready-made starting points live on the{" "}
                  <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                    templates page
                  </a>
                  : Giveaway, Free guide and Waitlist, each with its real
                  keyword.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Follow-up ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">After the DM</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The follow-up is where leads <em>convert</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Delivery is not the end of the funnel; it is the middle.
                  Most people who get a DM do not tap through in the first
                  minute, and most people who tap through do not act in
                  the first hour. The follow-up message is the second
                  touch: it arrives after a delay you set, 60 minutes by
                  default, and checks in with the people who got the DM.
                  Did the guide help, is there a question, is there a
                  next step.
                </p>
                <p>
                  You write it once, and every commenter gets the same
                  careful second touch without you remembering to chase
                  anyone. That is the difference between delivering a file
                  and starting a relationship with someone who asked for
                  it. The threads that answer the follow-up are the warm
                  ones, and they are visible in the DM inbox, not in a
                  spreadsheet.
                </p>
                <p>
                  Everything runs through the official Meta API on
                  OpenDM&apos;s own Meta app, approved by Meta for
                  Instagram. You connect with your own Meta login and
                  grant exactly three permissions: basic profile access,
                  managing messages and managing comments. No password is
                  ever typed into open-autoDM.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Safety ───────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Safety: what keeps the account <em>safe</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Automation is only useful if the account stays healthy, so
                  the caps are built in on every plan, Free included. At
                  most 180 DMs go out per hour. The 24-hour messaging window
                  is checked before every send. One person gets at most 1 DM
                  per automation per day, so a second comment from the same
                  person does not produce a second DM that day. And a
                  traffic guard pauses sending automatically when volume
                  spikes, then resumes when it settles.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    What to avoid anywhere: tools that ask for your Instagram
                    password, run browser bots that pretend to be you, or
                    blast messages outside Meta&apos;s windows. Those are the
                    patterns that get accounts restricted. None of them is
                    how this works.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What it costs ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What it <em>costs</em>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Start Free if you run one account and want the loop working
                today. Move up when you add accounts or teammates. Automations
                stay unlimited on every tier and DMs are unlimited on paid
                plans (1,000 a month on Free), so a Reel that goes viral is
                a good day, not a bigger bill. The Starter plan starts with a 15-day free trial, no card needed.
              </p>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <Reveal className="mt-10 overflow-hidden rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Instagram accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs &amp; automations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {selfServe.map((plan) => (
                    <tr key={plan.id}>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {plan.name}
                      </th>
                      <td className="px-5 py-4">
                        {plan.prices.INR.monthlyMinor === 0
                          ? "₹0"
                          : `${inr(plan.prices.INR.monthlyMinor)} / month`}
                      </td>
                      <td className="px-5 py-4">{plan.limits.instagramAccounts}</td>
                      <td className="px-5 py-4">
                        {plan.limits.dmsPerMonth === null
                          ? "Unlimited DMs/month, unlimited automations"
                          : `${plan.limits.dmsPerMonth.toLocaleString("en-IN")} DMs/month, unlimited automations`}
                      </td>
                    </tr>
                  ))}
                  {enterprise && (
                    <tr>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {enterprise.name}
                      </th>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Unlimited</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Reveal>
            <p className="mt-5 text-sm text-muted-foreground">
              Full comparison on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              . The lead-magnet delivery page is{" "}
              <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                lead-magnet delivery
              </a>
              .
            </p>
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
                Open the funnel on your next <em>post</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first lead-magnet workflow live in minutes.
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
                  href="/instagram-auto-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See how Auto DM works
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
            <a href="/instagram-lead-generation" className="transition-colors hover:text-foreground">
              Lead Generation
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
