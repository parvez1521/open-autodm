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
 * /for-creators — landing page for creators (SEO pass, 2026-12-01).
 * Only shipped product facts: Free ₹0, 1 account, 1,000 DMs a month and
 * unlimited automations; Starter ₹299 / Growth ₹499 / Pro ₹799;
 * 15-day no-card trial on the Starter plan;
 * official Meta API, exactly three permissions, approved by Meta for
 * Instagram. Templates named here are the three real ones (Giveaway,
 * Free guide, Waitlist); PRICE is an example keyword only, never a
 * shipped template. No testimonials, no ratings, no invented numbers.
 */
const TITLE = "Instagram DM Automation for Creators";
const DESCRIPTION =
  "When someone comments your keyword, OpenDM sends them your guide, preset or link in a DM. Free plan: 1 account, 1,000 DMs a month and unlimited automations.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for-creators" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/for-creators",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Do I need a VA to answer my DMs?",
    a: "No. The automation answers the repetitive part for you: when a follower comments your keyword, they get a public reply and a DM with your link, day or night. You still handle the real conversations yourself, but you no longer spend your evening copy-pasting the same link to dozens of people.",
  },
  {
    q: "Will automation get my account flagged?",
    a: "OpenDM connects through the official Meta API with your own Meta login and exactly three permissions: basic profile access, managing messages and managing comments. It never asks for your Instagram password and never runs a browser bot. Built-in safety caps apply on every plan, including Free: at most 180 DMs per hour, the 24-hour messaging window checked before every send, one DM per person per automation per day, and a traffic guard that pauses sending when volume spikes.",
  },
  {
    q: "Can I deliver a PDF or preset automatically?",
    a: "Yes, by link. The DM carries a link or button to your file, hosted wherever you already host it, such as your own site or a file host. OpenDM does not send file attachments in the DM; it sends the link, plus an optional follow-up question so you can learn what the person wants next.",
  },
  {
    q: "Does it work on Reels and posts?",
    a: "Yes. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular post can trigger the same automation. Only the DM-share trigger is Reel-specific.",
  },
  {
    q: "What if my Reel goes viral? Does Free stop sending?",
    a: "No — not until the Free plan's 1,000 DMs a month are used. Automations are unlimited, so a viral Reel does not switch the automation off; the DM allowance is 1,000 a month on Free and unlimited on paid plans. The safety caps still apply either way: at most 180 DMs per hour, the 24-hour messaging window, and one DM per person per automation per day.",
  },
];

const WORKFLOWS: { keyword: string; title: string; body: string; caption: string }[] = [
  {
    keyword: "GUIDE",
    title: "Deliver a lead magnet",
    body: "You post a Reel about your free guide, checklist or template and end it with one line: comment GUIDE and I will send it to you. Every comment with that word gets a public reply and a DM carrying your download link. The post keeps collecting leads for weeks after you filmed it, and nobody waits on you to wake up and reply.",
    caption: "Caption: Comment GUIDE and I will send you the free checklist.",
  },
  {
    keyword: "PRICE",
    title: "Answer product enquiries",
    body: "Price questions are buying intent, and they arrive in waves every time a product Reel takes off. Set PRICE as your keyword and the automation replies publicly so other viewers see an answer exists, then DMs the details privately. Note that PRICE is a keyword you type yourself: the shipped templates are Giveaway, Free guide and Waitlist.",
    caption: "Caption: Comment PRICE and I will DM you the details.",
  },
  {
    keyword: "WAITLIST",
    title: "Build a waitlist",
    body: "Launching a course, a preset pack or a community soon? A waitlist automation turns launch-day curiosity into a list you own. Commenters get a DM confirming they are on the list and, if you want, one follow-up question about what they are waiting for. When launch day comes, you already know who to message first.",
    caption: "Caption: Comment WAITLIST to join before launch.",
  },
];

const STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Someone comments",
    body: "A viewer comments your keyword on your Reel or post. It can be the exact word, and you can also choose to respond to every comment on a post instead of only keyword matches.",
  },
  {
    n: "02",
    title: "Public reply",
    body: "OpenDM replies publicly under their comment, for example telling them the link is on its way. Other viewers see that commenting works, which brings in more comments.",
  },
  {
    n: "03",
    title: "Private DM",
    body: "The commenter gets a DM with your link or button, plus an optional follow check or a follow-up question. The DM goes out through the official Meta API, inside the 24-hour messaging window.",
  },
  {
    n: "04",
    title: "Delivered, and tracked",
    body: "Your analytics show which posts and keywords produced comments and DMs, so your next Reel repeats what actually worked instead of guessing.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function ForCreatorsPage() {
  const free = PLANS.find((p) => p.id === "free");
  const growth = PLANS.find((p) => p.id === "creator-pro");

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "For Creators", path: "/for-creators" },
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
            <a href="/for-creators" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              For Creators
            </a>
            <a href="/for-agencies" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
              For Agencies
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
            <span className="text-foreground">For Creators</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Your Reel keeps working after you post it.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              When someone comments your keyword, OpenDM sends them your guide,
              preset, checklist or link in a DM, automatically. No copy-paste
              at 2am, no missed leads in the comments.
            </p>
            <p className="mt-4 text-sm font-medium leading-relaxed">
              Free plan: 1 Instagram account, 1,000 DMs a month and unlimited automations. No card needed.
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

        {/* ── Three workflows ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Three workflows</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                One keyword turns comments into <em>conversations</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                Every workflow below works the same way: a viewer comments a
                word, gets a public reply, and receives a DM with the link.
                The difference is only what the DM carries. Pick the workflow
                that matches the post, set the keyword, and the post starts
                doing the follow-up for you. Two of these, GUIDE and WAITLIST,
                are shipped templates you can start from; PRICE is a keyword
                you type yourself when a post is selling something.
              </p>
            </Reveal>
            <div className="mt-12 space-y-10">
              {WORKFLOWS.map((w) => (
                <Reveal key={w.keyword}>
                  <p className="font-accent text-lg italic text-muted-foreground">
                    Comment <span className="font-semibold not-italic text-foreground">{w.keyword}</span>
                  </p>
                  <h3 className="mt-2 font-heading text-xl font-semibold">{w.title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{w.body}</p>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">Example. </span>
                    {w.caption}
                  </p>
                </Reveal>
              ))}
            </div>
            <p className="mt-10 text-sm text-muted-foreground">
              See all three shipped templates on the{" "}
              <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                templates page
              </a>
              , and how the trigger itself works on{" "}
              <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                comment-to-DM
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── How it works ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How it works</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                From comment to DM in <em>four steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 space-y-10">
              {STEPS.map((step) => (
                <Reveal key={step.n}>
                  <div className="flex gap-5">
                    <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                    <div>
                      <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Setup is the same shape: connect Instagram with the official
              Meta login, pick the post, choose the keyword, write the two
              messages. Test it from a second account before the post goes
              live, so the first real commenter gets the right DM.
            </p>
          </div>
        </section>

        {/* ── Safety ───────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Built to protect the account that <em>earns</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Your Instagram account is the business, so the automation
                  is built around Meta&apos;s rules rather than around them.
                  OpenDM connects through the official Meta API using your
                  own Meta login, and you grant exactly three permissions:
                  basic profile access, managing messages and managing
                  comments. OpenDM never sees or stores your Instagram
                  password, and it never runs a browser bot pretending to
                  be you. The connection is approved by Meta for Instagram.
                </p>
                <p>
                  Sending itself is capped on every plan, including Free.
                  At most 180 DMs go out per hour. The 24-hour messaging
                  window is checked before every send, and private replies
                  go out within 7 days of the comment. Each automation sends
                  at most one DM per person per day, so a follower who
                  comments twice does not get spammed. A traffic guard
                  pauses sending automatically when volume spikes, for
                  example when a Reel suddenly takes off at midnight.
                </p>
              </div>
              <ul className="mt-8 space-y-3">
                {[
                  "At most 180 DMs per hour, on every plan including Free",
                  "24-hour messaging window checked before every send",
                  "One DM per person per automation per day",
                  "Traffic guard pauses sending on sudden spikes",
                ].map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ── Creator Studio ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Creator Studio</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The next Reel starts in the <em>same console</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The automation answers comments, but the Reel still has to
                  earn them. Creator Studio sits in the same console as your
                  automations, so the loop from idea to DM never leaves one
                  screen. Script Writer drafts three hooks for your topic and
                  a timestamped script that ends on the keyword, so the call
                  to action lands exactly where the viewer is ready to type
                  it.
                </p>
                <p>
                  On the Free plan, AI drafting is included at 20 messages a
                  month and Script Writer at 10 scripts a month, alongside
                  the limited Creator Studio. Paid plans raise those limits:
                  Starter includes 100 AI drafts and 50 scripts a month,
                  Growth 500 and 300, and Pro 2,000 and 1,000. Follow-ups
                  are metered the same way: 100 a month on Free, 500 on
                  Starter, 2,500 on Growth and 10,000 on Pro.
                </p>
                <p>
                  The practical shape is simple. Write the script in the
                  Studio, film the Reel, set the keyword automation on the
                  post, and the comments answer themselves while you plan
                  the next video.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pricing nudge ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Start free. Pay only when you <em>grow</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  One account is free, with 1,000 DMs a month and unlimited automations, and that is enough for most creators starting
                  out. There is no card asked upfront, and the Free plan
                  covers the whole loop: comment, reply, DM, analytics.
                </p>
                <p>
                  The moment a second account appears, for example a second
                  page or a brand page you also run, that is when a paid plan
                  earns its keep. Growth connects 3 accounts at{" "}
                  {growth ? inr(growth.prices.INR.monthlyMinor) : "₹499"} a
                  month, with 90-day data retention on Starter and 365 days
                  on Growth, more AI drafting and more follow-ups. The Starter plan starts with a 15-day free trial, no card upfront, and a trial that ends simply moves
                  you back to Free: settings are kept, paid-only features
                  pause, and you are never silently charged.
                </p>
                <p>
                  {free
                    ? `Free stays ${inr(free.prices.INR.monthlyMinor)}`
                    : "Free stays ₹0"}
                  , and the full comparison is on the{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing page
                  </a>
                  . Agencies running several client accounts can read the{" "}
                  <a href="/for-agencies" className="font-medium text-foreground underline underline-offset-4">
                    agencies page
                  </a>
                  .
                </p>
              </div>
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
                Your next Reel could answer its own <em>comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your first
                keyword live in minutes. One account, 1,000 DMs a month, no card.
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
                  href="/features/comment-to-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  How comment-to-DM works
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
            <a href="/for-creators" className="transition-colors hover:text-foreground">
              For Creators
            </a>
            <a href="/for-agencies" className="transition-colors hover:text-foreground">
              For Agencies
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
