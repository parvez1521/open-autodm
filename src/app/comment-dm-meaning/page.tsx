import type { Metadata } from "next";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
} from "next-seo";
import { ArrowRight, Check, ShieldCheck } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { Reveal, RevealRule } from "@/components/home/Reveal";
import { SITE_URL } from "@/lib/seo/schema";

/**
 * /comment-dm-meaning — SEO explainer (2026-12-05, programmatic
 * SEO batch 1, Tier 1).
 * What "comment DM" means, where you see it, how comment-to-DM
 * works step by step, the Hindi meaning, why creators use it, and
 * how to set it up. Only shipped product facts: Free plan 1,000
 * DMs a month, 1 Instagram account, automations unlimited;
 * Starter ₹299, Growth ₹499, Pro ₹799, 15-day free trial on
 * Starter only, no card, auto-downgrade to Free. No ratings, no
 * testimonials, no invented numbers.
 */

const PAGE_TITLE = "Comment DM Meaning Explained (with Hindi)";
const PAGE_DESCRIPTION =
  "Comment DM meaning explained: when a creator says “comment DM”, they mean comment a word and get the link by DM. Includes the Hindi meaning and how it works.";
const PAGE_PATH = "/comment-dm-meaning";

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
    q: "What does “comment DM” mean?",
    a: "It means: comment a word on the post, and the creator will send you the link by DM. The creator picks the word — LINK, PRICE, GUIDE — and an automation watches for it, replies to your comment publicly, and sends the link to your DMs.",
  },
  {
    q: "Is “comment DM” safe? Will I get spammed?",
    a: "Commenting a keyword sends you one DM with the link you asked for. The automation cannot message people who never commented, and it sends at most one DM per person per automation per day. If the DM is not what you asked for, you can ignore it or block the account like any other DM.",
  },
  {
    q: "Comment DM ka matlab kya hai?",
    a: "Comment DM ka matlab hai: post par ek word comment karo, aur link ya guide aapko DM mein mil jayega. Creator caption mein word batata hai — jaise LINK ya PRICE — aap wahi word comment karte ho, aur automation aapko DM bhej deta hai.",
  },
  {
    q: "Why do creators say “comment DM” instead of putting the link in the caption?",
    a: "Two reasons. Instagram captions do not make links clickable, so the link has to travel by DM. And every comment tells Instagram the post is worth showing to more people, so the post reaches further while the link still gets delivered.",
  },
  {
    q: "Can I set up comment-to-DM on my own page?",
    a: "Yes. Connect your Instagram Business or Creator account, pick a post and a keyword, write the public reply and the DM, and test it from a second account. The Free plan on open-autoDM covers 1,000 DMs a month with unlimited automations, no card needed.",
  },
  {
    q: "Does comment-to-DM work on Reels and regular posts?",
    a: "Yes. Comment-to-DM matches by post ID with no media-type filter, so a keyword comment on a Reel or on a regular photo or carousel post triggers the same automation. Only the DM-share trigger is Reel-specific.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Short answer", "Comment a word, get the link by DM"],
  ["Where you see it", "Reels and posts, in captions"],
  ["Setup time", "About 10 minutes"],
  ["Cost to start", "₹0, no card needed"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Automations", "Unlimited on every plan"],
];

export default function CommentDmMeaningPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Comment DM Meaning", item: `${SITE_URL}${PAGE_PATH}` },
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
            <span className="text-foreground">Comment DM Meaning</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              What Does &ldquo;Comment DM&rdquo; Mean?
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              The short answer: when a creator says &ldquo;comment DM&rdquo;,
              they mean comment a word on the post and the link will
              arrive in your DMs. The creator picks the word — LINK,
              PRICE, GUIDE — and an automation watches for it, replies
              to your comment in public, and sends the link to your
              private messages. This page explains the whole loop, the
              Hindi meaning, and why creators use it instead of putting
              the link in the caption.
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

        {/* ── The short answer ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The short answer</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Comment a word, <em>get the link</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  A creator posts a Reel about a free guide, a checklist,
                  a template, or a discount code. The caption says
                  something like &ldquo;Comment LINK and I will DM you
                  the guide.&rdquo; You comment LINK. Within moments, two
                  things happen: a public reply appears under your
                  comment — &ldquo;Sent, check your DMs&rdquo; — and a
                  private DM arrives carrying the guide. That is the
                  whole meaning. &ldquo;Comment DM&rdquo; is the
                  shorthand for that exchange, and the word you comment
                  is called the keyword.
                </p>
                <p>
                  Nothing about it is a trick. The creator is not hiding
                  the link to be difficult — Instagram captions do not
                  make links clickable, so the link has to travel by DM.
                  And the automation behind it can only message people
                  who commented first: it cannot DM strangers, it cannot
                  blast messages, and it sends at most one DM per person
                  per automation per day.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Where you see it ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Where it appears</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Where you see &ldquo;comment DM&rdquo;
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Mostly on Reels, because Reels are where the audience
                  is — but the same words appear under regular posts,
                  photo carousels, and giveaway announcements. The
                  pattern is always the same: the creator names a word in
                  the video or the caption, and the comments fill up with
                  that one word. You will see it under free guides
                  (&ldquo;Comment GUIDE&rdquo;), discount codes
                  (&ldquo;Comment PRICE&rdquo;), waitlists
                  (&ldquo;Comment WAITLIST&rdquo;), and giveaways
                  (&ldquo;Comment WIN&rdquo;). The word changes; the
                  exchange does not.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Free guides and checklists",
                  body: "“Comment GUIDE” — the guide arrives by DM, and the creator never has to paste the same link a hundred times.",
                },
                {
                  title: "Discount codes and prices",
                  body: "“Comment PRICE” — the price or the code lands in your DMs, not in a public comment for everyone to copy.",
                },
                {
                  title: "Waitlists and launches",
                  body: "“Comment WAITLIST” — the signup link arrives by DM, and the creator builds the launch list while the post is still fresh.",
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

        {/* ── How it works ─────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How it works</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How comment-to-DM works, <em>step by step</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  n: "01",
                  title: "The creator picks a keyword",
                  body: "One short word, easy to type and hard to misspell. LINK for a guide, WAITLIST for what is coming next.",
                },
                {
                  n: "02",
                  title: "You comment the keyword",
                  body: "You type the word under the post. That comment is the trigger — nothing happens until you comment.",
                },
                {
                  n: "03",
                  title: "The public reply appears",
                  body: "The tool replies to your comment for everyone to see — “Sent, check your DMs” — so others know commenting works.",
                },
                {
                  n: "04",
                  title: "The DM arrives with the link",
                  body: "A private DM carries the guide, code or signup link. It goes out inside the 24-hour messaging window.",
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
                Behind those four steps is an automation running through
                Meta&rsquo;s official API, on the creator&rsquo;s own Meta
                login. The mechanics in full are on{" "}
                <a href="/features/comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  how comment-to-DM works
                </a>{" "}
                and the comment-triggered automations on{" "}
                <a href="/instagram-comment-to-dm" className="font-medium text-foreground underline underline-offset-4">
                  Instagram comment-to-DM
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Hindi meaning ────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Hindi mein</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                &ldquo;Comment DM ka matlab&rdquo; in Hindi
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Comment DM ka matlab hai: post par ek word comment karo,
                  aur link ya guide aapko DM mein mil jayega. Creator
                  caption mein word batata hai — jaise LINK ya PRICE —
                  aap wahi word comment karte ho, aur automation aapko DM
                  bhej deta hai. DM mein link aata hai, aur saath mein
                  ek public reply bhi dikhta hai taaki sabko pata chale
                  ki comment karne se link milta hai.
                </p>
                <p>
                  Ye koi trick nahi hai. Instagram ke caption mein link
                  clickable nahi hota, isliye link DM se bhejna padta hai.
                  Aur automation sirf unhi logon ko DM bhej sakta hai
                  jinhone comment kiya ho — bina comment ke kisi ko DM
                  nahi jata.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Why creators use it ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why it exists</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why creators <em>use it</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Two reasons, and both are honest. The first is the
                  link itself: Instagram captions do not make links
                  clickable, and the bio holds one link at a time. A DM
                  is the only place the link reliably reaches the person
                  who asked for it. The second is reach: every comment
                  tells Instagram the post is worth showing to more
                  people. A post with a hundred keyword comments travels
                  further than the same post with ten — and the link
                  still gets delivered to every single commenter,
                  whether the creator is awake or not.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
                  <span>
                    The same loop is what makes it safe to run: it only
                    answers people who commented first, it sends inside
                    Meta&rsquo;s messaging windows, and it runs through
                    the official Meta API on the creator&rsquo;s own Meta
                    login. A tool that DMs strangers or asks for the
                    account password is not this.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Set it up ────────────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Your page</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                How to set it up for <em>your own page</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Three steps, about ten minutes. Connect your Instagram
                  Business or Creator account, pick a post and a keyword,
                  write the public reply and the DM — then test it from
                  a second account before you post. The Free plan on
                  open-autoDM covers 1,000 DMs a month with unlimited
                  automations and needs no card, so the first campaign
                  costs nothing. The full setup guide is{" "}
                  <a href="/auto-dm" className="font-medium text-foreground underline underline-offset-4">
                    how to set up DM automation
                  </a>{" "}
                  — start there, and the keyword you pick is the one
                  your audience will type.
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
                  href="/pricing"
                  className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  See pricing
                </a>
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
                Now you know what it means — <em>use it</em> on your next post
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Create the free account, connect Instagram, and put your first keyword live in minutes. No card — the loop is free.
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
