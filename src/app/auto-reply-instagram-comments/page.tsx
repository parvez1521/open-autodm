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
 * /auto-reply-instagram-comments — SEO page (batch 2, 2026-12-02, page 5).
 * "Auto Reply Instagram Comments" with the public auto-reply angle:
 * the public reply and the DM follow-up as two messages with
 * different jobs, why public replies matter, matching rules, and
 * when to answer every comment vs a keyword. Distinct from
 * /instagram-comment-to-dm (the full flow deep dive) by focusing on
 * the reply itself. Facts verified in code: public reply goes under
 * the comment; keyword matching is exact and case-insensitive;
 * comment triggers match on the post ID with no media-type filter;
 * caps are 180 DMs/hour, 24-hour window, 1 DM per person per
 * automation per day. No testimonials, no ratings, no invented
 * numbers. Checkout is live, so trial mentions state the live
 * 15-day trial on Starter, no card needed.
 */
const TITLE = "Auto Reply Instagram Comments: Public Replies That Start DMs";
const DESCRIPTION =
  "Auto reply to Instagram comments with a public reply and a DM follow-up. Answer every keyword comment instantly, show viewers commenting works, 1,000 DMs a month on Free, unlimited on paid plans.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/auto-reply-instagram-comments" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/auto-reply-instagram-comments",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "What is auto reply for Instagram comments?",
    a: "Auto reply answers a comment for you the moment it arrives: a public reply under the comment, and a DM with your link when the comment matches a keyword. You write both messages once, pick the post and the keyword, and every matching comment after that is answered the same way.",
  },
  {
    q: "Does the commenter get a public reply and a DM?",
    a: "Yes, when the comment matches a keyword. The public reply is what everyone sees under the comment, and the DM is where the link or answer arrives. Both go out for the same comment, and each has a different job: the reply shows the comment worked, the DM delivers what was asked for.",
  },
  {
    q: "Which comments get an auto reply?",
    a: "You choose: only comments that match your keyword, or every comment on the post. Keyword matching is exact and case-insensitive — the comment has to be the keyword on its own. Answering every comment suits a launch post or a giveaway where every commenter should get the same DM.",
  },
  {
    q: "Does auto reply work on regular posts or only Reels?",
    a: "It works on both. The trigger matches on the post ID with no media-type filter, so a keyword comment on a photo or carousel post gets the same reply as one on a Reel. Only the DM-share trigger is Reel-specific, because only Reels can be shared that way.",
  },
  {
    q: "Is auto reply safe for my account?",
    a: "It runs through the official Meta API on OpenDM's own Meta app, approved by Meta for Instagram. You never type your Instagram password into open-autoDM. Built-in caps apply on every plan: at most 180 DMs per hour, the 24-hour messaging window checked before every send, and 1 DM per person per automation per day.",
  },
  {
    q: "How much does auto reply cost?",
    a: "The Free plan is ₹0 and includes 1,000 DMs a month and unlimited automations for one Instagram account. Paid plans are Starter ₹299, Growth ₹499 and Pro ₹799 per month, for more accounts, unlimited DMs and more AI drafting and follow-ups. The Starter plan starts with a 15-day free trial, no card needed.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function AutoReplyInstagramCommentsPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Auto Reply Instagram Comments", path: "/auto-reply-instagram-comments" },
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
            <a href="/auto-reply-instagram-comments" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
              Auto Reply Comments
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
            <span className="text-foreground">Auto Reply Instagram Comments</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Auto Reply Instagram Comments: every comment gets an <em>answer</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Auto reply answers a comment the moment it arrives: a public
              reply under the comment that everyone can see, and a DM
              with your link when the comment matches a keyword. Two
              messages, two jobs — the reply shows commenting works, the
              DM delivers what was asked for. The Free plan is enough to
              start.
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
                The reply is public: every viewer sees that commenting gets an answer.
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* ── Two messages ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Two messages</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The reply and the DM do <em>different</em> jobs
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The public reply is for everyone else. It appears under
                  the comment, visible to every viewer of the post, and it
                  says one thing: this comment was seen, and commenting
                  works. A viewer who is deciding whether to comment reads
                  those replies first. If every comment has an answer, the
                  next viewer comments too. If comments sit unanswered,
                  the next viewer scrolls on.
                </p>
                <p>
                  The DM is for the commenter alone. It carries the thing
                  they asked for — the guide, the link, the price — plus a
                  reveal button they tap to see it. It is private on
                  purpose: a link or a price does not belong in public,
                  and a DM is where a conversation can start. The public
                  reply points at the DM without giving anything away, and
                  the DM delivers without an audience.
                </p>
                <p>
                  Both go out for the same comment, and neither replaces
                  the other. A DM with no public reply is invisible to the
                  next viewer, so the post looks unanswered even while DMs
                  are going out. A public reply with no DM never delivers
                  anything, so the commenter got a nod and nothing else.
                  The pair is the whole feature.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Which comments ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Matching</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Which comments get a <em>reply</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  You choose between two modes. Keyword mode answers only
                  comments that match your keyword, and matching is exact
                  and case-insensitive: the comment has to be the keyword
                  on its own, so LINK matches and Link! matches, but a
                  sentence that happens to contain the word does not fire.
                  That keeps the DM list clean — only people who actually
                  asked get a message.
                </p>
                <p>
                  Every-comment mode answers every comment on the post,
                  whatever it says. It suits a launch post or a giveaway
                  where every commenter should get the same DM, because
                  the entry itself is the comment. The public reply is the
                  same in both modes; the difference is only who gets the
                  DM.
                </p>
                <p>
                  The trigger matches on the post ID, not the media type,
                  so both modes work the same on a Reel and on a regular
                  photo or carousel post. One automation watches one post,
                  so different posts can run different keywords and
                  different replies at the same time.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Why public replies matter ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why it matters</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why the public reply <em>matters</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A comments section with answers looks alive, and a
                  comments section without them looks abandoned. Viewers
                  read the replies before they comment: a post where every
                  comment has an answer tells the next viewer that their
                  comment will be seen too. That is the whole mechanism —
                  replies bring comments, and comments bring replies.
                </p>
                <p>
                  Speed is the other half. A commenter who asked for your
                  link is warm right now; an hour later they have scrolled
                  on. An automatic reply arrives while the post is still
                  on their screen, and the DM arrives with it. Manual
                  replying cannot keep that pace when a post takes off and
                  hundreds of comments arrive in an evening.
                </p>
                <p>
                  Consistency is the third part. A manual reply depends on
                  who is awake and how busy the day is; an automatic reply
                  answers the same way at 3 in the morning as at 3 in the
                  afternoon. The reply text is the one you wrote and
                  tested, every time, for every commenter.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Writing replies ──────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Writing replies</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Writing replies that do not read like <em>robots</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A good public reply is short and specific to the
                  keyword. It confirms the comment, names what is coming,
                  and points at the DM: the link is on its way to your
                  inbox. It does not paste the link itself — the link
                  belongs in the DM, behind the reveal button the viewer
                  taps. A reply that tries to do the DM&apos;s job in
                  public wastes the DM.
                </p>
                <p>
                  The DM can carry more. It holds your message, the reveal
                  button, and the link that appears after the tap. You can
                  write several opening variations so the DM does not read
                  identically for every single commenter, and an optional
                  follow-up message can check in later — 60 minutes by
                  default — with people who got the DM.
                </p>
                <p>
                  AI drafting can help write both, with the amount
                  depending on your plan: 20 generations a month on Free,
                  100 on Starter, 500 on Growth and 2,000 on Pro. You
                  always review what it writes before the automation goes
                  live. Ready-made starting points live on the{" "}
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
              . The full comment flow is on{" "}
              <a href="/instagram-comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                comment to DM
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
                Let every comment get its <em>answer</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first auto-reply live in minutes.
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
                  href="/instagram-lead-generation"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Turn comments into leads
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
            <a href="/auto-reply-instagram-comments" className="transition-colors hover:text-foreground">
              Auto Reply Comments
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
