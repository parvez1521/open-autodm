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
 * /free-instagram-dm-automation — SEO article (2026-12-01).
 * What "free" actually covers: the OpenDM Free plan in full,
 * a dated free-tier comparison against ManyChat, LinktoDM,
 * LinkDM and ReplyKaro (figures checked 1 Dec 2026), what
 * "unlimited" does and does not mean, and a 10-minute setup.
 * Only shipped product facts and the verified rival figures
 * from the build brief. No ratings, no testimonials, no
 * invented numbers. Checkout is live, so trial mentions state
 * the live 15-day trial (Starter only), no card needed.
 */

const PAGE_TITLE =
  "Free Instagram DM Automation: What's Covered";
const PAGE_DESCRIPTION =
  "Is Instagram DM automation free? Free plan: ₹0, 1,000 DMs a month and unlimited automations — compared with ManyChat, LinktoDM, LinkDM and ReplyKaro.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/free-instagram-dm-automation" },
  openGraph: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
    url: "/free-instagram-dm-automation",
  },
  twitter: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Is Instagram DM automation really free?",
    a: "Yes, on open-autoDM it is. The Free plan costs ₹0 and needs no card: comment-to-DM automations for one Instagram account, 1,000 DMs a month and unlimited automations. The metered allowances on Free are 1,000 DMs, 20 AI drafts, 10 Script Writer credits and 100 follow-ups per month — and 30-day data retention.",
  },
  {
    q: "Do I need my own Meta app?",
    a: "No. You connect through open-autoDM's own Meta app, which is approved by Meta for Instagram. You sign in with your own Meta login and grant exactly three permissions — basic profile access, managing messages and managing comments. open-autoDM never sees or stores your Instagram password.",
  },
  {
    q: "Is a card required for the free trial?",
    a: "No. The Starter plan starts with a 15-day free trial and no card is asked upfront. When the trial ends you are never silently charged: the account auto-downgrades to the Free plan and your settings and automations are kept.",
  },
  {
    q: "Can I use it on more than one Instagram account for free?",
    a: "No. The Free plan connects one Instagram account. If you run a second account you need Growth at ₹499 per month, which connects 3 accounts, or Pro at ₹799 per month for 5 accounts.",
  },
  {
    q: "What happens when my trial ends?",
    a: "Your account auto-downgrades to the Free plan. Your settings and automations are kept, paid-only features are paused, and you are never charged without choosing a paid plan — billing only starts when you choose a paid plan after the trial.",
  },
  {
    q: "Does it work on Reels and regular posts?",
    a: "Yes. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular photo or carousel post can trigger the same automation. Only the DM-share trigger is Reel-specific.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Free plan", "₹0, no card needed"],
  ["Instagram accounts", "1 on Free"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["AI drafting", "20 per month on Free"],
  ["Follow-ups", "100 per month on Free"],
  ["Data retention", "30 days on Free"],
  ["Trial", "15 days free on the Starter plan, no card"],
];

const FREE_BOUNDS: { title: string; body: string }[] = [
  {
    title: "One Instagram account",
    body: "Free connects a single Instagram account. A second account — a personal page plus a brand page, or a first client — is what moves you to a paid plan.",
  },
  {
    title: "AI drafting: 20 per month",
    body: "The AI that helps draft your replies and DMs is metered. Twenty drafts a month covers a handful of automations; heavy drafting is a paid-plan feature.",
  },
  {
    title: "Script Writer: 10 per month",
    body: "Creator Studio's Script Writer, which drafts hooks and a timestamped script for your next video, is limited to ten scripts a month on Free.",
  },
  {
    title: "Follow-ups: 100 per month",
    body: "The optional follow-up question after the DM — the message that asks one more thing once the link is delivered — is capped at 100 sends a month on Free.",
  },
  {
    title: "30-day data retention",
    body: "Automation history and analytics are kept for 30 days on Free. Paid plans keep them longer: 90 days on Starter, 365 on Growth, 730 on Pro.",
  },
  {
    title: "Community support",
    body: "Free comes with community support. Email support starts on Starter, and priority email on Growth and Pro.",
  },
];

const inr = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function FreeInstagramDmAutomationPage() {
  const selfServe = PLANS.filter((p) => !p.customPricing);
  const enterprise = PLANS.find((p) => p.customPricing);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Free Instagram DM Automation", path: "/free-instagram-dm-automation" },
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
            <span className="text-foreground">Free Instagram DM Automation</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Free Instagram DM Automation: What &lsquo;Free&rsquo; Actually Covers
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Almost every Instagram automation tool advertises a free plan,
              and almost every one of them means something different by it.
              On some tools &ldquo;free&rdquo; means a few hundred DMs a month
              and then the tap turns off. On others it means the automation
              works but the trigger you actually want — a DM from a comment —
              sits behind the paywall. This page says plainly what free means
              on open-autoDM, where its limits are, and how it compares with
              the other free tiers (prices checked 1 December 2026).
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
        </section>

        {/* ── What comment-to-DM automation is ─────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The basics</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What comment-to-DM automation <em>is</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment-to-DM automation is the loop behind &ldquo;comment
                  LINK and I will send you the guide.&rdquo; A viewer comments
                  the keyword you chose on your Reel or post. The tool replies
                  to that comment publicly — &ldquo;Sent, check your DMs&rdquo;
                  — so everyone watching sees that commenting works. Then it
                  sends the commenter a private DM carrying your link, offer
                  or next step. The whole thing happens in moments, whether
                  you are awake or not, and it keeps happening for every
                  comment after the first.
                </p>
                <p>
                  open-autoDM runs that loop through the official Meta API,
                  using your own Meta login. You grant exactly three
                  permissions — basic profile access, managing messages and
                  managing comments — and the tool works inside the messaging
                  rules Meta sets for every creator and business account.
                  Nothing here asks for your Instagram password, and nothing
                  runs a browser bot pretending to be you. If a tool needs
                  your password to work, that is the first sign it is not
                  playing by Meta&rsquo;s rules.
                </p>
                <p>
                  The loop works on Reels and on regular posts alike: it
                  matches by post ID with no media-type filter, so a keyword
                  comment on a photo or a carousel triggers the same
                  automation as one on a Reel. Only the DM-share trigger is
                  Reel-specific. For the full mechanics, see{" "}
                  <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                    how comment-to-DM works
                  </a>
                  .
                </p>
              </div>
              <figure className="mt-8">
                <picture className="contents">
                  <source srcSet="/images/hero-comments.avif" type="image/avif" />
                  <source srcSet="/images/hero-comments.webp" type="image/webp" />
                  <img
                    src="/images/hero-comments.webp"
                    alt="Comments on an Instagram post, each answered with a DM"
                    className="w-full max-w-2xl rounded-xl border border-border"
                    loading="lazy"
                  />
                </picture>
                <figcaption className="mt-3 text-[13px] text-muted-foreground">
                  Comments on a post, each answered with a DM carrying the link.
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* ── What "free" means on OpenDM ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The Free plan</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What &ldquo;free&rdquo; means on <em>open-autoDM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0 and needs no card. It connects one
                  Instagram account and gives you the core loop: 1,000 DMs a
                  month and unlimited automations. A Reel that goes viral is
                  a good day, not a bigger bill — the free tier does not
                  stop sending because a post took off, until the 1,000-DM
                  monthly allowance is used. Creator Studio comes with it
                  in limited form, so the same console that sends the DMs
                  can also help draft the next video.
                </p>
                <p>
                  Free is the starting tier, and it is also where every
                  paid trial lands: when a 15-day free trial ends, the
                  account auto-downgrades to Free instead of charging you,
                  and your settings and automations are kept. Billing only starts if you choose a paid plan.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FREE_BOUNDS.map((l) => (
                <li key={l.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{l.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{l.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Reveal className="mt-12 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                If those limits sound workable, the free tier is ready now.
                Set up one automation, test it from a second account, and
                watch a real comment turn into a real DM before you spend
                anything.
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

        {/* ── Free-tier comparison ─────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Comparison</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free-tier comparison: five tools, <em>five definitions of free</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The table below compares the free tier of open-autoDM with
                  four other Instagram DM tools, using the figures published
                  on each tool&rsquo;s own pricing page. Read the
                  &ldquo;DMs / automations cap&rdquo; column first — that is
                  where free plans differ most. A cap on DMs is a cap on how
                  many interested commenters you can answer.
                </p>
              </div>
            </Reveal>
            <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Tool</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Free plan</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">DMs / automations cap</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Accounts</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">What unlocks paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">open-autoDM</th>
                    <td className="px-5 py-4">₹0</td>
                    <td className="px-5 py-4">1,000 DMs/month, unlimited automations</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">More accounts, more AI drafting, Script Writer and follow-ups, longer retention</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ManyChat</th>
                    <td className="px-5 py-4">$0</td>
                    <td className="px-5 py-4">25 Active Contacts per month, max 4 live automations; comment-to-DM triggers are Pro-only, so Free cannot fire a DM from a comment</td>
                    <td className="px-5 py-4">—</td>
                    <td className="px-5 py-4">Essential $17/mo: 250 contacts. Pro $39/mo: 2,500 contacts and comment triggers</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">LinktoDM</th>
                    <td className="px-5 py-4">$0</td>
                    <td className="px-5 py-4">2,000 DMs per month, unlimited automations, no AI, LinktoDM branding on DMs</td>
                    <td className="px-5 py-4">—</td>
                    <td className="px-5 py-4">Pro $15/mo: unlimited DMs, branding removed, AI auto-reply, Backtrack, DM queue control, follow-ups</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">LinkDM</th>
                    <td className="px-5 py-4">$0</td>
                    <td className="px-5 py-4">1,000 DMs per month, LinkDM branding on DMs</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">Pro $19/mo: 3 accounts, 25,000 DMs per month</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-4 font-heading font-semibold">ReplyKaro</th>
                    <td className="px-5 py-4">$0</td>
                    <td className="px-5 py-4">1,000 DMs per month, 3 active automations</td>
                    <td className="px-5 py-4">1</td>
                    <td className="px-5 py-4">Pro ₹299 / $9 per month: unlimited automations and DMs</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
            <div className="mt-5 max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                Prices checked 1 Dec 2026 — verify on each pricing page
                before you decide. Sources:{" "}
                <a href="https://manychat.com/pricing" className="font-medium text-foreground underline underline-offset-4">manychat.com/pricing</a>
                {", "}
                <a href="https://linktodm.com/pricing" className="font-medium text-foreground underline underline-offset-4">linktodm.com/pricing</a>
                {", "}
                <a href="https://linkdm.com/pricing" className="font-medium text-foreground underline underline-offset-4">linkdm.com/pricing</a>
                {", "}
                <a href="https://replykaro.com/pricing" className="font-medium text-foreground underline underline-offset-4">replykaro.com/pricing</a>
                . A dash means the pricing page checked did not state that figure.
              </p>
              <p>
                ManyChat&rsquo;s figures above are for accounts created on or
                after 2 March 2026, when its pricing model changed. Older
                legacy accounts keep different terms: Free with 1,000
                contacts, and Pro from $15 per month for 500 contacts. If
                your ManyChat account predates March 2026, compare against
                the legacy numbers instead — and read the full head-to-head
                on the{" "}
                <a href="/alternatives/manychat" className="font-medium text-foreground underline underline-offset-4">
                  ManyChat alternative page
                </a>
                .
              </p>
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/pricing"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Compare all plans
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/alternatives/manychat"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  open-autoDM vs ManyChat
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What "unlimited" does and does not mean ──────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Read the fine print</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What &ldquo;unlimited&rdquo; does and <em>does not mean</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  &ldquo;Unlimited DMs&rdquo; means there is no per-message
                  billing: on paid plans there is no monthly DM allowance
                  to run out of. On the Free plan the DM allowance is
                  1,000 a month — the only plan with a DM number attached.
                  &ldquo;Unlimited automations&rdquo; means one automation
                  per post, per keyword, per campaign — as many as your
                  content needs, with no count to watch, on every plan.
                  Neither word means &ldquo;without limits of any kind,&rdquo;
                  and it is worth saying what the real limits are, because
                  they are the limits that protect your account.
                </p>
                <p>
                  First, the metered allowances on Free: 1,000 DMs, 20 AI
                  drafts, 10 Script Writer credits and 100 follow-ups per
                  month, and 30-day data retention. Paid plans raise every
                  one of them: Starter gives unlimited DMs, 100 AI drafts,
                  50 scripts and 500 follow-ups a month with 90-day
                  retention; Growth gives unlimited DMs, 500, 300 and 2,500
                  with 365 days; Pro gives unlimited DMs, 2,000, 1,000 and
                  10,000 with 730 days. Second, the safety caps: at most
                  180 DMs per hour, the 24-hour messaging window checked
                  before every send, one DM per person per automation per
                  day, and a traffic guard that pauses sending when volume
                  spikes. These are account protection, not billing, and
                  they apply on every plan including Free. The honest
                  summary is short: the loop is unlimited on paid plans,
                  the Free allowance is 1,000 DMs a month, the extras are
                  metered, and the safety caps are always on.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Set it up free in 10 minutes ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to set it up free in <em>10 minutes</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  n: "01",
                  title: "Pick a post",
                  body: "Choose a Reel or a regular post that already has a clear offer — a free guide, a checklist, a template. The post is the trigger; the keyword is the handle people grab.",
                },
                {
                  n: "02",
                  title: "Choose a keyword",
                  body: "One short word, easy to type and hard to misspell. GUIDE for a guide, WAITLIST for what is coming next. Say it out loud in the video and pin it in the caption.",
                },
                {
                  n: "03",
                  title: "Write the DM",
                  body: "Two messages: the public reply everyone sees, and the DM with your link or button. Confirm what they asked for, deliver the link, and ask one follow-up question.",
                },
                {
                  n: "04",
                  title: "Test from a second account",
                  body: "Comment the keyword from a second Instagram account and watch the reply and the DM arrive. If they land, the automation is live — turn it on and post.",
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
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                If you would rather start from a finished draft than a blank
                form, the{" "}
                <a href="/templates" className="font-medium text-foreground underline underline-offset-4">
                  templates page
                </a>{" "}
                lists the three shipped templates — Giveaway, Free guide and
                Waitlist — each with its real keyword and DM text. Pick one,
                edit it to your link, save, and test it the same way.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── When you would need a paid plan ──────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">Plans</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                When you would need a <em>paid plan</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Most creators never outgrow Free, because the loop itself
                  never runs out. You need a paid plan when one of three
                  things changes: you add a second Instagram account, you
                  want more of the metered extras, or you want your history
                  kept longer than 30 days.
                </p>
              </div>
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
              The Starter plan starts with a 15-day free trial, no card
              needed. Full comparison,
              including Creator Studio and team seats, on the{" "}
              <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                pricing page
              </a>
              .
            </p>
          </div>
        </section>

        {/* ── What Meta allows ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Safety</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What Meta <em>allows</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Instagram automation is allowed when it runs inside
                  Meta&rsquo;s own rules, and open-autoDM is built to stay
                  inside them. The connection uses the official Meta API and
                  your own Meta login, with exactly three permissions. The
                  public reply to a comment is a Private Reply, which Meta
                  allows within 7 days of the comment. The DM itself is
                  sent inside the 24-hour messaging window, which the tool
                  checks before every send — if the window has closed, the
                  message does not go out.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    What to avoid anywhere: tools that ask for your Instagram
                    password, run browser bots that pretend to be you, or
                    blast messages outside Meta&rsquo;s windows. Those are
                    the patterns that get accounts restricted — none of them
                    is how this works, free plan or paid.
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
                Your next Reel could answer its own <em>comments</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your
                first keyword live in minutes. No card — the loop is free.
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
                  href="/for-creators"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See it for creators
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
