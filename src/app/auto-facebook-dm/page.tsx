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
 * /auto-facebook-dm — SEO page (2026-12-01, addendum page 2).
 * Facebook Page comment-to-DM, verified in the code before writing
 * (src/lib/automation/processFacebookJob.ts,
 * src/lib/facebook/processFacebookWebhook.ts,
 * src/lib/automation/keywordMatch.ts): comment triggers go out as
 * private replies within 7 days of the comment, DM triggers within
 * the 24-hour messaging window, 180 DMs per hour per Page, keyword
 * matching is exact standalone and case-insensitive, *ANY* matches
 * any comment and is the default for a new automation, the public
 * reply is posted only when public replies are switched on, and
 * dedupe is one private reply per comment (a second comment from
 * the same person can trigger again). Facebook v1 has NO traffic
 * guard and NO ask-to-follow gate, so neither is claimed here.
 * Facebook App Review was submitted 1 Dec 2026 and is IN PROGRESS,
 * not approved: no Meta-approval wording appears in any
 * Facebook context on this page. No testimonials, no ratings, no
 * invented numbers. Checkout is live, so the trial mention
 * states the live 15-day trial (Starter only), no card needed.
 */
const TITLE = "Auto Facebook DM: Comment-to-DM for Facebook Pages";
const DESCRIPTION =
  "Auto Facebook DM answers comments on your Facebook Page with a public reply and a DM. Exact keyword matching, *ANY* for every comment, 180 DMs an hour, 1,000 DMs a month on Free, unlimited on paid plans.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/auto-facebook-dm" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/auto-facebook-dm",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Does it work on Facebook Pages?",
    a: "Yes. Auto Facebook DM runs on your connected Facebook Page: a comment on the Page's post gets a public reply and a DM with your link. Facebook approval is currently in progress with Meta — the feature is live on OpenDM and works on connected Pages.",
  },
  {
    q: "Do I need my own Meta app?",
    a: "No. You connect your Facebook Page through OpenDM's own Meta app — there is no app of your own to build or submit. The same app is approved by Meta for Instagram, which is a separate approval from the Facebook review now in progress.",
  },
  {
    q: "What keywords can I use?",
    a: "Any word you choose, such as GUIDE or LINK. Matching is exact and case-insensitive: the comment has to be the keyword on its own, so GUIDE matches and Guide! matches, but a sentence that happens to contain the word does not fire. You can also use *ANY*, which matches every comment.",
  },
  {
    q: "Does it reply to every comment?",
    a: "Only if the keyword is *ANY* or matches. A keyword automation fires when a comment is the keyword on its own. With *ANY* as the keyword, every comment on the post gets a reply and a DM. A comment that matches no keyword gets nothing.",
  },
  {
    q: "Is there a DM limit?",
    a: "No. DMs are unlimited on paid plans — the Free plan includes 1,000 DMs a month — and automations are unlimited too. The safety caps still apply: at most 180 DMs per hour per Page, the private-reply window of 7 days for comments and the 24-hour messaging window for DM triggers.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function AutoFacebookDmPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Auto Facebook DM", path: "/auto-facebook-dm" },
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
            <a href="/auto-facebook-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Auto Facebook DM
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
            <span className="text-foreground">Auto Facebook DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Auto Facebook DM: comment-to-DM for your Facebook <em>Page</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Auto Facebook DM answers comments on your Facebook Page
              automatically. A viewer comments your keyword on a post, and
              they get a public reply under their comment and a DM with your
              link. Set it up once, and every matching comment after that
              answers itself. Facebook approval is currently in progress
              with Meta — the feature is live on OpenDM and works on
              connected Pages.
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
        </section>

        {/* ── What auto Facebook DM is ─────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What auto Facebook DM <em>is</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A Facebook post that takes off collects comments faster
                  than any person can answer. Auto Facebook DM closes that
                  gap. You pick a post on your Page, choose a keyword such
                  as LINK, and write the DM. From then on, every comment
                  that is the keyword gets a public reply and a DM carrying
                  your link, guide or offer, without you watching the post.
                </p>
                <p>
                  The two-part answer matters. The public reply shows every
                  other viewer that commenting works, which keeps the thread
                  warm and brings in more comments. The DM is where the
                  link actually lands, privately, with the person who asked
                  for it. A post that used to end at the comment becomes a
                  conversation that starts itself.
                </p>
                <p>
                  It works on a connected Page: you connect the Page through
                  OpenDM&apos;s own Meta app, and the automations run on
                  that Page&apos;s posts. There is no app of your own to
                  build or submit, and no password is ever typed into
                  open-autoDM.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── How it works on your Page ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How it works</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How it works on your <em>Page</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Comment lands",
                  body: "A viewer comments on the Page's post. open-autoDM checks the comment against the automation's keyword, exactly and case-insensitively.",
                },
                {
                  n: "02",
                  title: "Public reply",
                  body: "If public replies are switched on for the automation, a short reply is posted under the comment, so the thread shows that commenting works.",
                },
                {
                  n: "03",
                  title: "DM goes out",
                  body: "The commenter gets a DM as a private reply to their comment, carrying your message and link or button. The DM can also offer a reveal button that sends the link on tap.",
                },
              ].map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The DM goes out as a private reply to the comment itself,
                  which is the channel Meta built for comment-to-DM. A
                  comment-triggered DM is valid for 7 days after the
                  comment, so a comment from a few days ago can still be
                  answered. A second comment from the same person can
                  trigger again: the rule on Facebook is one private reply
                  per comment, not one DM per person, so each new comment is
                  a new chance to answer.
                </p>
                <p>
                  Facebook automations also answer incoming DMs. If someone
                  messages the Page directly with a keyword you chose, a
                  DM-keyword automation answers in that thread, within the
                  24-hour messaging window. The two triggers stay separate:
                  a comment never fires a DM automation, and a DM never
                  fires a comment automation.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Keywords ─────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Keywords</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Keywords: exact match and <em>*ANY*</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Keyword matching on Facebook is exact and
                  case-insensitive. The comment has to be the keyword on its
                  own: GUIDE matches, Guide! matches, and a leading hashtag
                  is ignored, but a sentence that happens to contain the
                  word does not fire the automation. That keeps the DM list
                  clean. Only people who actually asked get a message, and a
                  passing mention in a longer comment does not trigger one
                  by accident.
                </p>
                <p>
                  The special keyword *ANY* matches every comment. It is
                  also the default: a new Facebook comment automation saved
                  without keywords is stored with *ANY*, so it can never sit
                  there silently matching nothing. *ANY* is the right choice
                  for a giveaway or a launch post where every commenter
                  should get the same DM, whatever they typed.
                </p>
                <p>
                  You can also list words that must never trigger, so a
                  comment containing one of them is skipped even if it also
                  contains the keyword. Each automation pairs a post with
                  its own keyword and its own DM, so GUIDE can deliver your
                  guide on one post while LINK sends your product page on
                  another, each with its own message.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Set it up ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Set it up on your <em>Page</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Connect your Page",
                  body: "Connect the Facebook Page through OpenDM's own Meta app. No app of your own to build, and no password typed into open-autoDM.",
                },
                {
                  n: "02",
                  title: "Pick a post and a keyword",
                  body: "Choose the post, set the keyword or *ANY* for every comment, and write the public reply and the DM with your link or button.",
                },
                {
                  n: "03",
                  title: "Test, then turn it on",
                  body: "Comment from a second account and check the reply and DM arrive as written. When they do, switch the automation on and every matching comment answers itself.",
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
              The Instagram version of the same flow, with its own trigger
              types, is on the{" "}
              <a href="/auto-instagram-dm" className="font-medium text-foreground underline underline-offset-4">
                auto Instagram DM page
              </a>
              , and the general mechanics are on{" "}
              <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                comment-to-DM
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
                Safety: windows and caps on your <em>Page</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Every send is checked before it goes out. A comment from
                  more than 7 days ago is outside the private-reply window
                  and is skipped, and a DM-triggered reply is only sent
                  inside the 24-hour messaging window. At most 180 DMs go
                  out per hour per Page, and if the Page is paused after a
                  policy block, sending stops until the pause lifts. People
                  who opt out are suppressed and never messaged again.
                </p>
                <p>
                  Two honest limits of the current Facebook version are
                  worth knowing. There is no ask-to-follow gate on Facebook,
                  because Facebook&apos;s profile API has no signal for
                  whether someone follows the Page. And there are no
                  scheduled follow-ups for Facebook yet: the DM and its
                  reveal-button responses are what the automation sends.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    What to avoid anywhere: tools that ask for your Facebook
                    password or run browser bots that pretend to be your
                    Page. Those are the patterns that get Pages restricted.
                    None of them is how this works.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Instagram vs Facebook ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Compare</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Instagram vs <em>Facebook</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The idea is the same on both: a comment with your keyword
                  gets a public reply and a DM. The details differ. On
                  Instagram the trigger set is wider, with Reel shares,
                  story replies and story mentions alongside comments and DM
                  keywords. On Facebook the triggers are comment-to-DM and
                  DM keywords, and the DM goes out as a private reply to the
                  comment.
                </p>
                <p>
                  The caps differ too. Instagram checks the 24-hour window
                  before every send and limits one person to 1 DM per
                  automation per day, with a traffic guard that pauses
                  sending on spikes. Facebook caps at 180 DMs per hour per
                  Page, uses the 7-day private-reply window for comments,
                  and dedupes per comment: one private reply per comment,
                  with a second comment from the same person able to trigger
                  again.
                </p>
                <p>
                  If your audience lives on both, run both. The Instagram
                  triggers are on the{" "}
                  <a href="/auto-instagram-dm" className="font-medium text-foreground underline underline-offset-4">
                    auto Instagram DM page
                  </a>
                  . Both run from the same console, on the same plans, with
                  1,000 DMs a month on Free (unlimited on paid plans) and unlimited automations on every tier.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Plans ────────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Plans: Free to <em>start</em>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Start Free and put a comment-to-DM automation on your Page
                today. Move up when you add accounts or teammates. Automations stay unlimited on every tier and DMs are unlimited on paid plans (1,000 a month on Free). The Starter plan starts with a 15-day free trial, no card needed.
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
              . Agencies running several client Pages can start on{" "}
              <a href="/for-agencies" className="font-medium text-foreground underline underline-offset-4">
                the agencies page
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
                Your Page could answer its own <em>comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect your Page, and put your
                first keyword live in minutes.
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
                  href="/auto-instagram-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Compare with Instagram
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
            <a href="/auto-facebook-dm" className="transition-colors hover:text-foreground">
              Auto Facebook DM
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
