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

/**
 * /features/comment-to-dm — feature page (Child C, 2026-12-01).
 * How comment-to-DM works in 4 steps, what it can trigger, what
 * the DM itself carries, safety caps, who it is for, and a plans
 * nudge. Only shipped product facts: official Meta API with
 * exactly three permissions, works on Reels and regular posts,
 * story replies and DM keywords are separate shipped triggers
 * (verified in src/lib/automation/editorSections.ts and
 * flowGraph.ts), the DM carries a link or button plus text, never
 * a file attachment, caps are 180 DMs/hour, the 24-hour window
 * checked before every send, 1 DM per person per automation per
 * day, Private Replies within 7 days. No testimonials, no
 * ratings, no invented numbers. Checkout is live, so the trial
 * mention states the live 30-day trial, no card needed.
 */
const TITLE = "Comment-to-DM Automation: How It Works";
const DESCRIPTION =
  "Comment-to-DM automation in four steps: connect Instagram, pick a post, choose a keyword, write the DM. Works on Reels and posts, with safety caps on every plan.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/features/comment-to-dm" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/features/comment-to-dm",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Does it work on posts as well as Reels?",
    a: "Yes. Comment-to-DM matches on the post ID with no media-type filter, so a keyword comment on a regular post triggers the same way as one on a Reel. Only the DM-share trigger is Reel-specific.",
  },
  {
    q: "Can different keywords send different DMs?",
    a: "Yes. Each automation pairs a post with its own keyword, its own public reply and its own DM, so a comment saying GUIDE can receive your guide while a comment saying GIVEAWAY receives your entry link.",
  },
  {
    q: "What if someone comments twice?",
    a: "They still get one DM. open-autoDM sends at most 1 DM per person per automation per day, so a second comment on the same post does not produce a second DM that day.",
  },
  {
    q: "Do I need my own Meta app?",
    a: "No. You connect through open-autoDM's own Meta app, approved by Meta for Instagram, using your own Meta login. You grant exactly three permissions: basic profile access, managing messages and managing comments. open-autoDM never sees or stores your Instagram password.",
  },
  {
    q: "Is there a DM limit?",
    a: "No. DMs are unlimited on paid plans — the Free plan includes 1,000 DMs a month — and automations are unlimited too. The built-in safety caps still apply: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
  },
];

const HOW_STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Connect Instagram",
    body: "Sign in with the official Meta login and grant three permissions: basic profile access, managing messages and managing comments. No password is typed into open-autoDM, and nothing runs through a browser bot.",
  },
  {
    n: "02",
    title: "Pick a post",
    body: "Choose the Reel or regular post the automation watches. One automation watches one post, so each post can carry its own keyword and its own DM.",
  },
  {
    n: "03",
    title: "Choose a keyword",
    body: "Set the word commenters type, for example GUIDE. You can also choose to respond to every comment on the post instead of only keyword matches. Then write the public reply everyone sees under the comment.",
  },
  {
    n: "04",
    title: "Write the DM and test it",
    body: "Write the DM: confirm what the person asked for, deliver the link or button, and ask one follow-up question if you want one. Then test from a second account before the post goes live, so you see exactly what a commenter sees.",
  },
];

const TRIGGERS: { title: string; body: string }[] = [
  {
    title: "A keyword comment on a Reel or post",
    body: "The main trigger. Someone comments the keyword you chose, and they get a public reply plus a DM. Works on Reels and regular posts alike, because matching is done by post ID.",
  },
  {
    title: "Every comment on a post",
    body: "If you choose, an automation can respond to every comment on a post instead of only keyword matches. Useful for launch posts where every comment is interest worth answering.",
  },
  {
    title: "A reply to your story",
    body: "Story replies are a separate shipped trigger: when someone replies to your story, open-autoDM can answer in DM. It is set up as its own automation, not as part of a comment-to-DM one.",
  },
  {
    title: "A keyword sent in a DM",
    body: "DM keywords are a separate shipped trigger too. When someone messages your account with a keyword, for example WAITLIST, they can receive the prepared reply. The Waitlist template is built on this trigger.",
  },
];

const WHO: { title: string; body: string; href: string; link: string }[] = [
  {
    title: "Creators",
    body: "A Reel that promises a guide, preset or checklist keeps delivering after you post it, without an evening spent copying links.",
    href: "/for-creators",
    link: "DM automation for creators",
  },
  {
    title: "Agencies",
    body: "One console for every client account, with per-client automations and keywords, and a Free plan to test the flow on one account first.",
    href: "/for-agencies",
    link: "Automation for agencies",
  },
  {
    title: "Businesses",
    body: "Price questions, booking enquiries and product links all start in the comments and land in a DM conversation while the interest is warm.",
    href: "/pricing",
    link: "See the plans",
  },
];

export default function CommentToDmFeaturePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features/comment-to-dm" },
          { name: "Comment-to-DM", path: "/features/comment-to-dm" },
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
            <a href="/features/comment-to-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Comment-to-DM
            </a>
            <a href="/templates" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              Templates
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
            <span className="text-foreground">Comment-to-DM</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Comment-to-DM Automation: How It Works
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Comment-to-DM is the loop at the heart of open-autoDM. Someone
              comments a keyword on your Reel or post, they get a public
              reply under their comment so the thread looks alive, and they
              get a DM carrying your link. You set it up once, and every
              matching comment after that answers itself, through the
              official Meta API.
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
                href="/templates"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Start from a template
              </a>
            </div>
          </Reveal>
        </section>

        {/* ── How it works ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How it works</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Four steps from comment to <em>DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {HOW_STEPS.map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── What you can trigger ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Triggers</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What you can <em>trigger</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {TRIGGERS.map((t) => (
                <Reveal key={t.title}>
                  <h3 className="font-heading text-lg font-semibold">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── The DM itself ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The DM itself</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What the DM <em>carries</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The DM is short on purpose. It confirms what the person
                  asked for, it carries a link or a button to the guide,
                  offer or next step, and it can ask one follow-up question.
                  It carries text and a link, not a file attachment, so your
                  guide or checklist lives at a link you send.
                </p>
                <p>
                  Two options sit around the DM. An optional follow check can
                  ask the commenter to follow your account before the link is
                  revealed, and an optional follow-up question can start a
                  conversation after the link lands. Follow-ups are metered:
                  100 per month on the Free plan, 500 on Starter, 2,500 on
                  Growth and 10,000 on Pro. A good delivery DM and a bad one
                  are shown side by side on the{" "}
                  <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                    lead magnet delivery page
                  </a>
                  .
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
                Built-in caps on <em>every plan</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <ul className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {[
                  {
                    title: "180 DMs per hour",
                    body: "Sending never exceeds 180 DMs in an hour, on any plan including Free.",
                  },
                  {
                    title: "24-hour window checked",
                    body: "The 24-hour messaging window is checked before every send, and Private Replies run within 7 days of the comment.",
                  },
                  {
                    title: "1 DM per person per day",
                    body: "Each automation sends at most 1 DM per person per day, so repeat comments do not stack up into repeat DMs.",
                  },
                  {
                    title: "Traffic guard",
                    body: "If volume spikes suddenly, a traffic guard pauses sending automatically until it settles.",
                  },
                ].map((s) => (
                  <li key={s.title} className="flex gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                    <div>
                      <h3 className="font-heading text-[15px] font-semibold">{s.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[15px] leading-relaxed text-muted-foreground">
                These caps protect your account, not your invoice. DMs are unlimited on paid plans (1,000 a month on Free) and automations are unlimited on every plan, so a Reel that goes
                viral is a good day, not a bigger bill, and the caps are the
                same on Free as on Pro.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Who it is for ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Who it is for</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Who comment-to-DM is <em>for</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WHO.map((w) => (
                <Reveal key={w.title}>
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h3 className="font-heading text-lg font-semibold">{w.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{w.body}</p>
                    <p className="mt-4 text-sm">
                      <a href={w.href} className="font-medium text-foreground underline underline-offset-4">
                        {w.link}
                      </a>
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Plans nudge ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Start free, move up when you add <em>accounts</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment-to-DM runs on the Free plan at ₹0: one Instagram
                  account, 1,000 DMs a month and unlimited automations, no card
                  needed. Paid plans add accounts, from ₹299 a month, and
                  more AI drafting, Script Writer and follow-ups. Every paid
                  plan begins with a 30-day free trial, no card upfront. See the full comparison on the{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing page
                  </a>
                  , or read how a free plan compares with other tools on the{" "}
                  <a href="/free-instagram-dm-automation" className="font-medium text-foreground underline underline-offset-4">
                    free automation page
                  </a>
                  .
                </p>
              </div>
              <ul className="mt-8 space-y-3">
                {[
                  "Free ₹0: 1 account, 1,000 DMs a month and unlimited automations",
                  "Growth ₹500 a month: 3 accounts",
                  "Pro ₹799 a month: 5 accounts",
                ].map((line) => (
                  <li key={line} className="flex gap-3 text-[15px] leading-relaxed">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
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
                Your next post could answer its own <em>comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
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
                  href="/templates"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Browse the templates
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
            <a href="/features/comment-to-dm" className="transition-colors hover:text-foreground">
              Comment-to-DM
            </a>
            <a href="/templates" className="transition-colors hover:text-foreground">
              Templates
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
