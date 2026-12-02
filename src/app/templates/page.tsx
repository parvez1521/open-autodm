import type { Metadata } from "next";
import { ArrowRight, Check } from "@/components/phosphor";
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
 * /templates — index page (Child C, 2026-12-01). Lists EXACTLY
 * the three real templates from src/lib/automation/templates.ts,
 * quoting each template's real keyword, description, opening
 * message, reveal button, response text and link placeholder.
 * There is no PRICE template and no fourth template: PRICE is an
 * example keyword a user types themselves. A template only
 * prefills the builder; nothing is auto-created, and the owner
 * reviews and edits everything before saving. The link in each
 * template is a placeholder the owner replaces with their own
 * destination. No testimonials, no ratings, no invented numbers.
 */
const TITLE = "Instagram DM Automation Templates";
const DESCRIPTION =
  "Three ready-made Instagram DM automation templates: Giveaway, Free guide and Waitlist. Each prefills the builder with its keyword, opening message and link response.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/templates" },
  openGraph: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
    url: "/templates",
  },
  twitter: {
    title: `${TITLE} | open-autoDM`,
    description: DESCRIPTION,
  },
};

const FAQS: readonly FaqEntry[] = [
  {
    q: "Do templates create automations automatically?",
    a: "No. A template only prefills the builder with a name, a trigger, an opening message, a reveal button and a link response. Nothing is auto-created: you review and edit everything, then save it like any other automation.",
  },
  {
    q: "Can I edit the DM text?",
    a: "Yes. Every part of a template is editable before you save it: the keyword, the opening message, the reveal button label and the link response. The template is a starting point, not a fixed message.",
  },
  {
    q: "Is there a PRICE template?",
    a: "No. PRICE is not a shipped template. It is an example keyword you can type yourself when a post is about something for sale: the commenter asks for the price, and the DM carries the details privately.",
  },
  {
    q: "Do templates cost extra?",
    a: "No. Templates are included on every plan, Free included. They prefill the same builder every plan uses, and DMs are unlimited on paid plans (1,000 a month on Free) and automations are unlimited on every plan.",
  },
];

const TEMPLATES: {
  id: string;
  name: string;
  keyword: string;
  trigger: string;
  description: string;
  openingMessage: string;
  revealButton: string;
  responseText: string;
  responseLink: string;
}[] = [
  {
    id: "giveaway",
    name: "Giveaway",
    keyword: "GIVEAWAY",
    trigger: "Keyword comment",
    description: "Someone comments to enter, you DM them the entry link.",
    openingMessage: "Hey {username}! You're in — thanks for joining the giveaway 🙌",
    revealButton: "Send me the link",
    responseText: "Here's your giveaway entry link — good luck!",
    responseLink: "https://example.com/giveaway",
  },
  {
    id: "free-guide",
    name: "Free guide",
    keyword: "GUIDE",
    trigger: "Keyword comment",
    description: "Share a free guide or resource when someone asks for it.",
    openingMessage: "Hey {username}! Here's your free guide 🙌",
    revealButton: "Send me the link",
    responseText: "Here's your free guide — enjoy!",
    responseLink: "https://example.com/free-guide",
  },
  {
    id: "waitlist",
    name: "Waitlist",
    keyword: "WAITLIST",
    trigger: "Keyword sent in a DM",
    description: "Collect interested people on a waitlist via DM.",
    openingMessage: "Hey {username}! You're on the waitlist — I'll DM you as soon as it's open 🙌",
    revealButton: "Send me the link",
    responseText: "You're on the waitlist! Here's what happens next:",
    responseLink: "https://example.com/waitlist",
  },
];

const HOW_TO_USE: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Open the New automation modal",
    body: "From your open-autoDM console, open the New automation modal and look at the template cards.",
  },
  {
    n: "02",
    title: "Pick a template",
    body: "Choose Giveaway, Free guide or Waitlist. The builder fills in with the template's name, trigger, opening message, reveal button and link response.",
  },
  {
    n: "03",
    title: "Edit everything",
    body: "Change the keyword, the DM copy and the destination link to your own. The link in each template is a placeholder, so replace it with the page your link should open.",
  },
  {
    n: "04",
    title: "Save and test from a second account",
    body: "Save the automation, then test it from a second Instagram account: comment the keyword, or send it in a DM for Waitlist, and check that the reply and the DM arrive with the right link.",
  },
];

export default function TemplatesPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <JsonLd data={softwareApplicationJsonLd()} />
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Templates", path: "/templates" },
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
            <a href="/templates" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground">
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
            <span className="text-foreground">Templates</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Instagram DM Automation Templates
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              Three ready-made starting points for your first automation.
              Each template prefills the builder with a name, a trigger, an
              opening message, a reveal button and a link response, so you
              start from working copy instead of a blank box. Nothing is
              auto-created: you review and edit everything before you save
              it, and the link in each template is a placeholder you replace
              with your own destination.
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
        </section>

        {/* ── The three templates ──────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">The templates</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Three templates, ready to <em>edit</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                These are the three templates in the product. The DM copy
                below is quoted exactly as it appears in the template, with
                {" {username} "} filled in with the commenter's name when the
                DM sends. The link in each one is a placeholder: replace it
                with your own page before you save.
              </p>
            </Reveal>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {TEMPLATES.map((t) => (
                <Reveal key={t.id}>
                  <article className="flex h-full flex-col rounded-xl border border-border bg-card p-6 sm:p-7">
                    <h3 className="font-heading text-xl font-semibold">{t.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
                    <dl className="mt-5 space-y-3 text-sm">
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Keyword
                        </dt>
                        <dd className="mt-1 font-heading font-semibold">{t.keyword}</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Trigger
                        </dt>
                        <dd className="mt-1 leading-relaxed">{t.trigger}</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Opening message
                        </dt>
                        <dd className="mt-1 leading-relaxed">&ldquo;{t.openingMessage}&rdquo;</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Reveal button
                        </dt>
                        <dd className="mt-1 leading-relaxed">&ldquo;{t.revealButton}&rdquo;</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Link response
                        </dt>
                        <dd className="mt-1 leading-relaxed">&ldquo;{t.responseText}&rdquo;</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Link placeholder
                        </dt>
                        <dd className="mt-1 break-all leading-relaxed">{t.responseLink}</dd>
                      </div>
                    </dl>
                  </article>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-8 max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                Two of the three templates run on a keyword comment: Giveaway
                and Free guide. Waitlist is different: it runs when someone
                sends the keyword in a DM, which suits an offer that is not
                open yet. The Free guide template is the one to start from
                when you want to deliver a lead magnet; the step-by-step
                setup is on the{" "}
                <a href="/instagram-dm-lead-magnet-delivery" className="font-medium text-foreground underline underline-offset-4">
                  lead magnet delivery page
                </a>
                . Creators can see the same loop in context on the{" "}
                <a href="/for-creators" className="font-medium text-foreground underline underline-offset-4">
                  creators page
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── How to use one ───────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="micro-label">How to use one</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                From template to live automation in <em>four steps</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {HOW_TO_USE.map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <Reveal className="mt-10 max-w-3xl">
              <ul className="space-y-3">
                {[
                  "Templates cost nothing extra and are on every plan, Free included.",
                  "A template never sends a DM by itself. It only fills in the builder until you save it.",
                  "Every template works with the same safety caps: 180 DMs per hour, the 24-hour window checked before every send, and 1 DM per person per automation per day.",
                ].map((line) => (
                  <li key={line} className="flex gap-3 text-[15px] leading-relaxed text-muted-foreground">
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
                Pick a template and make it <em>yours</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Start free, open the New automation modal, and edit your
                first template before your next post goes live.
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
