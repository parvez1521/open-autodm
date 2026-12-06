"use client";

import {
    ArrowRight,
    Books,
    ChartBar,
    ChatsCircle,
    Clock,
    Crosshair,
    FileText,
    FilmStrip,
    Lightbulb,
    Lightning,
    MagnifyingGlassPlus,
    PencilLine,
    PaperPlaneTilt,
    PlugsConnected,
    Timer,
    TrendUp,
    UserCheck,
    Waveform,
} from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { NodeEditor } from "@/components/ui/NodeEditor";
import { ScrollMorph } from "@/components/ui/ScrollMorph";
import { PipelineShowcase } from "@/components/home/PipelineShowcase";
import { DemoShowcase } from "@/components/home/DemoShowcase";
import { FlowBuilder } from "@/components/home/FlowBuilder";
import { CountUp } from "@/components/home/CountUp";
import { useEffect, useState, type ComponentType } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { FaqSection, getFaqs } from "@/components/home/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqPageJsonLd, softwareApplicationJsonLd } from "@/lib/seo/schema";
import { Reveal, RevealRule, Parallax } from "@/components/home/Reveal";
import {
  HERO_CREATOR_AVIF,
  HERO_CREATOR_IMG,
  STUDIO_DESK_IMG,
} from "@/lib/landing-images";
import { ScrollProgress } from "@/components/motion/primitives";
import { LIFT_HOVER, PRESS_HOVER, PRESS_TAP, SPRING_PRESS, SPRING_SNAPPY } from "@/lib/motion/presets";
import { PLANS, TRIAL_DAYS, isSelfServePaidPlan } from "@/lib/billing/catalogue";
import { formatPriceMinor } from "@/lib/billing/geo";
import { useDisplayCurrency } from "@/lib/billing/useDisplayCurrency";
import { OfferBanner } from "@/components/billing/OfferBanner";
import { discountedMonthlyMinor, type ActiveOffer } from "@/lib/billing/offers";
import { ScriptSampleShowcase } from "@/components/home/ScriptSampleShowcase";
import { TextToVoiceShowcase } from "@/components/home/TextToVoiceShowcase";
import { BrandIntro } from "@/components/home/BrandIntro";
import { EnterpriseInquiryModal } from "@/components/enterprise/EnterpriseInquiryModal";

const FEATURES = [
    {
        icon: ChatsCircle,
        title: "Comment to DM",
        body: "A keyword in a post or Reel comment triggers a Private Reply with your link, PDF, or offer. Instagram allows one within 7 days of the comment, and the engine checks before it sends.",
    },
    {
        icon: Lightning,
        title: "DM and story replies",
        body: "Keyword replies inside DMs and story mentions, plus an away mode that answers while you are offline, in the same conversation thread.",
    },
    {
        icon: ChartBar,
        title: "Analytics and live debug",
        body: "A comment-to-DM funnel, your top automations, and a debug stream that shows every webhook as it is verified, matched, queued, and sent.",
    },
    {
        icon: PencilLine,
        title: "Script Writer",
        note: "New",
        body: "Writes the Reel before the automation exists — three hook options, a timestamped script paced for speaking, caption and hashtags, ending on your comment keyword.",
        href: "#script-writer",
        linkLabel: "See an example",
    },
] as const;

const SAFETY: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    value?: string;
    count?: number;
    suffix?: string;
}[] = [
    { icon: Timer, count: 180, label: "DMs per hour, hard cap" },
    { icon: Clock, count: 24, suffix: "h", label: "window checked before every send" },
    { icon: UserCheck, count: 1, label: "DM per person, per automation, per day" },
    { icon: PlugsConnected, value: "HMAC", label: "SHA-256 signed webhook verification" },
];

const PILLARS = [
    {
        icon: Lightning,
        title: "Automate",
        href: "#automation",
        body: "Instagram comment-to-DM automation, DM and story replies, and hard safety caps on every send.",
    },
    {
        icon: FilmStrip,
        title: "Create",
        href: "#creator-studio",
        body: "Creator Studio covers the whole production line: niche, ideas, scripts, voiceover and SEO.",
    },
    {
        icon: TrendUp,
        title: "Grow",
        href: "#automation",
        body: "Analytics and a live debug stream show what is working, and the SEO workspace packages every video for discovery.",
    },
] as const;

const STUDIO_GROUPS = [
    {
        label: "Plan",
        tools: [
            {
                icon: Crosshair,
                name: "Niche Finder",
                does: "Score a topic before you commit to making the video.",
            },
            {
                icon: Lightbulb,
                name: "Next Video Ideas",
                does: "Generate your next videos from formats that already work.",
            },
        ],
    },
    {
        label: "Create",
        tools: [
            {
                icon: PencilLine,
                name: "Script Builder",
                does: "Build a video script section by section.",
            },
            {
                icon: Waveform,
                name: "Voiceover Studio",
                does: "Generate narration right in your browser, nothing is uploaded.",
            },
            {
                icon: FileText,
                name: "Transcript Tools",
                does: "Paste or upload a transcript you already have.",
            },
        ],
    },
    {
        label: "Package",
        tools: [
            {
                icon: MagnifyingGlassPlus,
                name: "SEO Workspace",
                does: "Package every video for search and discovery.",
            },
        ],
    },
    {
        label: "Reuse",
        tools: [
            {
                icon: Books,
                name: "Prompt Library",
                does: "Start from prompts that are ready to use.",
            },
        ],
    },
] as const;

const NAV_LINKS = [
    // SEO pass (2026-11-10, plan P4): the dedicated keyword page is
    // the first nav entry; the in-page anchors follow.
    { label: "Auto DM", href: "/auto-dm" },
    { label: "Automation", href: "#automation" },
    { label: "How it works", href: "#how" },
    { label: "Demo", href: "#demo" },
    { label: "Script Writer", href: "#script-writer" },
    { label: "Creator Studio", href: "#creator-studio" },
    { label: "FAQ", href: "#faq" },
    { label: "Pricing", href: "/pricing" },
] as const;

const HERO_LOOP_LINES = [
    "comment 'PRICE' → DM with the pricing sent",
    "comment 'LINK' → DM with the guide sent",
    "comment 'DEMO' → DM with the booking sent",
] as const;

/** A small living line under the hero CTAs: the loop, cycling.
 *  Static under prefers-reduced-motion. */
function HeroLoopChip() {
    const [idx, setIdx] = useState(0);
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const t = setInterval(() => setIdx((i) => (i + 1) % HERO_LOOP_LINES.length), 2600);
        return () => clearInterval(t);
    }, []);
    return (
        <p className="mt-4 flex items-center gap-2 font-mono text-[12px] text-muted-foreground" aria-live="off">
            <Lightning className="h-3.5 w-3.5 shrink-0 text-primary" />
            <AnimatePresence mode="wait">
                <motion.span
                    key={idx}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.3 }}
                >
                    {HERO_LOOP_LINES[idx]}
                </motion.span>
            </AnimatePresence>
        </p>
    );
}

/** Hosted-plan prices for the landing band come from the billing
 *  catalogue — the single source for these figures (owner-approved
 *  2026-11-08) — formatted by lib/billing/geo in the visitor's ONE
 *  geo currency (owner instruction, 2026-11-08 ~19:38 IST, extended
 *  2026-11-29 to per-country display: India → INR, Eurozone → EUR,
 *  UK → GBP, …; never two currencies together). */

/**
 * Homepage pricing details (owner directive, 2026-12-06): the plan
 * cards carry name → price → one descriptor only; the full feature
 * lines live in the pointer list BELOW the cards so the cards stop
 * looking merged and messy. The wording here is exactly the old
 * in-card lines — same facts, same order, nothing new, nothing
 * dropped.
 */
function homePlanDetailPoints(plan: (typeof PLANS)[number]): string[] {
    if (plan.customPricing) {
        // Enterprise: the one sentence that used to sit in its card.
        return [
            "More accounts, custom limits and priority support — Creator Studio and text-to-speech included, Cross platform posting coming soon.",
        ];
    }
    return [
        `${plan.limits.instagramAccounts} Instagram account${plan.limits.instagramAccounts === 1 ? "" : "s"}`,
        plan.limits.activeAutomations === null
            ? "Unlimited automations"
            : `${plan.limits.activeAutomations} active automations`,
        `${plan.limits.dmsPerMonth === null ? "Unlimited" : plan.limits.dmsPerMonth.toLocaleString("en-IN")} DMs / month`,
        plan.id === "free" ? "Creator Studio (limited)" : "Creator Studio included",
        "Text-to-speech included",
        ...(plan.id !== "free" ? ["Cross platform posting — Coming Soon"] : []),
    ];
}

/**
 * Hero entrance choreography — the reference [data-hero] CSS
 * system (Open Caption animation concepts, adopted 2026-11-09 by
 * owner directive, replacing the round-5 motion variants): the
 * headline's words rise masked one by one, the serif accent word
 * then runs the gradient text sweep, and sub / CTAs / proof fade
 * in after — all pure CSS from globals.css, held paused while the
 * brand intro plays (html[data-intro="play"] until .ce-out).
 * Fail-visible law still holds: the animations are CSS (they run
 * with or without hydration), reduced-motion visitors get the
 * static page, and coarse pointers paint sub/CTA immediately.
 */

export default function LandingPage({
    checkoutLive,
    trialAvailable,
    activeOffer = null,
}: {
    checkoutLive: boolean;
    trialAvailable: boolean;
    activeOffer?: ActiveOffer | null;
}) {
    // Geo display currency for the pricing band (INR until the
    // client resolves the visitor's country on mount).
    const currency = useDisplayCurrency();
    // Billing state for the pricing intro and FAQ (billing-copy
    // audit P2 + P3a, 2026-12-02): the flags arrive as props from
    // the server wrapper (src/app/page.tsx), which reads the SAME
    // BILLING_ENABLED / PAYMENTS_LIVE_MODE / provider state the
    // checkout and trial routes enforce — so the SSR HTML already
    // carries the live wording and crawlers / no-JS visitors see
    // exactly what a visitor sees. The state is seeded from the
    // props (never null) and the client-side fetch below only
    // refreshes it if the flags flipped after the server render.
    // The old null-until-fetch fallback ("checkout being switched
    // on") is gone: it was the SSR/visitor contradiction — the
    // served HTML said "being switched on" while visitors saw
    // "Checkout is live" once the fetch resolved.
    const [siteState, setSiteState] = useState<{ checkoutLive: boolean; trialAvailable: boolean }>({ checkoutLive, trialAvailable });
    // Enterprise inquiry modal (owner order, 2026-12-04): the
    // homepage Enterprise card's Contact us opens the same form as
    // the pricing page — the old mailto: link did nothing on
    // devices without a mail client.
    const [enterpriseOpen, setEnterpriseOpen] = useState(false);
    useEffect(() => {
        let cancelled = false;
        fetch("/api/public/site-state")
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (!cancelled && json && typeof json.checkoutLive === "boolean" && typeof json.trialAvailable === "boolean") {
                    setSiteState(json);
                }
            })
            .catch(() => {
                /* offline / blocked: keep the conservative fallback */
            });
        return () => {
            cancelled = true;
        };
    }, []);
    // Continuous numbering for the Creator Studio index (01-10 across groups).
    let toolNumber = 0;

    return (
        <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen bg-background text-foreground overflow-x-clip">
            {/* Structured data (SEO pass, 2026-11-10, plan P3): the
                product entity + an FAQPage built from the visible
                FAQ's own data, so schema and page never drift. */}
            <JsonLd data={softwareApplicationJsonLd()} />
            <JsonLd data={faqPageJsonLd(getFaqs(siteState.checkoutLive))} />
            <BrandIntro />
            <ScrollMorph />
            <ScrollProgress />

            {/* Header */}
            <header className="relative z-10 border-b border-border">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
                    <div className="flex items-center gap-3">
                        <LogoMark className="h-8 w-8" />
                        <LogoWordmark className="text-[15px]" />
                    </div>
                    <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
                        {NAV_LINKS.map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                className="inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>
                    <div className="flex items-center gap-2">
                        <a
                            href="/login"
                            className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
                        >
                            Sign in
                        </a>
                        <motion.a
                            href="/get-started"
                            whileHover={PRESS_HOVER}
                            whileTap={PRESS_TAP}
                            transition={SPRING_PRESS}
                            className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                        >
                            Get started
                        </motion.a>
                    </div>
                </div>
            </header>

            <main className="relative z-10">
                {/* ── Hero ───────────────────────────────────────────
                    data-no-reveal: the hero must never be morph-scaled or
                    rotated - the scale/rotate entrance clipped the second
                    line of the headline mid-animation. */}
                <section data-no-reveal className="mx-auto max-w-7xl px-6 pb-20 pt-14 lg:px-10 lg:pb-28 lg:pt-20">
                    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16">
                        <div className="max-w-3xl">
                        <h1 className="font-heading text-[40px] font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[56px]">
                            <span className="hero-mask"><span data-hero="word" style={{ "--hero-d": "0ms" } as React.CSSProperties}>Turn</span></span>{" "}
                            <span className="hero-mask"><span data-hero="word" style={{ "--hero-d": "75ms" } as React.CSSProperties}>comments</span></span>{" "}
                            <span className="hero-mask"><span data-hero="word" style={{ "--hero-d": "150ms" } as React.CSSProperties}>into</span></span>{" "}
                            <span className="hero-mask"><em data-hero="word" className="text-primary" style={{ "--hero-d": "225ms" } as React.CSSProperties}>customers</em></span>{" "}
                            <span className="hero-mask"><span data-hero="word" style={{ "--hero-d": "300ms" } as React.CSSProperties}>on</span></span>{" "}
                            <span className="hero-mask"><span data-hero="word" style={{ "--hero-d": "375ms" } as React.CSSProperties}>autopilot</span></span>
                        </h1>
                        <p
                            data-hero="sub"
                            className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground lg:text-lg lg:leading-relaxed"
                        >
                            open-autoDM is Instagram comment-to-DM automation, hosted
                            and managed for you.
                        </p>
                        <div data-hero="cta" className="mt-8 flex flex-wrap items-center gap-3">
                            <span className="conic-glow-pill">
                                <motion.a
                                    href="/get-started"
                                    whileHover={PRESS_HOVER}
                                    whileTap={PRESS_TAP}
                                    transition={SPRING_PRESS}
                                    className="inline-flex h-11 items-center gap-2 rounded-full border border-obsidian/30 bg-side px-5 text-sm font-bold text-obsidian"
                                >
                                    Create your free account
                                    <ArrowRight className="h-4 w-4" />
                                </motion.a>
                            </span>
                            <motion.a
                                href="#platform"
                                whileHover={PRESS_HOVER}
                                whileTap={PRESS_TAP}
                                transition={SPRING_PRESS}
                                className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                                Explore the platform
                            </motion.a>
                        </div>
                        <div data-hero="points">
                            <HeroLoopChip />
                        </div>
                        </div>

                        {/* Round 4 (2026-11-08): the human side of the loop —
                            a generated editorial photograph, no text in frame.
                            2026-11-09: it arrives with the reference "stream"
                            motion (rise + settle, then a subtle float) via
                            data-hero="stream" — see globals.css. */}
                        <figure data-hero="stream" className="hidden lg:block">
                            <picture className="contents">
                              <source srcSet={HERO_CREATOR_AVIF} type="image/avif" />
                              <source srcSet={HERO_CREATOR_IMG} type="image/webp" />
                              <img
                                  src={HERO_CREATOR_IMG}
                                  alt="A creator recording a short video on a phone mounted on a tripod"
                                  className="aspect-[4/5] w-full rounded-xl border border-border object-cover"
                                  loading="lazy"
                              />
                            </picture>
                        </figure>
                    </div>

                    {/* The product, doing its thing: drag the hub */}
                    <div data-hero="stream" className="mt-14 hidden lg:block">
                        <NodeEditor />
                    </div>

                    {/* Mobile hero visual: the loop in three rows (the
                        full NodeEditor above is desktop-only). */}
                    <div className="mt-12 lg:hidden">
                        <ol className="overflow-hidden rounded-xl border border-border">
                            <li className="flex items-center gap-3.5 border-b border-border bg-card px-4 py-3.5">
                                <ChatsCircle className="h-5 w-5 shrink-0 text-muted-foreground" />
                                <span className="text-sm">
                                    <span className="font-medium">A visitor comments your keyword</span>
                                    <span className="block text-[13px] text-muted-foreground">
                                        PRICE, LINK, DEMO — you choose the trigger
                                    </span>
                                </span>
                            </li>
                            <li className="flex items-center gap-3.5 border-b border-border bg-card px-4 py-3.5">
                                <Lightning className="h-5 w-5 shrink-0 text-muted-foreground" />
                                <span className="text-sm">
                                    <span className="font-medium">The automation matches it</span>
                                    <span className="block text-[13px] text-muted-foreground">
                                        A public reply goes out under the comment
                                    </span>
                                </span>
                            </li>
                            <li className="flex items-center gap-3.5 bg-card px-4 py-3.5">
                                <PaperPlaneTilt className="h-5 w-5 shrink-0 text-muted-foreground" />
                                <span className="text-sm">
                                    <span className="font-medium">The DM lands in their inbox</span>
                                    <span className="block text-[13px] text-muted-foreground">
                                        Links, pricing or a booking — inside the 24-hour window
                                    </span>
                                </span>
                            </li>
                        </ol>
                    </div>
                </section>

                {/* ── Platform overview ────────────────────────────── */}
                <section id="platform" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20">
                            <Reveal>
                                <p className="micro-label">The platform</p>
                                <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                                    One platform, <em>three jobs</em>
                                </h2>
                                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                                    One console for the whole creator loop: the automation
                                    that brings the audience in, the studio that makes the
                                    next video, and the analytics that show what worked.
                                </p>
                                <RevealRule className="mt-6 max-w-24" />
                            </Reveal>
                            <div>
                                {PILLARS.map((p) => (
                                    <motion.a
                                        key={p.title}
                                        href={p.href}
                                        whileHover="hover"
                                        className="-mx-3 flex items-start gap-4 border-b border-border px-3 py-6 transition-colors last:border-b-0 hover:bg-muted/40"
                                    >
                                        <p.icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-1.5 text-[15px] font-semibold text-foreground">
                                                {p.title}
                                                <motion.span
                                                    className="inline-flex"
                                                    variants={{ hover: { x: 4 } }}
                                                    transition={SPRING_SNAPPY}
                                                >
                                                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                                </motion.span>
                                            </span>
                                            <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">
                                                {p.body}
                                            </span>
                                        </span>
                                    </motion.a>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Automation ───────────────────────────────────── */}
                <section id="automation" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">Automation</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            What it does
                        </h2>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>

                        <div className="mt-10 border-t border-border">
                            {FEATURES.map((f, i) => (
                                <Reveal key={f.title} delay={i * 0.07}>
                                <div
                                    className="grid gap-3 border-b border-border py-7 lg:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-8"
                                >
                                    <span className="font-mono text-[13px] text-muted-foreground lg:pt-1">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <h3 className="flex items-center gap-2.5 font-heading text-base font-semibold text-foreground">
                                        <f.icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                                        {f.title}
                                        {"note" in f && f.note ? (
                                            <span className="text-xs font-medium text-primary">{f.note}</span>
                                        ) : null}
                                    </h3>
                                    <div>
                                        <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                                        {"href" in f && f.href ? (
                                            <a
                                                href={f.href}
                                                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                                            >
                                                {f.linkLabel}
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </a>
                                        ) : null}
                                    </div>
                                </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── Live demo ────────────────────────────────────── */}
                <section id="demo" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">Live demo</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            Watch a comment become a <em>customer</em>
                        </h2>
                        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                            Pick a keyword, run the flow, and see exactly what your visitor
                            receives — simulated here, automatic on your account.
                        </p>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>
                        <div className="mt-10">
                            <DemoShowcase />
                        </div>
                    </div>
                </section>

                {/* ── Flow builder ─────────────────────────────────── */}
                <section id="builder" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">Try it yourself</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            Now build your own
                        </h2>
                        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                            Type a keyword, pick a reply style and choose what the DM
                            carries — the preview updates live, with the exact texts
                            your automation would send.
                        </p>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>
                        <div className="mt-10">
                            <FlowBuilder />
                        </div>
                    </div>
                </section>

                {/* ── How it works ─────────────────────────────────── */}
                <section id="how" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">The pipeline</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            How it works
                        </h2>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>
                        <div className="mt-10">
                            <PipelineShowcase />
                        </div>

                        <div className="mt-4 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
                            {SAFETY.map((s, i) => (
                                <Reveal key={s.label} delay={i * 0.07} className="h-full">
                                <div className="h-full bg-card px-5 py-4">
                                    <p className="flex items-center gap-2 font-heading text-xl font-semibold text-foreground">
                                        <s.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        {s.count !== undefined ? (
                                            <CountUp end={s.count} suffix={s.suffix ?? ""} />
                                        ) : (
                                            s.value
                                        )}
                                    </p>
                                    <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
                                        {s.label}
                                    </p>
                                </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── Script Writer spotlight ──────────────────────── */}
                <section id="script-writer" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
                            <div>
                                <Reveal>
                                <p className="micro-label">Spotlight</p>
                                <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                                    The script comes <em>first</em>
                                </h2>
                                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                                    The Script Writer lives inside the console. Give it a
                                    topic and it writes for the first three seconds first,
                                    because that is where a Reel is won.
                                </p>
                                <RevealRule className="mt-6 max-w-24" />
                                </Reveal>
                                <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        Three hook options, then a timestamped script paced at
                                        speaking speed for 15 to 90 second Reels
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        English, Hindi, or Hinglish, in the tone you pick
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        Runs on free AI. No extra
                                        Meta permission, no new data stored
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        The script ends on your keyword, and one click turns that
                                        keyword into the automation that answers it
                                    </li>
                                </ul>
                            </div>

                            {/* Example output, built in code like the real result.
                                P27: the sample now plays back at its own
                                timestamps (ScriptSampleShowcase) instead of
                                sitting static — same content, same card. */}
                            <ScriptSampleShowcase />
                        </div>
                    </div>
                </section>

                {/* ── Creator Studio ───────────────────────────────── */}
                <section id="creator-studio" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">The studio</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            Creator Studio
                        </h2>
                        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                            One console to plan, create and package every video, from
                            niche research to publish-ready SEO.
                        </p>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>

                        {/* Round 4 (2026-11-08): where the work happens —
                            a generated editorial photograph of a creator's desk.
                            Round 5: the figure drifts gently against the
                            scroll (Parallax) while its section arrives. */}
                        <Parallax amount={10}>
                        <figure className="mt-10">
                            <img
                                src={STUDIO_DESK_IMG}
                                alt="A creator's desk with a laptop, a studio microphone on a boom arm, and a notebook, ready to record"
                                className="aspect-[16/8] w-full rounded-xl border border-border object-cover"
                                loading="lazy"
                            />
                            <figcaption className="mt-3 flex items-baseline justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                                <span>Fig. 02 — The desk</span>
                                <span>Planned, scripted and packaged in the Studio</span>
                            </figcaption>
                        </figure>
                        </Parallax>

                        <div className="mt-12 space-y-12">
                            {STUDIO_GROUPS.map((group) => (
                                <Reveal key={group.label}>
                                <div>
                                    <h3 className="micro-label">{group.label}</h3>
                                    <div className="mt-4 border-t border-border">
                                        {group.tools.map((tool) => {
                                            toolNumber += 1;
                                            const n = String(toolNumber).padStart(2, "0");
                                            return (
                                                <motion.a
                                                    key={tool.name}
                                                    href="/studio"
                                                    whileHover="hover"
                                                    className="-mx-3 flex flex-col gap-1.5 border-b border-border px-3 py-5 transition-colors hover:bg-muted/40 sm:grid sm:grid-cols-[3.25rem_minmax(0,1fr)_minmax(0,1.35fr)_auto] sm:items-start sm:gap-6"
                                                >
                                                    <span className="font-mono text-[13px] text-muted-foreground sm:pt-0.5">
                                                        {n}
                                                    </span>
                                                    <span className="flex items-center gap-2.5 font-heading text-[15px] font-semibold text-foreground">
                                                        <tool.icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                                                        {tool.name}
                                                    </span>
                                                    <span>
                                                        <span className="block text-sm leading-relaxed text-muted-foreground">
                                                            {tool.does}
                                                        </span>
                                                    </span>
                                                    <motion.span
                                                        className="hidden shrink-0 sm:mt-1 sm:block"
                                                        variants={{ hover: { x: 4 } }}
                                                        transition={SPRING_SNAPPY}
                                                    >
                                                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                                    </motion.span>
                                                </motion.a>
                                            );
                                        })}
                                    </div>
                                </div>
                                </Reveal>
                            ))}
                        </div>

                        <div className="mt-12 flex flex-wrap items-center gap-4">
                            <motion.a
                                href="/studio"
                                whileHover={PRESS_HOVER}
                                whileTap={PRESS_TAP}
                                transition={SPRING_PRESS}
                                className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                            >
                                Open Creator Studio
                                <ArrowRight className="h-4 w-4" />
                            </motion.a>
                        </div>
                    </div>
                </section>

                {/* ── Text-to-Voice ──────────────────────────────── */}
                <section id="text-to-voice" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
                            <div>
                                <Reveal>
                                <p className="micro-label">Text-to-Voice</p>
                                <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                                    Give your script a <em>voice</em>
                                </h2>
                                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                                    Type the narration and pick a voice — English or Hindi — and the audio is ready for your Reel.
                                </p>
                                <RevealRule className="mt-6 max-w-24" />
                                </Reveal>
                                <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        Fish Audio voices in English and Hindi, with true previews
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        MP3 in one click — English also exports as a WAV in your browser
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                        Clone your own voice from a 10-second clip
                                    </li>
                                </ul>
                                <div className="mt-8">
                                    <motion.a
                                        href="/text-to-voice"
                                        whileHover={PRESS_HOVER}
                                        whileTap={PRESS_TAP}
                                        transition={SPRING_PRESS}
                                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                                    >
                                        Open Text-to-Voice
                                        <ArrowRight className="h-4 w-4" />
                                    </motion.a>
                                </div>
                            </div>

                            {/* Animated preview, built in code like the
                                real tool — not a screenshot. */}
                            <TextToVoiceShowcase />
                        </div>
                    </div>
                </section>

                {/* ── Pricing ──────────────────────────────────────── */}
                <section id="pricing" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal className="flex flex-wrap items-end justify-between gap-6">
                            <div className="max-w-2xl">
                                <p className="micro-label">Pricing</p>
                                <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                                    Simple, <em>honest</em> pricing
                                </h2>
                                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                                    {siteState.checkoutLive ? (
                                        <>
                                            Checkout is live — the Starter plan starts with a {TRIAL_DAYS}-day
                                            free trial — no card needed. No per-seat pricing and no
                                            per-message charges.
                                        </>
                                    ) : siteState.trialAvailable ? (
                                        <>
                                            Checkout is being switched on — the Starter plan opens with a{" "}
                                            {TRIAL_DAYS}-day free trial, no card needed.
                                        </>
                                    ) : (
                                        <>
                                            Checkout is being switched on — for now, start on the Free
                                            plan.
                                        </>
                                    )}
                                </p>
                                <RevealRule className="mt-6 max-w-24" />
                            </div>
                            <motion.a
                                href="/pricing"
                                whileHover={PRESS_HOVER}
                                whileTap={PRESS_TAP}
                                transition={SPRING_PRESS}
                                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                                Compare plans in full
                                <ArrowRight className="h-4 w-4" />
                            </motion.a>
                        </Reveal>

                        {/* Offer banner (Christmas / New Year 2026):
                            renders ONLY while a window is active — the
                            server wrapper passes the server-evaluated
                            offer (null before 15 Dec). */}
                        {activeOffer && (
                            <div className="mt-8 max-w-2xl">
                                <OfferBanner offer={activeOffer} />
                            </div>
                        )}

                        {/* Pricing columns (2026-11-08, owner screenshot
                            reference ~18:36 IST): the band uses the same
                            tall VERTICAL columns as /pricing — the five
                            plans stand side by side and each column's
                            content flows top-to-bottom (name → price →
                            limits down the column); Growth is highlighted
                            with a flat "Best value" banner and a stronger
                            brand outline. This replaces the stacked
                            full-width boxes, which were not what the
                            owner meant by "vertical". */}
                        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                            {PLANS.map((plan, i) => {
                                // Offer (Christmas / New Year 2026): the
                                // server-evaluated active window arrives
                                // as a prop — same rule as /pricing.
                                const originalMinor = plan.prices[currency].monthlyMinor;
                                const discountedMinor =
                                    activeOffer && isSelfServePaidPlan(plan)
                                        ? discountedMonthlyMinor(
                                              originalMinor,
                                              activeOffer.discountPct,
                                              currency,
                                          )
                                        : null;
                                return plan.customPricing ? (
                                    // Enterprise (owner instruction, 2026-11-08):
                                    // "For Business / Agency", Contact Us instead
                                    // of a price — no figure anywhere.
                                    <Reveal key={plan.id} delay={i * 0.05} className="h-full">
                                        <motion.div
                                            whileHover={LIFT_HOVER}
                                            transition={SPRING_SNAPPY}
                                            className="flex h-full flex-col border border-border p-5 sm:px-6"
                                        >
                                            <span className="font-heading text-[15px] font-semibold text-foreground">
                                                {plan.name}
                                                <span className="block font-sans text-[12px] font-normal text-muted-foreground">
                                                    For Business / Agency
                                                </span>
                                            </span>
                                            <span className="mt-2 font-heading text-xl font-semibold text-foreground">
                                                Custom
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setEnterpriseOpen(true)}
                                                className="mt-auto inline-flex cursor-pointer items-center gap-1.5 pt-4 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                                            >
                                                Contact us
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </button>
                                        </motion.div>
                                    </Reveal>
                                ) : (
                                    <Reveal key={plan.id} delay={i * 0.05} className="h-full">
                                        <motion.a
                                            href="/pricing"
                                            whileHover={LIFT_HOVER}
                                            transition={SPRING_SNAPPY}
                                            className={`flex h-full flex-col p-5 transition-colors hover:bg-muted/40 sm:px-6 ${
                                                plan.id === "creator-pro"
                                                    ? "border-2 border-primary"
                                                    : "border border-border"
                                            }`}
                                        >
                                            {plan.id === "creator-pro" && (
                                                <span className="-mx-5 -mt-5 mb-4 bg-[linear-gradient(120deg,#F97316,#EC4899)] px-3 py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-primary-foreground sm:-mx-6">
                                                    Best value
                                                </span>
                                            )}
                                            <span className="flex items-center gap-2.5 font-heading text-[15px] font-semibold text-foreground">
                                                {plan.name}
                                            </span>
                                            <span className="mt-2 font-heading text-xl font-semibold text-foreground">
                                                {discountedMinor !== null ? (
                                                    <>
                                                        {formatPriceMinor(discountedMinor, currency)}
                                                        <span className="ml-2 text-sm font-normal text-muted-foreground line-through">
                                                            {formatPriceMinor(originalMinor, currency)}
                                                        </span>
                                                    </>
                                                ) : (
                                                    formatPriceMinor(originalMinor, currency)
                                                )}
                                                <span className="text-[13px] font-normal text-muted-foreground"> / mo</span>
                                            </span>
                                            {discountedMinor !== null && activeOffer && (
                                                <span className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                                                    {activeOffer.label} — first month only, then{" "}
                                                    {formatPriceMinor(originalMinor, currency)} / mo. Ends{" "}
                                                    {activeOffer.endsLabel}.
                                                </span>
                                            )}
                                            <span className="mt-3 text-sm leading-relaxed text-muted-foreground">
                                                {plan.capabilityNotes[0]}
                                            </span>
                                            <span className="mt-auto pt-4">
                                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                            </span>
                                        </motion.a>
                                    </Reveal>
                                );
                            })}
                        </div>

                        {/* Plan details (owner directive, 2026-12-06):
                            the full feature lines live here as pointer
                            lists, grouped per plan — the cards above
                            carry name, price and one descriptor only,
                            so they stop looking merged and messy. */}
                        <div className="mt-10">
                            <p className="micro-label">What is included</p>
                            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                                {PLANS.map((plan) => (
                                    <div key={plan.id}>
                                        <p className="font-heading text-[15px] font-semibold text-foreground">
                                            {plan.name}
                                        </p>
                                        <ul className="mt-3 flex flex-col gap-1.5 text-sm leading-relaxed text-muted-foreground">
                                            {homePlanDetailPoints(plan).map((point) => (
                                                <li key={point} className="flex gap-2">
                                                    <span
                                                        aria-hidden="true"
                                                        className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                                                    />
                                                    <span>{point}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <p className="mt-8 text-[13px] leading-relaxed text-muted-foreground">
                            Safety and compliance features are included on every plan, Free
                            included, and are never metered.
                        </p>
                    </div>
                </section>

                {/* ── FAQ ──────────────────────────────────────────── */}
                <section id="faq" className="scroll-mt-16 border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <Reveal>
                        <p className="micro-label">Questions</p>
                        <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                            Frequently asked questions
                        </h2>
                        <RevealRule className="mt-6 max-w-24" />
                        </Reveal>
                        <div className="mt-10">
                            <FaqSection checkoutLive={siteState.checkoutLive} />
                        </div>
                    </div>
                </section>

                {/* The round-4 ink-texture band that sat here was
                    REMOVED 2026-11-10 (owner directive ~02:19 IST):
                    a decorative strip with no content — the page now
                    flows FAQ → final CTA directly. */}

                {/* ── Final CTA ────────────────────────────────────── */}
                <section className="border-t border-border">
                    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
                        <div className="mx-auto max-w-2xl text-center">
                            <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground lg:text-4xl">
                                Ready to turn comments into <em className="text-primary">customers</em>?
                            </h2>
                            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                                Create your free account — no card needed — connect Instagram, and
                                turn on your first automation.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                                <span className="conic-glow-pill">
                                    <motion.a
                                        href="/get-started"
                                        whileHover={PRESS_HOVER}
                                        whileTap={PRESS_TAP}
                                        transition={SPRING_PRESS}
                                        className="inline-flex h-11 items-center gap-2 rounded-full border border-obsidian/30 bg-side px-5 text-sm font-bold text-obsidian"
                                    >
                                        Get started
                                        <ArrowRight className="h-4 w-4" />
                                    </motion.a>
                                </span>
                                <motion.a
                                    href="/login"
                                    whileHover={PRESS_HOVER}
                                    whileTap={PRESS_TAP}
                                    transition={SPRING_PRESS}
                                    className="inline-flex h-11 items-center rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    Sign in
                                </motion.a>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Footer ───────────────────────────────────────── */}
                <footer className="border-t border-border">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-10">
                        <div className="flex items-center gap-2.5">
                            <LogoMark className="h-6 w-6" />
                            <span className="text-[13px] text-muted-foreground">
                                open-autoDM
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-5 text-[13px] text-muted-foreground">
                            {/* SEO pass (2026-11-10, plan P4): footer
                                link into the keyword landing page. */}
                            <a href="/auto-dm" className="transition-colors hover:text-foreground">
                                Auto DM
                            </a>
                            <a href="#demo" className="transition-colors hover:text-foreground">
                                Live demo
                            </a>
                            <a href="#faq" className="transition-colors hover:text-foreground">
                                FAQ
                            </a>
                            <a href="/brand-kit" className="transition-colors hover:text-foreground">
                                Brand Kit
                            </a>
                            <a href="/affiliates" className="transition-colors hover:text-foreground">
                                Affiliates
                            </a>
                            {/* P27: the legal pages exist as routes but were
                                not reachable from the landing page at all. */}
                            <a href="/privacy-policy" className="transition-colors hover:text-foreground">
                                Privacy Policy
                            </a>
                            <a href="/terms" className="transition-colors hover:text-foreground">
                                Terms
                            </a>
                            <a href="/data-deletion" className="transition-colors hover:text-foreground">
                                Data Deletion
                            </a>
                            <a href="/cookie-policy" className="transition-colors hover:text-foreground">
                                Cookie Policy
                            </a>
                            <a href="/accessibility" className="transition-colors hover:text-foreground">
                                Accessibility
                            </a>
                            <a href="/security" className="transition-colors hover:text-foreground">
                                Security
                            </a>
                            <a href="/support" className="transition-colors hover:text-foreground">
                                Support
                            </a>
                            <a href="/refund" className="transition-colors hover:text-foreground">
                                Refund &amp; Cancellation
                            </a>
                            <a href="mailto:support@opendm.in" className="transition-colors hover:text-foreground">
                                Contact
                            </a>
                            <a href="/login" className="transition-colors hover:text-foreground">
                                Sign in
                            </a>
                        </div>
                    </div>
                </footer>
            </main>
        </div>
        <EnterpriseInquiryModal isOpen={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />
        </MotionConfig>
    );
}
