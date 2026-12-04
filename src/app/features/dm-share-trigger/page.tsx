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
 * /features/dm-share-trigger — SEO feature page (2026-12-05,
 * programmatic SEO batch 6, Tier 3, final batch).
 * The DM share trigger is the real `reel_dm` automation type
 * (src/lib/types.ts, src/lib/automation/processWebhook.ts):
 * when someone shares a specific Reel with the connected
 * account in DMs, OpenDM DMs them back. Verified in code:
 * Reel-only (the webhook matches an ig_reel attachment or a
 * /reel/ URL — a shared photo post or carousel does not
 * trigger it); keywords NEVER filter reel_dm automations;
 * Instagram's once-per-user-per-automation dedupe applies.
 * Only shipped product facts: Free plan 1,000 DMs a month,
 * 1 Instagram account, automations unlimited; Starter ₹299,
 * Growth ₹499 (3 accounts), Pro ₹799 (5 accounts), 15-day
 * Starter-only trial, no card, auto-downgrade to Free. No
 * ratings, no testimonials, no invented numbers, no
 * competitor prices on this page.
 */

const PAGE_TITLE = "Instagram DM Share Trigger, Explained";
const PAGE_DESCRIPTION =
  "When someone shares your Reel, OpenDM can DM them automatically. The share trigger, explained — setup, examples and limits.";
const PAGE_PATH = "/features/dm-share-trigger";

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
    q: "What is the Instagram DM share trigger?",
    a: "When someone shares one of your Reels with you in DMs, OpenDM can DM them back automatically — with a link, a freebie or a thank-you. It is a trigger on the share itself, not on a comment or a keyword.",
  },
  {
    q: "Does it work on photos and carousels too?",
    a: "No — Reels only. The trigger fires when the shared message is a Reel. Sharing a photo post or a carousel does not trigger it, so pick a Reel for the automation.",
  },
  {
    q: "Do keywords filter the share trigger?",
    a: "No. The share trigger never filters on keywords — every share of the Reel you picked gets the DM. If you need a keyword gate, use comment-to-DM or a DM keyword trigger instead.",
  },
  {
    q: "Will the same person get the DM twice if they share twice?",
    a: "No. Instagram automations send one DM per person per automation, so a second share of the same Reel by the same person does not send a second DM.",
  },
  {
    q: "What does the free plan cover for the share trigger?",
    a: "The Free plan costs ₹0, needs no card, connects one Instagram account and covers 1,000 DMs a month with unlimited automations. A Reel that gets shared a few hundred times fits easily. When the volume passes 1,000 DMs a month, Starter is ₹299 a month with a 15-day free trial.",
  },
  {
    q: "Will it DM people who never shared my Reel?",
    a: "No. OpenDM never auto-DMs new followers and never messages people who never interacted with you. Every share-trigger DM starts with the person sharing your Reel with you first.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Trigger", "Someone shares your Reel with you"],
  ["Works on", "Reels only — not photos or carousels"],
  ["Keywords", "None — every share gets the DM"],
  ["Repeat shares", "One DM per person per automation"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function DmShareTriggerPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Share Trigger", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Instagram DM share trigger: when someone shares your Reel, OpenDM DMs them automatically. Reels only, no keyword filter. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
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
            <span className="text-foreground">Instagram DM Share Trigger</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Share Trigger
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A Reel takes off and people do the most flattering
              thing a viewer can do: they share it with a friend.
              Each share is a person who liked it enough to pass it
              on — and each one is a DM waiting to happen. The share
              trigger answers them the moment they share, with the
              link or the freebie, in the same DM thread where the
              share landed.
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

        {/* ── What the share trigger does ────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What it does</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What the share trigger <em>does</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Sharing is the strongest signal on Instagram: a
                  viewer does not just watch, they send your Reel to
                  someone. When that share lands in your DMs, the
                  trigger fires and OpenDM sends your DM back to the
                  person who shared — a thank-you, a freebie link, a
                  next step. The conversation starts in the same
                  thread where the share arrived, so it never feels
                  like a cold message.
                </p>
                <p>
                  It works per Reel. You pick one Reel, write one DM
                  and turn it on. Shares of any other Reel do not
                  trigger it — each Reel gets its own automation,
                  its own DM and its own link.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── How it differs from comment-to-DM ──────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">How it differs</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How it differs from <em>comment-to-DM</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment-to-DM waits for a word: someone comments a
                  keyword and the DM follows. The share trigger waits
                  for an action instead — no keyword, no comment, no
                  word to type. Every share of the Reel gets the DM,
                  because the share itself is the intent. That makes
                  it the right trigger for Reels people pass on, and
                  the wrong one when you need to know what the
                  person wants: for that, use a keyword.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Share, not a keyword",
                  body: "The trigger is the share itself. Nobody has to type a word — the DM follows the action.",
                },
                {
                  title: "One Reel at a time",
                  body: "Each automation watches one Reel you picked. Shares of other Reels do not trigger it.",
                },
                {
                  title: "Same thread, instant reply",
                  body: "The DM lands in the thread where the share arrived, while the Reel is still open on their screen.",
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

        {/* ── Setting it up on a Reel ────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting it up <em>on a Reel</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Create a new automation and choose the Shared Reel
                  to DM type. Pick the Reel from the picker, write
                  the DM — three lines: thank them for sharing,
                  deliver the link, ask one question — and turn it
                  on. There is no keyword to set: the trigger never
                  filters on keywords, so every share of that Reel
                  gets the same DM.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Best uses ──────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Best uses</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Best uses: viral Reels <em>and freebies</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The trigger shines on Reels people share: a free
                  guide, a tool, a template, a result worth passing
                  on. The DM carries the freebie link to the person
                  who shared it — and to the friend they shared it
                  with, the Reel itself is the proof. It also works
                  for launches: share the launch Reel and the DM
                  carries the early-access link.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Limits to know ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Limits</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Limits <em>to know</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Three limits, all by design. First, Reels only —
                  sharing a photo post or a carousel does not
                  trigger it. Second, no keyword filter — every
                  share of the picked Reel gets the DM, so the DM
                  must work for any sharer. Third, one DM per person
                  per automation — if the same person shares the same
                  Reel twice, they get the DM once.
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
                Pricing that <em>fits a viral Reel</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  The Free plan costs ₹0, needs no card, connects one
                  Instagram account and covers 1,000 DMs a month with
                  unlimited automations — enough for a Reel shared a
                  few hundred times. When the share volume passes
                  1,000 DMs a month, Starter at ₹299 a month adds
                  unlimited DMs with a 15-day free trial and no card.
                  The trial never auto-charges — it returns to Free
                  on its own. For the full list, see{" "}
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
                  href="/instagram-dm-automation-examples"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  More automation examples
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
                Answer the share <em>while it is still open</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                One Reel, one DM with the link. The Free plan covers 1,000 DMs a month, no card needed.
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
