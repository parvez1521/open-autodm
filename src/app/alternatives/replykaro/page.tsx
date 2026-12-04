import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  SoftwareApplicationJsonLd,
} from "next-seo";
import { ArrowRight, Check } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /alternatives/replykaro — SEO alternatives page
 * (2026-12-05, programmatic SEO batch 4, Tier 2).
 * Gate 6, verified live 5 Dec 2026 on ReplyKaro's own
 * pricing page (replykaro.com/pricing): Free Starter —
 * 1 account, 3 automations, 1,000 DMs a month, no card,
 * no expiry; Starter Pack ₹99 ($3) — 10,000 DMs a month;
 * Pro Pack ₹299 ($9) — unlimited DMs; Scale Pack ₹399
 * ($15) — 500,000 DMs a month; Growth Pack ₹449 ($15) —
 * 5 accounts, unlimited DMs; Agency Pack ₹799 ($25) — 10
 * accounts, 30,000 DMs a month per account; Agency Pro
 * Pack ₹999 ($29) — 10 accounts, unlimited DMs; extra
 * accounts ₹149 ($4.49) each. Every feature — including
 * Story automation, visual Flow Builder, Follow-Gate and
 * Fan Mode — on every plan including free. ₹ billing and
 * UPI via Razorpay; Meta Tech Provider verified. One
 * third-party comparison claimed Starter has 30,000 DMs —
 * the vendor's own page says 10,000, and the vendor wins.
 * The vendor's "Which plan" table has an obvious typo
 * (9999999 automations for Starter) — written here as
 * unlimited automations per its own comparison table.
 * OpenDM facts only as shipped: Free plan 1,000 DMs a
 * month, 1 Instagram account, automations unlimited;
 * Starter ₹299, Growth ₹499 (3 accounts), Pro ₹799
 * (5 accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials,
 * no invented numbers.
 */

const PAGE_TITLE = "ReplyKaro Alternative for Instagram DMs";
const PAGE_DESCRIPTION =
  "Looking for a ReplyKaro alternative? OpenDM automates Instagram comment-to-DM with Meta approval — free plan with 1,000 DMs a month.";
const PAGE_PATH = "/alternatives/replykaro";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
    url: PAGE_PATH,
  },
  twitter: {
    title: `${PAGE_TITLE} | open-autoDM`,
    description: PAGE_DESCRIPTION,
  },
};

const FAQS: readonly { q: string; a: string }[] = [
  {
    q: "What is ReplyKaro?",
    a: "ReplyKaro is an Instagram DM automation tool built for Indian creators. It replies to comments, stories and DMs from a visual Flow Builder, with Follow-Gate and Fan Mode, and it bills in rupees with UPI via Razorpay. It is a Meta Tech Provider verified company.",
  },
  {
    q: "How much does ReplyKaro cost?",
    a: "Free Starter costs ₹0 for one account, 3 automations and 1,000 DMs a month, no card and no expiry. Starter Pack is ₹99 a month for 10,000 DMs a month; Pro Pack is ₹299 a month for unlimited DMs; Growth Pack is ₹449 a month for 5 accounts with unlimited DMs. Figures checked 5 December 2026 on ReplyKaro's own pricing page.",
  },
  {
    q: "Which one is cheaper?",
    a: "At the entry tier, ReplyKaro: its Starter Pack is ₹99 a month against OpenDM's Starter at ₹299. At Pro, both are ₹299 a month for one account with unlimited DMs. OpenDM's free plan has unlimited automations against ReplyKaro's 3; ReplyKaro's paid plans are cheaper per account at the multi-account tiers.",
  },
  {
    q: "What does OpenDM do differently?",
    a: "OpenDM adds the DM share trigger on Reels, cross-posting to Facebook, and Creator Studio tools such as Fish TTS voiceovers and a thumbnail editor. ReplyKaro has Story automation, WhatsApp plans and a flow builder on its free plan — OpenDM does not automate Story replies or WhatsApp DMs.",
  },
  {
    q: "Does OpenDM have a free plan?",
    a: "Yes. The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. Starter is ₹299 a month with a 15-day free trial that never auto-charges.",
  },
  {
    q: "Is OpenDM approved by Meta?",
    a: "Yes — Meta-approved for Instagram, through the official Meta API. That is not the same as the paid blue-tick program, which OpenDM does not claim.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["ReplyKaro free", "₹0, 3 automations, 1,000 DMs/month"],
  ["ReplyKaro Starter", "₹99/month, 10,000 DMs/month"],
  ["ReplyKaro Pro", "₹299/month, unlimited DMs"],
  ["OpenDM free", "₹0, unlimited automations, 1,000 DMs/month"],
  ["OpenDM Starter", "₹299/month, 15-day free trial"],
  ["Cost to start", "₹0, no card needed"],
];

export default function ReplyKaroAlternativePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/best-instagram-dm-automation-tools` },
          { name: "ReplyKaro Alternative for Instagram DMs", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
      />
      <SoftwareApplicationJsonLd
        scriptId="software-application-jsonld"
        type="SoftwareApplication"
        name="open-autoDM"
        description="A ReplyKaro alternative for Instagram DM automation: comment-to-DM with Meta approval, plus a DM share trigger and cross-posting. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
        url={`${SITE_URL}/`}
        applicationCategory="BusinessApplication"
        operatingSystem="Web"
        offers={[
          { price: 0, priceCurrency: "INR" },
          { price: 299, priceCurrency: "INR" },
          { price: 499, priceCurrency: "INR" },
          { price: 799, priceCurrency: "INR" },
        ]}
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
            <a href="/alternatives/best-instagram-dm-automation-tools" className="transition-colors hover:text-foreground">Alternatives</a>
            <span aria-hidden className="mx-2">/</span>
            <span className="text-foreground">ReplyKaro Alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              A ReplyKaro Alternative for Instagram DM Automation
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              ReplyKaro is the honest challenger in this list: a
              Meta Tech Provider verified tool, billed in rupees
              with UPI, that puts a flow builder, Story automation
              and Follow-Gate on its free plan. Its Starter Pack at
              ₹99 a month undercuts OpenDM&apos;s Starter at ₹299.
              This page does not hide that. It is here because the
              choice between the two is real — and because for the
              one job most creators hire a DM tool for, the cheaper
              plan is not always the better fit.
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
                href="/features/comment-to-dm"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                How comment-to-DM works
              </a>
            </div>
          </Reveal>

          {/* Key facts */}
          <Reveal className="mt-14">
            <h2 className="micro-label">Key facts</h2>
            <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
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

        {/* ── Why look beyond ReplyKaro ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why look beyond ReplyKaro</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why look <em>beyond ReplyKaro</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The usual reason to look beyond ReplyKaro is not
                  the price — it is the ceiling. The free plan allows
                  three automations, so a creator running separate
                  comment triggers for a lead magnet, a price list, a
                  giveaway and a brand deal hits the limit at three.
                  The paid plans scale on DMs: ₹99 for 10,000 DMs a
                  month, ₹399 for 500,000, and the multi-account
                  tiers step up to ₹449 and ₹799. If your comment
                  volume is small and you want a flow builder, that
                  is a good deal. If you run four or more automations
                  on the free plan, or your volume grows past the
                  tier you bought, the ceiling shows up.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── OpenDM's approach ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">OpenDM&apos;s approach</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                OpenDM&apos;s <em>approach</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM puts unlimited automations on every plan,
                  including Free, and caps only DMs on the free tier —
                  1,000 a month — with unlimited DMs on paid plans.
                  There is no flow builder to learn: pick the post,
                  choose the keyword, write the DM, turn it on. What
                  OpenDM adds beyond the reply is the DM share
                  trigger on Reels — a viewer who shares your Reel
                  gets the link by DM — plus cross-posting to
                  Facebook and Creator Studio tools for voiceovers
                  and thumbnails. What it does not add is Story
                  automation or WhatsApp DMs, which ReplyKaro covers.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Unlimited automations on Free",
                  body: "No 3-automation ceiling. Run a trigger for every Reel, every lead magnet and every giveaway at once.",
                },
                {
                  title: "DM share trigger on Reels",
                  body: "A viewer who shares your Reel gets the link by DM — a trigger ReplyKaro does not list.",
                },
                {
                  title: "More than DMs",
                  body: "Cross-posting to Facebook and Creator Studio tools for voiceovers and thumbnails, in the same account.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <div>
                    <h3 className="font-heading text-[15px] font-semibold">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── How comment-to-DM works ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How comment-to-DM <em>works</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Step 1: connect Instagram and pick the post or Reel.
                  Step 2: choose the keyword — one short word, shown
                  in the caption and on screen. Step 3: write the DM —
                  three lines, link included — and turn it on. The
                  comment gets a public reply where everyone can see
                  it, and the DM arrives within seconds. Test it from
                  a second account before the post goes live.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Free plan + pricing ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Free plan: <em>1,000 DMs/month, honestly</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month
                  with unlimited automations. When the comment volume
                  passes 1,000 DMs a month, Starter at ₹299 a month
                  adds unlimited DMs with a 15-day free trial and no
                  card. ReplyKaro&apos;s Starter Pack at ₹99 a month
                  covers 10,000 DMs a month — genuinely cheaper at
                  the entry tier — and its Pro Pack at ₹299 a month
                  matches OpenDM&apos;s Starter on price with
                  unlimited DMs. Figures checked 5 December 2026 on
                  ReplyKaro&apos;s own pricing page. The trial on
                  OpenDM Starter never auto-charges — it returns to
                  Free on its own. For the full OpenDM list, see{" "}
                  <a href="/pricing" className="font-medium text-foreground underline underline-offset-4">
                    pricing
                  </a>
                  .
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="/get-started"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/free-instagram-dm-automation"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  What free covers
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── FAQ ─────────────────────────────────────────── */}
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
                No ceiling on <em>your automations</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Unlimited automations on every plan, including Free. The Free plan covers 1,000 DMs a month, no card needed.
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
                  href="/pricing"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-opacity hover:opacity-90"
                >
                  See pricing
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
