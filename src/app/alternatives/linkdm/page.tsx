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
 * /alternatives/linkdm — SEO alternatives page (2026-12-05,
 * programmatic SEO batch 4, Tier 2).
 * Gate 6, verified live 5 Dec 2026 on LinkDM's own pricing
 * page (linkdm.com/pricing), consistent across 6+ dated
 * reads (Aug–Nov 17, 2026): Free $0 — 1 Instagram account,
 * up to 1,000 DMs a month; Pro $19 a month ($182 a year) —
 * up to 3 accounts, up to 25,000 DMs a month; Platinum+
 * $99 a month ($832 a year) — up to 10 accounts, up to
 * 300,000 DMs a month; Enterprise custom. Public comment
 * auto-reply is Pro-only on LinkDM. No other LinkDM price
 * is claimed. OpenDM facts only as shipped: Free plan
 * 1,000 DMs a month, 1 Instagram account, automations
 * unlimited; Starter ₹299, Growth ₹499 (3 accounts), Pro
 * ₹799 (5 accounts), 15-day Starter-only trial, no card,
 * auto-downgrade to Free. No ratings, no testimonials, no
 * invented numbers.
 */

const PAGE_TITLE = "LinkDM Alternative: Automate Instagram DMs";
const PAGE_DESCRIPTION =
  "A LinkDM alternative that does more than links in DMs. OpenDM automates comment-to-DM, keyword replies and lead magnet delivery.";
const PAGE_PATH = "/alternatives/linkdm";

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
    q: "What is LinkDM?",
    a: "LinkDM is an Instagram automation tool from the founder of the InstaChamp community. It puts links in DMs — comment auto-replies, welcome messages, follower and Story automations, DM groups and link delivery — with a free plan of 1,000 DMs a month.",
  },
  {
    q: "How much does LinkDM cost?",
    a: "Free is $0 for one Instagram account and up to 1,000 DMs a month. Pro is $19 a month, $182 a year, for up to 3 accounts and 25,000 DMs a month. Platinum+ is $99 a month, $832 a year, for up to 10 accounts and 300,000 DMs a month. Figures checked 5 December 2026 on LinkDM's own pricing page.",
  },
  {
    q: "Does LinkDM do comment auto-reply on the free plan?",
    a: "No — public comment auto-reply is Pro-only on LinkDM. The free plan covers story replies, welcome DMs and link delivery, but the comment trigger needs the $19 a month Pro plan.",
  },
  {
    q: "What does OpenDM do differently?",
    a: "Three things: comment-to-DM is included on the free plan, paid plans have unlimited DMs instead of a monthly cap, and OpenDM adds lead magnet delivery plus cross-posting to Facebook. LinkDM's free plan matches OpenDM's on the headline number — 1,000 DMs a month — but it does not include the comment trigger.",
  },
  {
    q: "Which one is cheaper?",
    a: "It depends on currency. LinkDM bills in US dollars only. OpenDM bills in rupees in India, with UPI at checkout — Starter is ₹299 a month, with a 15-day free trial and no card. On the free plan both cover 1,000 DMs a month on one account.",
  },
  {
    q: "Is OpenDM approved by Meta?",
    a: "Yes — Meta-approved for Instagram, through the official Meta API. That is not the same as the paid blue-tick program, which OpenDM does not claim.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["LinkDM free", "$0, 1,000 DMs/month"],
  ["LinkDM comment reply", "Pro-only, $19/month"],
  ["LinkDM paid", "$19–$99/month, DM caps"],
  ["OpenDM free", "1,000 DMs/month, comment trigger included"],
  ["OpenDM paid", "₹299–₹799/month, unlimited DMs"],
  ["Cost to start", "₹0, no card needed"],
];

export default function LinkDMAlternativePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Alternatives", item: `${SITE_URL}/alternatives/best-instagram-dm-automation-tools` },
          { name: "LinkDM Alternative: Automate Instagram DMs", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="A LinkDM alternative that does more than links in DMs: comment-to-DM, keyword replies and lead magnet delivery, Meta-approved. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">LinkDM Alternative</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              LinkDM Alternative with Real DM Automation
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              LinkDM does one thing well: it puts links in DMs.
              A follower comments, a welcome DM goes out, a Story
              reply carries the link. What it does not do on the free
              plan is the thing most creators come for — the public
              comment auto-reply. That trigger costs $19 a month on
              Pro. And every LinkDM tier caps your DMs by the month.
              OpenDM starts with the comment trigger on the free plan
              and never caps DMs on paid plans.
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

        {/* ── What LinkDM does ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What LinkDM does</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What LinkDM <em>does</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  LinkDM is built around the link in the DM: comment
                  auto-replies, welcome messages for new followers,
                  follower and Story automations, DM groups and link
                  delivery, with a simple keyword trigger. It is a
                  focused tool from the founder of the InstaChamp
                  community, and its free plan — one Instagram
                  account, up to 1,000 DMs a month — is the same
                  headline number as OpenDM&apos;s. Where the plans
                  part is the trigger: on LinkDM, public comment
                  auto-reply is a Pro feature.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Where OpenDM goes further ──────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Where OpenDM goes further</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Where OpenDM <em>goes further</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  OpenDM&apos;s free plan includes the comment
                  trigger from the start, and paid plans have
                  unlimited DMs — there is no monthly cap to count
                  against, even when a Reel goes viral. OpenDM also
                  delivers lead magnets by DM and cross-posts to
                  Facebook. The trade is the other way too: LinkDM
                  runs Story automations on its free plan, and OpenDM
                  does not automate Story replies.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Comment trigger on Free",
                  body: "Comment-to-DM and keyword DMs included on the free plan — no Pro plan needed to answer a comment.",
                },
                {
                  title: "Unlimited DMs on paid plans",
                  body: "Paid plans have no monthly DM cap. LinkDM caps DMs on every tier, even at $99 a month.",
                },
                {
                  title: "Lead magnet delivery",
                  body: "The DM delivers the guide, checklist or coupon automatically — no manual sending, no link tree round-trip.",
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

        {/* ── Comment-to-DM vs link-in-DM ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The flow</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment-to-DM <em>vs link-in-DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Link-in-DM is a delivery channel: the link arrives
                  in the DM. Comment-to-DM is a trigger: the comment
                  itself starts the delivery, and the comment gets a
                  public reply where everyone can see it. That public
                  reply is the difference — it shows the next hundred
                  viewers that commenting gets the link, and it is why
                  the trigger matters more than the delivery. In
                  OpenDM, the two are one setup: pick the post,
                  choose the keyword, write the DM, turn it on.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Pricing ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Pricing</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Pricing, <em>verified live</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  LinkDM&apos;s Free plan is $0 for one Instagram
                  account and up to 1,000 DMs a month. Pro is $19 a
                  month, $182 a year, for up to 3 accounts and
                  25,000 DMs a month. Platinum+ is $99 a month, $832
                  a year, for up to 10 accounts and 300,000 DMs a
                  month. Figures checked 5 December 2026 on
                  LinkDM&apos;s own pricing page. LinkDM bills in US
                  dollars only. OpenDM bills in rupees in India, with
                  UPI at checkout: Free ₹0 with 1,000 DMs a month,
                  Starter ₹299 a month, Growth ₹499 a month for 3
                  accounts, Pro ₹799 a month for 5 accounts, with a
                  15-day free trial on Starter and no card. The trial
                  never auto-charges — it returns to Free on its own.
                  For the full list, see{" "}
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
                  href="/instagram-dm-lead-magnet-delivery"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Lead magnet delivery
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
                The comment trigger, <em>on the free plan</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Comment-to-DM from day one, no Pro plan needed. The Free plan covers 1,000 DMs a month, no card needed.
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
