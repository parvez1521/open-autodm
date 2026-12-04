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
 * /instagram-dm-lead-magnet-delivery — SEO article (Child C,
 * 2026-12-01). How a lead magnet reaches people through Instagram
 * DMs: the manual way, the automated way, setup steps, a good DM
 * versus a bad DM, costs from PLANS, and measuring without invented
 * benchmarks. Only shipped product facts: Free ₹0 with 1,000 DMs a
 * month and unlimited automations, follow-ups metered per plan, safety caps
 * (180 DMs/hour, 24-hour window, 1 DM per person per automation
 * per day), Private Replies within 7 days. The DM carries a link
 * and text, never a file attachment. No testimonials, no ratings,
 * no invented numbers. Checkout is live, so trial mentions state
 * the live 15-day trial (Starter only), no card needed.
 */
const TITLE = "Deliver a Lead Magnet Through Instagram DMs";
const DESCRIPTION =
  "Deliver your free guide, checklist or template through Instagram DMs: the manual way, the automated way, the DM that works, what it costs.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/instagram-dm-lead-magnet-delivery" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/instagram-dm-lead-magnet-delivery",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Do I need an email form to deliver a lead magnet?",
    a: "No. The DM itself delivers the link, so the commenter never has to leave Instagram or fill in a form. The person comments your keyword, gets a public reply, and receives the DM with the link to your guide, checklist or template.",
  },
  {
    q: "What can the DM carry?",
    a: "A link and text. The DM confirms what the person asked for, carries a link or button to your lead magnet, and can ask one follow-up question. It does not carry a file attachment, so host your guide or checklist at a link and send that link.",
  },
  {
    q: "Can I ask a follow-up question?",
    a: "Yes. You can add one follow-up question to the DM, for example asking what the person wants help with next. Follow-ups are metered: 100 per month on the Free plan, 500 on Starter, 2,500 on Growth and 10,000 on Pro.",
  },
  {
    q: "What if someone comments twice?",
    a: "They still get one DM. open-autoDM sends at most 1 DM per person per automation per day, so a second comment on the same post does not produce a second DM that day.",
  },
  {
    q: "Is this allowed by Meta?",
    a: "Yes, when it runs inside Meta's rules. The delivery uses Private Replies, which Meta allows within 7 days of the comment, and open-autoDM checks the 24-hour messaging window before every send. The connection runs through the official Meta API with your own Meta login.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Trigger", "A comment with your keyword, for example GUIDE"],
  ["What sends", "A public reply under the comment + a DM with your link"],
  ["What the DM carries", "Text and a link or button, not a file attachment"],
  ["Cost to start", "Free plan, ₹0, 1,000 DMs a month and unlimited automations"],
  ["Follow-ups", "100 per month on Free, metered on paid plans"],
  ["Safety caps", "180 DMs per hour, 1 DM per person per day"],
  ["Works on", "Reels and regular posts"],
  ["Connection", "Official Meta API, your own Meta login"],
];

const SETUP_STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Pick the post",
    body: "Choose the Reel or post that talks about the lead magnet. The post should name the magnet clearly and end with one instruction: comment GUIDE and I will send it to you. One post, one keyword, one magnet.",
  },
  {
    n: "02",
    title: "Set the keyword to GUIDE",
    body: "Create a comment-to-DM automation on that post and set the keyword to GUIDE. open-autoDM ships a Free guide template that prefills the keyword, the opening message and the link response, so you can start from that and edit it.",
  },
  {
    n: "03",
    title: "Write the DM that confirms, delivers and asks",
    body: "Write three parts in one short DM: confirm what they asked for, deliver the link, and ask one question. Keep it short enough to read at a glance. The link goes to the page where your guide, checklist or template lives.",
  },
  {
    n: "04",
    title: "Test from a second account",
    body: "Before you publish, comment GUIDE from a second Instagram account and check that the public reply appears and the DM arrives with the right link. Fix anything that looks wrong, then post the Reel and let the comments come in.",
  },
];

const MORE_KEYWORDS: { keyword: string; label: string; body: string }[] = [
  {
    keyword: "GIVEAWAY",
    label: "Real template",
    body: "Giveaway is a shipped template in open-autoDM: someone comments to enter, and you DM them the entry link. It works the same way as GUIDE, with a different promise and a different destination link.",
  },
  {
    keyword: "WAITLIST",
    label: "Real template",
    body: "Waitlist is a shipped template: it collects interested people on a waitlist through DM. Use it when the thing you are offering is not ready yet and you want the interested people lined up first.",
  },
  {
    keyword: "PRICE",
    label: "Example keyword, not a template",
    body: "PRICE is not a shipped template. It is an example keyword you can type yourself when a post is about something for sale: the commenter asks for the price, and the DM carries the details privately instead of in the comments.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function LeadMagnetDeliveryPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Lead magnet delivery", path: "/instagram-dm-lead-magnet-delivery" },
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
            <a href="/features/comment-to-dm" className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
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
            <span className="text-foreground">Lead magnet delivery</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              How to Deliver a Lead Magnet Through Instagram DMs (Automatically)
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Your Reel promises a free guide, checklist or template. Someone
              comments GUIDE, and the magnet should land in their DMs without
              you sitting there copying links at 2am. This page shows both
              ways to do it: the manual way, which breaks as soon as a post
              takes off, and the automated way, which keeps the promise for
              every commenter, day or night.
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
                See the templates
              </a>
            </div>
          </Reveal>

          {/* Key facts */}
          <Reveal className="mt-14">
            <h2 className="micro-label">Key facts</h2>
            <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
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

          <Reveal className="mt-10 max-w-3xl">
            <picture className="contents">
              <source srcSet="/images/hero-comments.avif" type="image/avif" />
              <source srcSet="/images/hero-comments.webp" type="image/webp" />
              <img
                src="/images/hero-comments.webp"
                alt="Instagram comments on a post"
                className="w-full rounded-xl border border-border"
              />
            </picture>
            <p className="mt-3 text-sm text-muted-foreground">
              Comments on a post are where delivery starts: each one is a person asking for the link.
            </p>
          </Reveal>
        </section>

        {/* ── 1. The manual way ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The manual way</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The manual way, and why it <em>breaks</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The manual way is simple at first. You post the Reel, people
                  comment GUIDE, and you open each comment, open a DM, paste
                  the link, and send it. For the first ten comments it feels
                  personal and it works. Then the post gets shared, and the
                  comments keep coming while you are asleep, at work, or
                  filming the next video.
                </p>
                <p>
                  That is where it breaks. A post with 200 comments means 200
                  DMs to send by hand, and most creators never finish the
                  list. People who commented first wait the longest. Some get
                  no reply at all and assume the offer was not real. Others
                  get the wrong link, because the fifth paste of the evening
                  grabbed the link from an older post. The Reel did its job
                  and brought the interest, but the delivery did not keep up
                  with it.
                </p>
                <p>
                  The manual way also has no record of what happened. You
                  cannot tell at a glance who received the link and who never
                  got anything, because the work lives in 200 separate DM
                  threads. The fix is not to try harder at 2am. The fix is
                  to let the delivery run itself.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 2. The automated way ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The automated way</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The automated way, in one <em>paragraph</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  You post the Reel and end it with one instruction: comment
                  GUIDE and I will send you the guide. When someone comments
                  GUIDE, open-autoDM replies to their comment publicly so the
                  thread shows that commenting works, then sends them a DM
                  with the link to the guide, and asks one follow-up question,
                  such as what they want help with next. The whole loop runs
                  through the official Meta API, and it runs the same way for
                  the first commenter and the two-hundredth, whether you are
                  awake or not. The mechanism is explained in detail on the{" "}
                  <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                    comment-to-DM
                  </a>{" "}
                  page.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 3. Step-by-step setup ───────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Step-by-step <em>setup</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {SETUP_STEPS.map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 4. The DM that works ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The DM itself</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                The DM that <em>works</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                A good delivery DM has three parts: it confirms what the
                person asked for, it delivers the link, and it asks one
                question. The bad version skips the first and third parts,
                and the link arrives with no context at all. Read them side
                by side and the difference is obvious.
              </p>
            </Reveal>
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <Reveal>
                <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                  <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <Check className="h-4 w-4 text-secondary" aria-hidden />
                    Good DM
                  </p>
                  <blockquote className="mt-4 space-y-3 text-[15px] leading-relaxed">
                    <p>Hey! Here is your free guide, as promised.</p>
                    <p>
                      <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                        Get the guide
                      </a>
                    </p>
                    <p>One question: what are you working on first?</p>
                  </blockquote>
                  <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                    The person knows what this is, where the link goes, and
                    what to do next. The question starts a conversation
                    instead of ending one.
                  </p>
                </div>
              </Reveal>
              <Reveal>
                <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Bad DM
                  </p>
                  <blockquote className="mt-4 space-y-3 text-[15px] leading-relaxed">
                    <p>https://example.com/free-guide</p>
                  </blockquote>
                  <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                    A bare link with no context, no confirmation and no
                    question. It reads like spam, and the person has no
                    reason to tap it, trust it, or reply. If they did not
                    remember commenting, they may report it.
                  </p>
                </div>
              </Reveal>
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                One more rule: keep the DM to the magnet the person asked
                for. If they commented GUIDE, send the guide, not a sales
                pitch for something else. The follow-up question is where a
                conversation about the next step belongs.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── 5. Three more keywords ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">More keywords</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Three more keywords that <em>sell</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {MORE_KEYWORDS.map((k) => (
                <Reveal key={k.keyword}>
                  <div className="rounded-xl border border-border bg-card p-6">
                    <p className="font-heading text-lg font-semibold">{k.keyword}</p>
                    <p className="mt-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      {k.label}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{k.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-8 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                Each keyword gets its own automation, its own public reply
                and its own DM, so a post about a giveaway and a post about
                a guide never send each other's links. See all three shipped
                templates on the{" "}
                <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                  templates page
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── 6. What it costs ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Costs</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What it <em>costs</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                Delivering a lead magnet through DMs starts on the Free plan
                at ₹0: one Instagram account, 1,000 DMs a month and unlimited automations, with follow-ups metered at 100 per month. Paid
                plans add accounts and more follow-ups. The Starter plan begins with a 15-day free trial, no card upfront. When the trial ends, the account
                returns to Free automatically and is never charged silently.
              </p>
            </Reveal>
            <Reveal className="mt-10 overflow-hidden rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Instagram accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Follow-ups per month</th>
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
                      <td className="px-5 py-4">{plan.limits.followUpsPerMonth.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                  {enterprise && (
                    <tr>
                      <th scope="row" className="px-5 py-4 font-heading font-semibold">
                        {enterprise.name}
                      </th>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Custom</td>
                      <td className="px-5 py-4">Custom</td>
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
              .
            </p>
          </div>
        </section>

        {/* ── 7. Measuring it ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Measuring</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Measuring <em>it</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Four numbers tell you whether a lead magnet post is
                  working, and all four come from the funnel itself: how
                  many comments the post received, how many DMs were
                  delivered, how many people tapped the link, and how many
                  replied to the follow-up question. Watch the funnel from
                  the top down. If comments are high and DMs are low, the
                  keyword or the trigger needs a look. If DMs are delivered
                  but link taps are low, the DM copy is the problem, and the
                  good-versus-bad comparison above is the first thing to
                  revisit.
                </p>
                <p>
                  Report your own numbers and stop there. There is no
                  published benchmark on this page for what a good reply
                  rate looks like, because every audience, magnet and post
                  is different, and a number borrowed from someone else's
                  audience would mislead more than it helps. Compare each
                  post with your own earlier posts, keep the keyword and
                  the DM the same while you test one change at a time, and
                  make more of the posts whose funnel holds up end to end.
                  Creators who want the same loop for their own audience
                  can read the{" "}
                  <a href="/for-creators" className="font-medium text-foreground underline underline-offset-4">
                    creators page
                  </a>
                  .
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The safety caps still apply while you measure: at most
                    180 DMs per hour, the 24-hour messaging window checked
                    before every send, and 1 DM per person per automation
                    per day. A viral post does not break the caps, and it
                    does not break the Free plan either, because DMs are unlimited on paid plans (1,000 a month on Free).
                  </span>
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
                Your next Reel could deliver its own <em>lead magnet</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Start free, pick the GUIDE template, and test it from a
                second account before your next post goes live.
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
