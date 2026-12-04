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
 * /instagram-comment-to-dm — SEO page (batch 2, 2026-12-02, page 4).
 * "Instagram Comment to DM" deep dive: the comment → match →
 * public reply → DM flow step by step, keyword matching rules,
 * Reels vs regular posts, examples, and setup. Distinct from
 * /features/comment-to-dm (feature page) and /instagram-auto-dm
 * (flagship explainer) by going deeper on the flow itself. Facts
 * verified in code: keyword matching is exact and case-insensitive;
 * comment triggers match on the post ID with no media-type filter;
 * only the DM-share trigger is Reel-specific; caps are 180 DMs/hour,
 * 24-hour window, 1 DM per person per automation per day; DM carries
 * a reveal button and the link. No testimonials, no ratings, no
 * invented numbers. Checkout is live, so trial mentions state
 * the live 15-day trial (Starter only), no card needed.
 */
const TITLE = "Instagram Comment to DM: Turn Comments into DMs Automatically";
const DESCRIPTION =
  "Comment to DM sends a DM when someone comments your keyword. Public reply plus DM with your link, exact keyword matching, works on Reels and regular posts.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/instagram-comment-to-dm" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/instagram-comment-to-dm",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "What is Instagram comment to DM?",
    a: "Comment to DM is an automation that sends a DM when someone comments a keyword you chose on a Reel or post. The commenter gets a public reply under their comment and a DM with your link. You set the keyword and the messages once, and every matching comment after that runs the same flow.",
  },
  {
    q: "How does the keyword matching work?",
    a: "Matching is exact and case-insensitive: the comment has to be the keyword on its own, so LINK matches and Link! matches, but a sentence that happens to contain the word does not fire. That keeps the DM list clean — only people who actually asked get a message.",
  },
  {
    q: "Does comment to DM work on regular posts or only Reels?",
    a: "It works on both. The trigger matches on the post ID with no media-type filter, so a keyword comment on a photo or carousel post fires the same way as one on a Reel. Only the DM-share trigger is Reel-specific, because only Reels can be shared that way.",
  },
  {
    q: "What does the commenter actually receive?",
    a: "Two things: a public reply under their comment, which everyone can see, and a DM with your message and a reveal button. The viewer taps the button to see your link. An optional follow-up message can arrive later if you set one.",
  },
  {
    q: "Can the same person get the DM twice?",
    a: "Not from the same automation on the same day. One person gets at most 1 DM per automation per day, so a second comment from the same person does not produce a second DM that day. Other caps apply too: at most 180 DMs per hour and the 24-hour messaging window checked before every send.",
  },
  {
    q: "How much does comment to DM cost?",
    a: "The Free plan is ₹0 and includes 1,000 DMs a month and unlimited automations for one Instagram account. Paid plans are Starter ₹299, Growth ₹499 and Pro ₹799 per month, for more accounts, unlimited DMs and more AI drafting and follow-ups. The Starter plan starts with a 15-day free trial, no card needed.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function InstagramCommentToDmPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Instagram Comment to DM", path: "/instagram-comment-to-dm" },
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
            <a href="/instagram-comment-to-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Comment to DM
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
            <span className="text-foreground">Instagram Comment to DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram Comment to DM: one keyword, one DM, <em>every time</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Comment to DM is the simplest automation that matters: a
              viewer comments your keyword, and the DM they were
              promised arrives within moments — with a public reply
              under the comment so everyone can see it worked. Set the
              keyword once, and every matching comment after that runs
              the same flow, on Reels and regular posts alike. The Free
              plan is enough to start.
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
                The comment is the whole trigger: the keyword is the ask, the DM is the answer.
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* ── The flow ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four steps, no one <em>waiting</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Step one, the viewer comments. Your post ends with a
                  call to action — comment LINK and the guide is yours —
                  and a viewer types the keyword. Step two, the
                  automation matches it. Matching is exact and
                  case-insensitive: the comment has to be the keyword on
                  its own, so LINK matches and Link! matches, but a
                  sentence that happens to contain the word does not fire.
                  Only people who actually asked get a message.
                </p>
                <p>
                  Step three, two messages go out. A public reply appears
                  under the comment, visible to everyone, confirming the
                  comment worked. At the same time the DM arrives with
                  your message and a reveal button. Step four, the viewer
                  taps the button and the link appears. If you set a
                  follow-up, a second message checks in later. The whole
                  flow, from comment to link, happens within moments, and
                  no step needs you to be online.
                </p>
                <p>
                  The order matters. The public reply is what other
                  viewers see, so it teaches them that commenting works,
                  which brings in more comments. The DM is where the thing
                  they asked for actually arrives. One without the other
                  is half a flow: a DM with no public reply is invisible
                  to the next viewer, and a public reply with no DM never
                  delivers anything.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Matching rules ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Matching rules</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What counts as a <em>match</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The rule is strict on purpose. The comment must be the
                  keyword on its own. That is what keeps the DM list
                  clean: a viewer who wrote a paragraph that happens to
                  include the word LINK did not ask for your guide, and
                  they do not get a DM about it. A viewer who typed LINK
                  and nothing else did ask, and they do.
                </p>
                <p>
                  Case does not matter, and a trailing exclamation does
                  not break the match: Link! fires the same as LINK. What
                  matters is that the keyword is the whole comment, not a
                  word inside a longer sentence. If you would rather
                  answer everyone, the same automation can be set to
                  respond to every comment on the post instead of only
                  keyword matches — useful for a launch post or a giveaway
                  where every commenter should get the same DM.
                </p>
                <p>
                  The trigger matches on the post ID, not the media type,
                  so it works the same on a Reel and on a regular photo or
                  carousel post. Pick the post the automation watches the
                  same way for either: paste its link or pick it from the
                  list, choose the keyword, write the two messages, and
                  the flow is live for that post.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Examples ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Examples</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four keywords that <em>work</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {[
                {
                  name: "GUIDE — the lead magnet",
                  body: "The post promises a free guide for everyone who comments GUIDE. The DM delivers it through the reveal button, and a follow-up checks in later. The most common comment-to-DM flow there is.",
                },
                {
                  name: "PRICE — the question",
                  body: "The post shows a product and invites PRICE comments. Each commenter gets a public reply confirming the question and a DM with the price and the link. The detail stays out of public.",
                },
                {
                  name: "GIVEAWAY — the entry",
                  body: "The post asks for a comment to enter. Every commenter gets the same DM confirming they are in, plus whatever link the giveaway needs. Here the trigger is every comment, not one keyword.",
                },
                {
                  name: "WAITLIST — the signup",
                  body: "The post opens a waitlist and asks for WAITLIST comments. The DM confirms the signup and carries the next step. Each keyword can carry its own DM, so different posts can run different flows at once.",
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
                  Ready-made starting points for three of these live on
                  the{" "}
                  <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                    templates page
                  </a>
                  : Giveaway, Free guide and Waitlist, each with its real
                  keyword. Pick one, edit the words to match your voice,
                  and test it from a second account before it goes live.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Setup ────────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Set it up in <em>10 minutes</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Connect Instagram",
                  body: "Sign in with the official Meta login and grant the three permissions. Your password stays with Meta; open-autoDM never sees it.",
                },
                {
                  n: "02",
                  title: "Pick post and keyword",
                  body: "Choose the post, set the keyword, and write the public reply and the DM with your link and reveal button.",
                },
                {
                  n: "03",
                  title: "Test, then turn it on",
                  body: "Comment the keyword from a second account and check the public reply, the DM and the button all arrive as written. Then switch it on.",
                },
              ].map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
              The wider guide to all five triggers is on{" "}
              <a href="/instagram-auto-dm" className="font-medium text-foreground underline underline-offset-4">
                Instagram Auto DM
              </a>
              , and the workflow view is on{" "}
              <a href="/instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                Instagram DM Automation
              </a>
              .
            </p>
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
              . The feature page for the same flow is{" "}
              <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                comment-to-DM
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
                Pick a keyword and let the comments answer <em>themselves</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first comment-to-DM flow live in minutes.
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
                  href="/auto-reply-instagram-comments"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See the public auto-reply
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
            <a href="/instagram-comment-to-dm" className="transition-colors hover:text-foreground">
              Comment to DM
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
