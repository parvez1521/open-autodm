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
 * /cross-post-instagram-to-facebook — SEO guide (2026-12-05,
 * programmatic SEO batch 3, Tier 2).
 * Why cross-post instead of re-uploading, what cross-posts, setting
 * up the Facebook Page connection, what posts when and what does
 * not, and Instagram/YouTube coming soon. Facts as shipped:
 * cross-posting to Facebook is live (video upload up to 50 MB to a
 * connected Facebook Page); Instagram and YouTube cross-posting is
 * coming soon. Cross Posting covers Facebook, Instagram, YouTube,
 * TikTok and Threads — no other platform is named here. Only
 * shipped product facts otherwise: Free plan 1,000 DMs a month, 1
 * Instagram account, automations unlimited; Starter ₹299 with a
 * 15-day free trial, no card, auto-downgrade to Free. No ratings,
 * no testimonials, no invented numbers. No competitor prices on
 * this page.
 */

const PAGE_TITLE = "Cross Post Instagram to Facebook Automatically";
const PAGE_DESCRIPTION =
  "Cross post Instagram to Facebook automatically with OpenDM: Reels and posts go to your Page without re-uploading. Free plan available.";
const PAGE_PATH = "/cross-post-instagram-to-facebook";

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
    q: "What does it mean to cross-post Instagram to Facebook?",
    a: "Your video goes to your Facebook Page without a second upload. You upload once in OpenDM and it publishes to the Page — the same video, the same caption, no opening Facebook to post it again.",
  },
  {
    q: "What can I cross-post to Facebook?",
    a: "Videos — Reels and video posts — up to 50 MB per file. You upload the video in OpenDM, pick your connected Facebook Page, and publish. Photo-only posts are not part of the video cross-post flow.",
  },
  {
    q: "Do I need a Facebook Page to cross-post?",
    a: "Yes. Cross-posting publishes to a Facebook Page you admin, so the Page has to be connected in OpenDM first. The connection runs through Meta's official API.",
  },
  {
    q: "Can I cross-post to Instagram or YouTube too?",
    a: "Not yet — Instagram and YouTube cross-posting is coming soon. Facebook cross-posting is live now, and the same upload flow will carry the other platforms when their approvals land.",
  },
  {
    q: "Does cross-posting cost extra?",
    a: "No. Cross posting is part of OpenDM — the Free plan covers it alongside 1,000 DMs a month and unlimited automations. Paid plans start at Starter ₹299 a month.",
  },
  {
    q: "Will the Facebook post look like a normal post?",
    a: "Yes. It publishes to your Page as a normal video post, with the caption you wrote. The audience on Facebook sees the same video your Instagram audience saw — no re-upload, no watermark, no second edit.",
  },
];

const KEY_FACTS: [string, string][] = [
  ["Facebook", "Live now — video to your Page"],
  ["Instagram", "Cross-posting coming soon"],
  ["YouTube", "Cross-posting coming soon"],
  ["Video limit", "Up to 50 MB per file"],
  ["DMs", "1,000/month on Free, unlimited on paid plans"],
  ["Cost to start", "₹0, no card needed"],
];

export default function CrossPostInstagramToFacebookPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        scriptId="breadcrumb-jsonld"
        items={[
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Cross Post Instagram to Facebook Automatically", item: `${SITE_URL}${PAGE_PATH}` },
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
        description="Cross post Instagram videos to Facebook automatically: one upload publishes to your Page. Free plan: 1,000 DMs a month; paid plans from ₹299/mo."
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
            <span className="text-foreground">Cross Post Instagram to Facebook Automatically</span>
          </nav>
          <Reveal className="mt-8 max-w-3xl">
            <h1 className="font-heading text-[38px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Cross Post Instagram to Facebook Automatically
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed">
              You made the video once. Posting it twice — once on
              Instagram, once on Facebook — is the kind of work a tool
              should do. Cross-posting uploads your video once and
              publishes it to your Facebook Page, with the same caption,
              without re-uploading and without opening Facebook.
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
                href="/auto-facebook-dm"
                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Facebook automation too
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

        {/* ── Why cross-post ─────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Why bother</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Why cross-post <em>instead of re-uploading</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Re-uploading is not just a second upload. It is a second
                  caption, a second round of tags, a second chance to
                  upload the wrong cut — and a second place to remember to
                  post. The audience on Facebook is not the audience on
                  Instagram: older, different hours, different habits. The
                  same video reaches people who would never see the Reel,
                  and it does so without a second edit.
                </p>
                <p>
                  Cross-posting removes the second job. One upload, one
                  caption, one publish — and the video is live in both
                  places. The time saved is small per post and large per
                  month: three Reels a week is twelve re-uploads a month
                  you never do.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── What cross-posts ───────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">What goes across</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What cross-posts: <em>Reels and posts</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Video cross-posts: Reels and video posts, up to 50 MB
                  per file, published to your connected Facebook Page with
                  the caption you wrote. The Facebook post looks like a
                  normal video post — no watermark, no second edit, no
                  &ldquo;shared from&rdquo; label. Photo-only posts are
                  not part of the video cross-post flow; the flow is built
                  for video.
                </p>
              </div>
            </Reveal>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Reels, as videos",
                  body: "Your Reel uploads once and publishes to the Page as a video post, with the same caption.",
                },
                {
                  title: "Up to 50 MB per file",
                  body: "The video upload limit is 50 MB. Longer or heavier files need a trim or a smaller export first.",
                },
                {
                  title: "One caption, both places",
                  body: "The caption you write travels with the video. No rewriting it for the second platform.",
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

        {/* ── Setting up the Page ────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Setup</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Setting up the <em>Facebook Page connection</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Cross-posting publishes to a Facebook Page you admin, so
                  the Page has to be connected first. The connection runs
                  through Meta&rsquo;s official API: you sign in with
                  Facebook, pick the Page, and grant the publishing
                  permission. Your Facebook password is never typed into
                  OpenDM.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Connect the Page",
                  body: "Open Cross Posting, connect your Facebook Page through Meta's official API, and pick the Page you admin.",
                },
                {
                  n: "02",
                  title: "Upload the video",
                  body: "Upload the video file — up to 50 MB — write the caption, and pick the Page it publishes to.",
                },
                {
                  n: "03",
                  title: "Publish",
                  body: "Publish once. The video goes to your Page as a normal video post, and the job is done.",
                },
              ].map((step) => (
                <div key={step.n} className="bg-card p-6 sm:p-8">
                  <p className="font-accent text-lg italic text-muted-foreground">{step.n}</p>
                  <h3 className="mt-3 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── What posts when ────────────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">The fine print</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                What posts when — <em>and what does not</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  What posts: the video you upload, to the Page you pick,
                  when you hit publish. What does not post: anything you
                  did not upload — cross-posting does not watch your
                  Instagram feed and mirror it on its own, and it does not
                  repost old videos. Each cross-post is one deliberate
                  upload, one deliberate publish. And comments on the
                  Facebook post are Facebook comments — the comment-to-DM
                  automations run on Instagram and on your Facebook Page
                  through the automations you set up, not through
                  cross-posting itself. For Facebook comment replies, see{" "}
                  <a href="/auto-facebook-dm" className="font-medium text-foreground underline underline-offset-4">
                    Facebook DM automation
                  </a>
                  .
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Instagram and YouTube ──────────────────────── */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20 lg:px-8">
            <Reveal className="max-w-3xl">
              <p className="micro-label">Coming soon</p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.05] sm:text-4xl">
                Instagram and YouTube: <em>coming soon</em>
              </h2>
              <RevealRule className="mt-6 max-w-24" />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
                <p>
                  Facebook is live now. Instagram cross-posting waits on
                  Meta&rsquo;s approval for the publishing permission, and
                  YouTube cross-posting waits on its own setup — both are
                  coming soon, through the same upload flow. When they
                  land, the same video will go to all three places from
                  one upload.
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
                Post once, <em>publish twice</em>
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Connect the Page, upload the video, publish. The Free plan covers 1,000 DMs a month too, no card needed.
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
