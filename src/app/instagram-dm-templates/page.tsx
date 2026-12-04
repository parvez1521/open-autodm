import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQJsonLd } from "next-seo";
import { ArrowRight } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /instagram-dm-templates — SEO guide (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * DM message copy only: lead magnet delivery, giveaway and
 * waitlist templates, FAQ and support templates, and the 3-line
 * rule for writing your own. Distinct from /templates (the
 * general templates page) — this page is DM copy. Only shipped
 * product facts: Free plan 1,000 DMs a month, 1 Instagram
 * account, automations unlimited; Starter ₹299 with a 15-day
 * free trial, no card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers. No competitor prices on
 * this page.
 */

const PAGE_TITLE = "Instagram DM Templates That Get Replies";
const PAGE_DESCRIPTION =
  "Instagram DM templates that get replies: lead magnet delivery, giveaway entries, waitlists and FAQs — copy, paste and adapt them.";
const PAGE_PATH = "/instagram-dm-templates";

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
    q: "What is an Instagram DM template?",
    a: "A ready-written DM you reuse: the same message, with the link or file changed per offer. Templates keep every reply consistent — the same confirmation, the same delivery, the same follow-up question.",
  },
  {
    q: "How long should a DM template be?",
    a: "Three lines: confirm what was asked for, deliver the link or file, ask one follow-up question. Longer DMs read like a brochure and get ignored; shorter ones feel abrupt.",
  },
  {
    q: "Should I use the same template for every offer?",
    a: "No — the same shape, different words. The structure (confirm, deliver, ask) stays the same; the offer, the link and the follow-up change with the post. One template per offer, not one template for everything.",
  },
  {
    q: "Do templates sound robotic?",
    a: "They do when they are copied word for word from someone else. They do not when the words are yours: write them the way you talk, read them aloud once, and cut any line you would never say.",
  },
  {
    q: "Can I automate these templates?",
    a: "Yes. A comment-to-DM automation sends the template the moment someone comments the keyword, and a DM keyword trigger sends it when someone messages you the word. OpenDM's Free plan covers 1,000 DMs a month.",
  },
  {
    q: "What should a template never say?",
    a: "Never promise what you cannot deliver, never pressure with fake urgency, and never ask for a follow, a tag, or personal details in the first DM. The first DM is a delivery, not a demand.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Length", "Three lines: confirm, deliver, ask"],
  ["One per offer", "Same shape, different words"],
  ["Delivery", "Comment a keyword, the template goes out"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
  ["Cost to start", "₹0, no card needed"],
];

const TEMPLATE_GROUPS: {
  title: string;
  intro: string;
  templates: { label: string; text: string }[];
}[] = [
  {
    title: "Lead magnet delivery",
    intro: "The person asked for a file. Confirm it, deliver it, ask what they will do with it.",
    templates: [
      {
        label: "Checklist delivery",
        text: "Here is the checklist from the Reel — the three mistakes and how to fix each one. Which one are you fixing first?",
      },
      {
        label: "Free lesson delivery",
        text: "Here is the free lesson — ten minutes, no homework. Watch it and tell me the one thing that surprised you.",
      },
      {
        label: "Template pack delivery",
        text: "Here are the templates — five files, ready to use. Start with the first one and tell me how it goes.",
      },
    ],
  },
  {
    title: "Giveaway and waitlist",
    intro: "The person entered something. Confirm the entry, state the facts, say what happens next.",
    templates: [
      {
        label: "Giveaway entry",
        text: "You are entered. Here is your entry link and the rules — the draw closes Friday, and the winner is announced here first.",
      },
      {
        label: "Waitlist sign-up",
        text: "Here is the waitlist link. Join it and you get early access and the launch price when doors open.",
      },
      {
        label: "Drop alert",
        text: "The drop is live — here is the link. Stock is limited, so the early list gets it first.",
      },
    ],
  },
  {
    title: "FAQ and support",
    intro: "The person asked a question. Answer it, point to the detail, offer the next step.",
    templates: [
      {
        label: "Price question",
        text: "The price is on this page — here is the link. Sizes in stock are listed there too. Want me to hold your size?",
      },
      {
        label: "How it works",
        text: "It works like this: you comment the word, and the link arrives by DM. You just did it — here is the link again.",
      },
      {
        label: "Support handoff",
        text: "Good question — that one needs a human. I have passed it on, and you will hear back within a day. Anything else I can send you meanwhile?",
      },
    ],
  },
];

export default function InstagramDmTemplatesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Instagram DM Templates That Get Replies", item: `${SITE_URL}${PAGE_PATH}` },
        ]}
      />
      <FAQJsonLd
        scriptId="faq-jsonld"
        questions={FAQS.map((f) => ({ question: f.q, answer: f.a }))}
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
            <span className="text-foreground">Instagram DM Templates That Get Replies</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Templates That Get Replies
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              A DM template is a ready-written message you reuse: the
              same confirmation, the same delivery, the same follow-up
              question — with the link changed per offer. These nine are
              written to copy, paste and adapt: lead magnets, giveaways,
              waitlists, prices and support. Change the words to your own
              voice; keep the shape.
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
                All templates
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

        {/* ── What makes a template work ─────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The rule</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What makes a DM template <em>work</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A template works when the reader cannot tell it is a
                  template. That takes two things: your own words, and the
                  right length. Your own words, because a copied template
                  sounds copied — write it the way you talk, read it aloud
                  once, and cut any line you would never say. The right
                  length, because the DM has one job: confirm what was
                  asked for, deliver the link or file, and ask one
                  follow-up question. Three lines. Longer reads like a
                  brochure; shorter feels abrupt.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── The templates ──────────────────────────────── */}
        {TEMPLATE_GROUPS.map((group) => (
          <section key={group.title} className="border-t border-border">
            <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
              <Reveal className="max-w-3xl">
                <p className="micro-label">Copy-paste</p>
                <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                  {group.title}
                </h2>
                <RevealRule className="mt-6 max-w-24" />
                <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
                  {group.intro}
                </p>
              </Reveal>
              <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
                {group.templates.map((t) => (
                  <div key={t.label} className="bg-card p-6 sm:p-8">
                    <h3 className="font-heading text-lg font-semibold">{t.label}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      &ldquo;{t.text}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}

        {/* ── Writing your own ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Your own</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Writing your own: <em>the 3-line rule</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Line one confirms: what they asked for, in their words.
                  Line two delivers: the link, the file, the code — one
                  tap, no hunting. Line three asks one follow-up question,
                  and only one: which one are you fixing first, want me to
                  hold your size, what will you do with it. The question
                  is what turns a delivery into a conversation, and the
                  conversation is what turns a commenter into a customer.
                </p>
                <p>
                  The test for any template you write: read it aloud. If a
                  line sounds like something you would never say, cut it
                  or rewrite it in your words. Then send it to yourself
                  first — a template you would not want to receive is a
                  template you should not send. For more full flows with
                  the exact trigger words, see{" "}
                  <a href="/instagram-dm-automation-examples" className="font-medium text-foreground underline underline-offset-4">
                    the automation examples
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
                  href="/features/comment-to-dm"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  How comment-to-DM works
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
                Copy one, <em>send it tonight</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Pick the template closest to your offer, change the words to your own, and let the comments send it for you. The Free plan covers 1,000 DMs a month, no card needed.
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
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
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
