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
 * /auto-instagram-dm — SEO page (2026-12-01, addendum page 1).
 * Targets the "auto insta dm" query with an Instagram-specific,
 * trigger-types-in-focus angle, deliberately different copy from
 * /auto-dm. Trigger types verified in the code before writing:
 * comment_dm, reel_dm, dm_reply, story_reply and story_mention
 * (src/lib/automation/processWebhook.ts, flowGraph.ts,
 * editorSections.ts, NewAutomationModal.tsx). The reel_dm trigger
 * fires on a share of your Reel only and never filters on keywords
 * (processWebhook.ts). Works on Reels and regular posts; only the
 * DM-share trigger is Reel-specific. No testimonials, no ratings,
 * no invented numbers. Checkout is live, so the trial mention
 * states the live 15-day trial (Starter only), no card needed.
 */
const TITLE = "Auto Insta DM: Automatic DMs from Instagram Comments";
const DESCRIPTION =
  "Auto Insta DM sends a DM automatically when someone comments, shares, replies to a story or messages your keyword. Five trigger types, 1,000 DMs a month on Free, unlimited on paid plans.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/auto-instagram-dm" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/auto-instagram-dm",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "What is auto Insta DM?",
    a: "Auto Insta DM is a direct message Instagram sends for you when someone takes an action you chose: commenting a keyword on a Reel or post, sharing your Reel, replying to your story, mentioning you in a story, or messaging your keyword. open-autoDM watches for that trigger and sends the DM you prepared, through the official Meta API.",
  },
  {
    q: "Do I need my Instagram password?",
    a: "No. You connect with the official Meta login and grant exactly three permissions: basic profile access, managing messages and managing comments. open-autoDM never sees or stores your Instagram password. It runs on OpenDM's own Meta app, approved by Meta for Instagram.",
  },
  {
    q: "Does it work on Reels and posts?",
    a: "Yes. Comment-to-DM matches on the post ID with no media-type filter, so a keyword comment on a regular post triggers the same way as one on a Reel. Only the DM-share trigger is Reel-specific, because only Reels can be shared that way.",
  },
  {
    q: "What happens when someone shares my Reel?",
    a: "If you have a DM-share automation on that Reel, the share itself fires a DM to the person who shared it. No keyword is involved: a share is the trigger. The DM can carry your link, a thank-you, or a follow-up question, just like any other automation.",
  },
  {
    q: "Is there a DM limit?",
    a: "No. DMs are unlimited on paid plans — the Free plan includes 1,000 DMs a month — and automations are unlimited too. The safety caps still apply: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
  },
];

const TRIGGERS: { name: string; body: string }[] = [
  {
    name: "Keyword comment",
    body: "Someone comments your keyword on a Reel or post. They get a public reply under their comment and a DM with your link. This is the trigger most creators start with, and it works on Reels and regular posts alike.",
  },
  {
    name: "Every comment",
    body: "Instead of a keyword, you can answer every comment on a post. Useful for a launch post or a giveaway where every commenter should get the same DM, whatever they typed.",
  },
  {
    name: "Reel share",
    body: "Someone shares your Reel with a friend. The share itself fires a DM to the sharer, with no keyword involved. Sharing is the strongest signal a viewer can send, so it gets its own trigger.",
  },
  {
    name: "Story reply",
    body: "Someone replies to your story. Their reply routes to a story-reply automation, which answers in the DM thread that the reply opened. A story reply never fires a comment automation, and a comment never fires a story automation.",
  },
  {
    name: "Story mention",
    body: "Someone mentions your account in their own story. That mention fires its own automation, so you can thank them or send them something in return without watching stories all day.",
  },
  {
    name: "DM keyword",
    body: "Someone messages your account directly with a keyword, such as PRICE or LINK. The DM-keyword automation answers in that same thread. Plain DMs route only to DM-keyword automations, never to comment or story ones.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function AutoInstagramDmPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Auto Instagram DM", path: "/auto-instagram-dm" },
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
            <a href="/auto-instagram-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Auto Insta DM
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
            <span className="text-foreground">Auto Instagram DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Auto Insta DM: automatic DMs from Instagram <em>comments</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Auto Insta DM is a DM that Instagram sends for you the moment
              a viewer acts: commenting a keyword, sharing your Reel,
              replying to your story, or messaging you directly. You write
              the DM once, pick what triggers it, and every matching action
              after that answers itself, day or night, through the official
              Meta API. The Free plan is enough to start.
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
                The comments are the trigger: one keyword, one DM each.
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* ── What auto Insta DM means ─────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What auto Insta DM <em>means</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A creator ends a Reel with a call to action: comment LINK
                  and the guide is yours. Without automation, that promise
                  turns into hours of manual replying, and most commenters
                  never get their DM because no person can keep up with a
                  post that is taking off. Auto Insta DM keeps the promise
                  for you. The viewer acts, and the DM they were promised
                  arrives within moments, with the link they asked for.
                </p>
                <p>
                  The point is wider than comments. A viewer who shares your
                  Reel is telling a friend about you, a viewer who replies to
                  your story is already in a conversation with you, and a
                  viewer who messages you directly has walked up to your
                  door. Each of those actions is a trigger, and each one can
                  carry its own DM. That is the difference between a tool
                  that answers comments and a tool that answers your whole
                  audience.
                </p>
                <p>
                  Everything runs through the official Meta API on
                  OpenDM&apos;s own Meta app, approved by Meta for Instagram.
                  You connect with your own Meta login and grant exactly
                  three permissions: basic profile access, managing messages
                  and managing comments. No password is ever typed into
                  open-autoDM, and nothing runs through a browser bot
                  pretending to be you.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Keyword triggers ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Trigger types</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Keyword triggers: how they <em>work</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The keyword trigger is the one most creators use first.
                  You pick a post, choose a keyword such as GUIDE, and write
                  two messages: the public reply everyone sees under the
                  comment, and the DM with your link. When a comment matches
                  the keyword, both go out. The public reply shows every
                  other viewer that commenting works, which brings in more
                  comments, and the DM delivers the thing they asked for.
                </p>
                <p>
                  Matching is exact and case-insensitive: the comment has to
                  be the keyword on its own, so LINK matches and Link! matches,
                  but a sentence that happens to contain the word does not
                  fire the automation. That keeps the DM list clean: only
                  people who actually asked get a message. And because the
                  match is on the post ID, not the media type, it works the
                  same on a Reel and on a regular photo or carousel post.
                </p>
                <p>
                  Each automation pairs one post with its own keyword and its
                  own DM, so different keywords can send different things.
                  GUIDE can deliver your free guide while PRICE answers a
                  product question, each with its own message and button. If
                  you would rather answer everyone, the same automation can
                  be set to respond to every comment on the post instead of
                  only keyword matches. Ready-made starting points live on
                  the{" "}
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

        {/* ── DM-share trigger ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The share trigger</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The DM-share trigger: Reel shares turn into <em>DMs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A share is the strongest signal a viewer can send. They
                  did not just watch your Reel; they sent it to someone
                  else. The DM-share trigger answers that moment: when
                  someone shares your Reel, they get a DM from you. No
                  keyword is involved at all. A share is the trigger, and
                  the automation fires on every share of that Reel.
                </p>
                <p>
                  This is the only trigger that is Reel-specific, and the
                  reason is simple: only Reels get shared this way. The DM
                  itself is yours to write. A thank-you with your link works
                  well, so does a single question that starts a conversation
                  with your most enthusiastic viewers. Because the sharer
                  chose to spread your work, the DM lands as a reward, not
                  an interruption.
                </p>
                <p>
                  Pick the Reel the trigger watches, the same way you pick a
                  post for a comment automation, and write the DM. From then
                  on, every share of that Reel gets its answer. If you also
                  run a keyword automation on the same Reel, the two run
                  side by side: a comment fires the comment automation, a
                  share fires the share automation, and one action never
                  fires both.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Story replies and DM keywords ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">More triggers</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Story replies, story mentions and DM <em>keywords</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {TRIGGERS.slice(3).map((t) => (
                <Reveal key={t.name}>
                  <h3 className="font-heading text-lg font-semibold">{t.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The routing rule is strict on purpose: one event fires
                  exactly one trigger type. A story reply routes only to
                  story-reply automations, a plain DM only to DM-keyword
                  automations, and a comment only to comment automations. A
                  viewer is never answered twice for a single action, and a
                  DM-keyword automation never fires because someone happened
                  to comment.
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
                  title: "Pick the trigger",
                  body: "Choose a post and a keyword, a Reel for the share trigger, or a story-reply or DM-keyword automation. Then write the DM with your link or button.",
                },
                {
                  n: "03",
                  title: "Test, then turn it on",
                  body: "Comment or share from a second account and check the DM arrives as written. When it does, switch the automation on and every matching action answers itself.",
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
              The full walkthrough of the most common trigger lives on the{" "}
              <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                comment-to-DM page
              </a>
              , and the free plan comparison is on{" "}
              <a href="/free-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                free Instagram DM automation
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
              . The general guide to the same feature is{" "}
              <a href="/auto-dm" className="font-medium text-foreground underline underline-offset-4">
                auto DM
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
                Pick a trigger and let the next post answer <em>itself</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first keyword, share or story trigger live in minutes.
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
                  href="/auto-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Read the auto DM guide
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
            <a href="/auto-instagram-dm" className="transition-colors hover:text-foreground">
              Auto Insta DM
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
