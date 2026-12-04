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
 * /instagram-dm-automation — SEO page (batch 2, 2026-12-02, page 2).
 * "Instagram DM Automation" with a workflows angle: the building
 * blocks of an automation (trigger, public reply, DM variations,
 * reveal button, follow-up), the common workflows (keyword, share,
 * story, DM keyword), and lead-magnet delivery. Distinct from
 * /instagram-auto-dm (flagship explainer) and /instagram-comment-to-dm
 * (comment flow deep dive). Facts verified in code: follow-up
 * messages with a delay (default 60 minutes), DM opening variations,
 * reveal button + link response, templates Giveaway / Free guide /
 * Waitlist, caps 180 DMs/hour, 24-hour window, 1 DM per person per
 * automation per day. No testimonials, no ratings, no invented
 * numbers. Checkout is live, so trial mentions state the live
 * 15-day trial on Starter, no card needed.
 */
const TITLE = "Instagram DM Automation: Workflows That Answer Every Comment";
const DESCRIPTION =
  "Instagram DM automation turns comments, shares and story replies into DMs automatically. Build keyword workflows with follow-ups and lead-magnet delivery, 1,000 DMs a month on Free, unlimited on paid plans.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/instagram-dm-automation" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/instagram-dm-automation",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "What is Instagram DM automation?",
    a: "Instagram DM automation is a workflow that sends a DM when a viewer does something you chose: commenting a keyword, sharing your Reel, replying to your story, mentioning you, or messaging you a keyword. You build the workflow once — trigger, public reply, DM, follow-up — and it runs on its own through the official Meta API.",
  },
  {
    q: "What is a DM automation workflow made of?",
    a: "Five parts: the trigger (what the viewer does), the public reply (what everyone sees under the comment), the DM itself (your link or answer), the reveal button the viewer taps to see the link, and an optional follow-up message that arrives later. You can also write several opening variations so the DM does not read identically every time.",
  },
  {
    q: "Can one automation handle a whole lead magnet delivery?",
    a: "Yes, that is the most common workflow. The post asks viewers to comment a keyword, the automation replies publicly, and the DM delivers the lead magnet link through the reveal button. A follow-up message can check in later. The whole delivery happens inside Instagram, with no extra tool.",
  },
  {
    q: "Does DM automation work on regular posts or only Reels?",
    a: "It works on both. Comment triggers match on the post ID with no media-type filter, so a keyword comment on a photo or carousel post fires the same workflow as one on a Reel. Only the DM-share trigger is Reel-specific, because only Reels can be shared that way.",
  },
  {
    q: "Is Instagram DM automation safe for my account?",
    a: "It runs through the official Meta API on OpenDM's own Meta app, approved by Meta for Instagram. You never type your Instagram password into open-autoDM. Built-in caps apply on every plan: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
  },
  {
    q: "How much does Instagram DM automation cost?",
    a: "The Free plan is ₹0 and includes 1,000 DMs a month and unlimited automations for one Instagram account. Paid plans are Starter ₹299, Growth ₹499 and Pro ₹799 per month, for more accounts, unlimited DMs and more AI drafting and follow-ups. The Starter plan starts with a 15-day free trial, no card needed.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function InstagramDmAutomationPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Instagram DM Automation", path: "/instagram-dm-automation" },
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
            <a href="/instagram-dm-automation" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Instagram DM Automation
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
            <span className="text-foreground">Instagram DM Automation</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation: a workflow that answers <em>every</em> comment
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Instagram DM automation is a workflow you build once and
              forget: a viewer comments, shares, or replies, and the DM
              they were promised arrives on its own. Trigger, public
              reply, DM, reveal button, follow-up — five parts, one
              flow, running day and night through the official Meta API.
              The Free plan is enough to start.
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
                One workflow, many commenters: each keyword comment starts the same flow.
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* ── What a workflow is ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What a DM automation <em>workflow</em> is
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A workflow is a fixed sequence that starts when a viewer
                  acts and ends when they have what they asked for. You
                  define it once: what triggers it, what the public reply
                  says, what the DM says, what button the viewer taps, and
                  whether a follow-up arrives later. After that, every
                  matching action runs the same sequence without you
                  touching it. The workflow is the unit of automation
                  here, not the single message.
                </p>
                <p>
                  That matters because a DM on its own is only half the
                  job. A viewer who comments and gets nothing in public
                  wonders whether anyone saw them; a viewer who gets a
                  public reply but no DM never receives the thing they
                  asked for. The workflow ties the two together, and the
                  follow-up closes the loop for people who opened the DM
                  but did not tap through. Each part has a job, and the
                  parts only work when they run in order.
                </p>
                <p>
                  Workflows are per post and per trigger. One post can
                  carry a keyword workflow for GUIDE and another for PRICE,
                  each with its own DM, and a Reel can carry a keyword
                  workflow and a share workflow side by side. One action
                  from a viewer fires exactly one workflow, so nobody is
                  answered twice for doing one thing.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Building blocks ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Building blocks</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Five parts, one <em>flow</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {[
                {
                  name: "Trigger",
                  body: "What the viewer does: a keyword comment, every comment on a post, a Reel share, a story reply, a story mention, or a DM with a keyword. The trigger decides when the workflow starts.",
                },
                {
                  name: "Public reply",
                  body: "What everyone sees under the comment. It confirms the comment worked and shows other viewers that commenting gets an answer, which brings in more comments.",
                },
                {
                  name: "DM variations",
                  body: "The DM itself, with your link or answer. You can write several opening variations so the message does not read identically for every single commenter.",
                },
                {
                  name: "Reveal button",
                  body: "The button inside the DM that the viewer taps to see your link. The tap is the moment the viewer says yes to what you offered, and the link arrives right after it.",
                },
                {
                  name: "Follow-up",
                  body: "An optional second message that arrives after a delay you set, 60 minutes by default. It checks in with people who got the DM, without you remembering to chase anyone.",
                },
                {
                  name: "Safety caps",
                  body: "Built into every workflow on every plan: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
                },
              ].map((t) => (
                <Reveal key={t.name}>
                  <h3 className="font-heading text-lg font-semibold">{t.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Common workflows ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Common workflows</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The four workflows creators <em>actually</em> run
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The first is the lead-magnet workflow. The post asks
                  viewers to comment a keyword for a free guide, and the
                  automation delivers it: public reply, DM with the reveal
                  button, link after the tap, and a follow-up later. It is
                  the most common workflow because it turns a single post
                  into a delivery system that needs no attention after
                  launch.
                </p>
                <p>
                  The second is the giveaway workflow. The post asks for a
                  comment to enter, and every commenter gets the same DM:
                  confirmation that they are in, plus whatever link the
                  giveaway needs. Here the trigger is usually every
                  comment on the post rather than one keyword, because the
                  entry itself is the comment.
                </p>
                <p>
                  The third is the share workflow. A Reel worth sharing
                  carries a DM-share automation, so every person who shares
                  it gets a thank-you DM with a link. No keyword is
                  involved: the share is the trigger, and sharers are the
                  most enthusiastic viewers a creator has.
                </p>
                <p>
                  The fourth is the question workflow. A post that invites
                  questions — PRICE is the classic keyword — routes each
                  question to a DM with the answer. The public reply
                  confirms the question was seen, and the DM carries the
                  detail that does not belong in public. Ready-made
                  starting points for the first two live on the{" "}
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

        {/* ── Lead magnet delivery ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Lead magnets</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Lead-magnet delivery, <em>end to end</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A lead magnet only works if delivery is instant. The
                  viewer commented because the post promised something; if
                  the DM arrives an hour later, the moment is gone. The
                  workflow delivers in the same minute: comment, match,
                  public reply, DM, tap, link. The viewer asked, the
                  viewer received, and the whole exchange happened inside
                  Instagram, where they already are.
                </p>
                <p>
                  The reveal button is the part most creators get wrong
                  when they do this by hand. Pasting a bare link into a DM
                  feels like spam and gets ignored; a button the viewer
                  taps to reveal the link feels like a choice they made.
                  The tap also tells you the viewer actually wanted the
                  thing, which a delivered message alone never does.
                </p>
                <p>
                  The follow-up is where delivery turns into a
                  conversation. An hour later, the workflow can check in:
                  did the guide help, is there a question, is there a next
                  step. You write it once, set the delay, and every
                  commenter gets the same careful second touch. That is
                  the difference between delivering a file and starting a
                  relationship with someone who asked for it.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Testing ──────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Testing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Test before you turn it <em>on</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Every workflow should be tested from a second account
                  before it goes live. Comment the keyword, share the Reel,
                  or send the DM keyword, and check three things: the
                  public reply appears under the comment, the DM arrives
                  with the right text, and the reveal button opens the
                  right link. If any of the three is wrong, fix the
                  workflow and test again. A workflow that has never been
                  tested is a promise you have not checked.
                </p>
                <p>
                  Duplicating helps here: an existing workflow can be
                  copied with its trigger, replies, variations and
                  follow-up intact, then pointed at a new post with a new
                  keyword. You keep what worked and change only the part
                  that is different, instead of rebuilding from scratch
                  for every post.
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
                today. Move up when you add accounts or teammates. Automations stay unlimited on every tier and DMs are unlimited on paid plans (1,000 a month on Free), so a Reel that goes viral is a good day, not a bigger bill. The Starter plan starts with a 15-day free trial, no card needed.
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
              . The flagship explainer is{" "}
              <a href="/instagram-auto-dm" className="font-medium text-foreground underline underline-offset-4">
                Instagram Auto DM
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
                Build your first workflow in <em>minutes</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first keyword workflow live today.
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
                  href="/instagram-comment-to-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See the comment-to-DM flow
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
            <a href="/instagram-dm-automation" className="transition-colors hover:text-foreground">
              Instagram DM Automation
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
