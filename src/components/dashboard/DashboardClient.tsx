"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { Spotlight } from "@/components/ui/Spotlight";
import { Wrench, CheckCircle, Circle, ArrowRight, Plus, PencilLine, Clock, X } from "@/components/phosphor";
import { useAutomations } from "@/hooks/useAutomations";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useActiveAccount } from "@/hooks/useActiveAccount";
import { useSetupStatus } from "@/hooks/useSetup";
import { useActivity } from "@/hooks/useActivity";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { TrafficGuardCard } from "@/components/dashboard/TrafficGuardCard";
import { cn } from "@/lib/utils";

/** "9 Dec 2026" style, matching the billing panel's date format. */
function formatPlanDate(iso: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? "—"
        : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatRelativeTime(dateStr: string): string {
    const timestamp = new Date(dateStr).getTime();
    if (isNaN(timestamp)) return "Recent";
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
}

/**
 * Dashboard client UI. Until 2026-11-10 this file WAS the route
 * page; the route file (src/app/(main)/dashboard/page.tsx) is now
 * a server wrapper that resolves the caller's plan-choice state
 * and passes the two server-computed flags below. Everything
 * interactive lives here, unchanged.
 *
 * Task F (2026-11-10): the dashboard NEVER force-navigates to the
 * plan picker (that redirect moved to the post-auth surfaces).
 * A customer who still owes the choice sees it here as the first
 * checklist step plus a dismissible banner (below) — a nudge,
 * not a gate.
 *
 * Props (owner directive, 2026-11-10):
 *  - isAdmin: the session email is in ADMIN_EMAILS (the /admin
 *    gate). Platform surfaces — the Setup Wizard button — render
 *    for admins only; customers never see them.
 *  - planChoiceDone: the plan-choice marker is set, or the
 *    billing workspace already has plan state (subscription or
 *    trial). Drives the first getting-started step.
 */
export default function DashboardClient({
    isAdmin = false,
    planChoiceDone = false,
}: {
    isAdmin?: boolean;
    planChoiceDone?: boolean;
} = {}) {
    const { account: connectedAccount, accountId, isLoading: activeAccountLoading } = useActiveAccount();
    // Audit fix (2026-11-22): the workspace loading flag is the
    // authoritative "still resolving" signal. Every list query below
    // is disabled while the scope is 'unavailable', and a disabled
    // TanStack query reports isLoading false with no data — so the
    // stats/system gates below read the workspace-resolving window
    // as loaded and flashed literal 0s / unchecked steps / "Idle"
    // before the real numbers landed (7 automations, 80 comments,
    // 99 DMs live). The flag joins every gate.
    const { loading: workspaceLoading } = useWorkspace();
    const { data: automations, isLoading: automationsLoading } = useAutomations(accountId);
    const { data: setup, isLoading: setupLoading } = useSetupStatus();

    // Fixed 30-day window, computed once per mount so the query key stays stable
    const analyticsRange = useMemo(() => {
        const now = Date.now();
        return {
            from: new Date(now - 30 * 86400_000).toISOString(),
            to: new Date(now).toISOString(),
        };
    }, []);
    const { data: analytics, isLoading: analyticsLoading } = useAnalytics({ ...analyticsRange, automationId: "all", accountId });
    // Activity feed (audit fix 2026-11-22, #12): useActivity now
    // rides the workspace scope like its siblings, so the feed no
    // longer 400s on the fail-closed workspace context and falls
    // through to "No recent events". isPending (not isLoading)
    // covers the disabled-pending window — same distinction the
    // plan card below makes — and isError gets an honest retryable
    // branch instead of the empty state.
    const { data: activities, isPending: isActivityPending, isError: isActivityError, refetch: refetchActivity } = useActivity(accountId, 15);
    // Plan card (2026-11-09): read from the SAME billing-status
    // resolution /billing uses (hooks/useBillingStatus) for the
    // active workspace — the dashboard previously derived plan state
    // from other signals, so it could contradict /billing (Starter
    // there, "Free" here) or render no plan card at all.
    // Round-2 QA fix (2026-11-09): the card keys off isPending, not
    // isLoading. While the workspace selection is still resolving
    // the billing query is DISABLED (scope 'unavailable'), and a
    // disabled React Query query reports isLoading=false with no
    // data and no error — the old `!billingStatus` branch read that
    // window as a failure and flashed "Your plan could not be
    // loaded here" on every cold load. isPending stays true until
    // the query has data or has actually failed, which is exactly
    // the loading-vs-error distinction the card needs.
    const { data: billingStatus, isPending: billingPending, isError: billingError } = useBillingStatus();

    // Plan-choice banner dismissal (Task F, 2026-11-10): local and
    // session-scoped on purpose — the banner is a nudge toward the
    // picker, never a gate; the persistent record of the choice is
    // the server-side marker / plan state, not this flag.
    const [planBannerDismissed, setPlanBannerDismissed] = useState(false);

    // Audit fix: while the numbers are in flight, the stats and the
    // System rows render neutral skeletons — never literal 0s or a
    // "Not connected" / "Idle" flash that reads as a dead engine.
    const statsLoading = workspaceLoading || automationsLoading || analyticsLoading;
    const systemLoading = workspaceLoading || setupLoading || automationsLoading;
    // The checklist has no loading gate of its own: while the
    // workspace / accounts / automations / billing reads resolve,
    // its steps compute from empty data and render unchecked —
    // a false "nothing is set up". While loading it renders neutral
    // skeleton rows instead (same window as the stats above).
    const checklistLoading = workspaceLoading || activeAccountLoading || automationsLoading || billingPending;

    const activeCount = automations?.filter(a => a.is_active).length ?? 0;
    const totalDms = automations?.reduce((sum, a) => sum + a.total_dms_sent, 0) ?? 0;

    // Getting-started checklist (owner directive, 2026-11-10): the
    // first step used to send every customer to the Setup Wizard
    // to save THEIR OWN Meta app credentials — the hosted service
    // runs on the platform's app, so that step is gone. The real
    // hosted journey is: choose a plan → connect Instagram →
    // create the first automation → turn it on. Plan-step
    // completion = the server-resolved marker/plan state, ORed
    // with the live billing status so a trial started moments ago
    // ticks the step without a reload.
    const billingPlanChosen =
        !!billingStatus &&
        ((billingStatus.subscription !== null &&
            !(
                billingStatus.subscription.planId === "free" &&
                billingStatus.subscription.status === "free"
            )) ||
            billingStatus.trial.active ||
            billingStatus.trial.endsAt !== null);
    const checklist = [
        { label: "Choose your plan", done: planChoiceDone || billingPlanChosen, href: "/pricing" },
        { label: "Connect your Instagram account", done: !!connectedAccount, href: "/settings" },
        { label: "Create your first automation", done: (automations?.length ?? 0) > 0, href: "/automations" },
        { label: "Activate it", done: activeCount > 0, href: "/automations" },
    ];
    const allDone = checklist.every(c => c.done);

    const stats = [
        { label: "Active automations", value: String(activeCount) },
        { label: "Comments · 30d", value: (analytics?.totals.comments ?? 0).toLocaleString() },
        { label: "DMs delivered", value: totalDms.toLocaleString() },
    ];

    return (
        <div className="w-full max-w-5xl mx-auto space-y-8 pb-16">

            {/* Plan-choice banner (Task F, 2026-11-10): shown while
                no plan choice is on record — the dashboard renders
                normally underneath; this only points at /pricing. */}
            {!planBannerDismissed && !(planChoiceDone || billingPlanChosen) && (
                <div
                    data-testid="plan-choice-banner"
                    className="flex items-center justify-between gap-4 bg-card border border-border rounded-xl px-5 py-4"
                >
                    <p className="text-[13.5px] text-muted-foreground">
                        <span className="font-semibold text-foreground">Choose your plan.</span>{" "}
                        Pick Free or a paid plan to finish setting up your workspace.
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                        <Link
                            href="/pricing"
                            className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-[13px] font-semibold text-background transition-opacity hover:opacity-90"
                        >
                            See plans
                        </Link>
                        <button
                            type="button"
                            onClick={() => setPlanBannerDismissed(true)}
                            aria-label="Dismiss"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h1 className="text-xl font-heading font-semibold tracking-tight text-foreground">
                        {connectedAccount ? <>Welcome back, <span className="text-primary">@{connectedAccount.username}</span></> : "Welcome"}
                    </h1>
                    <p className="text-[13px] text-muted-foreground mt-1">
                        Turn comments into customers on autopilot.
                    </p>
                </div>
                <Link
                    href="/automations"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[linear-gradient(120deg,#F97316,#EC4899)] text-[#1A1A1A] text-[13px] font-semibold shadow-xs hover:brightness-105 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                    <Plus className="w-3.5 h-3.5" />
                    New automation
                </Link>
            </div>

            {/* Stats — motion pass (2026-11-08): cards stagger in and
                the skeleton crossfades into the value when data lands. */}
            <Spotlight>
            <Stagger className={stats.length === 3 ? "grid grid-cols-1 sm:grid-cols-3 gap-3.5" : "grid grid-cols-2 lg:grid-cols-4 gap-3.5"}>
                {stats.map((stat) => (
                    <StaggerItem key={stat.label} className="surface-elevated rounded-xl p-5 flex flex-col justify-between gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="micro-label">{stat.label}</span>
                            <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {connectedAccount ? `@${connectedAccount.username}` : "Account"}
                            </span>
                        </div>
                        <AnimatePresence mode="wait" initial={false}>
                            {statsLoading ? (
                                <motion.div
                                    key="loading"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="mt-2 h-8 w-16 rounded-md bg-muted/60 animate-pulse"
                                    aria-label="Loading"
                                />
                            ) : (
                                <motion.p
                                    key="value"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="text-2xl font-heading font-semibold tracking-tight text-foreground mt-2 tabular-nums"
                                >
                                    {stat.value}
                                </motion.p>
                            )}
                        </AnimatePresence>
                    </StaggerItem>
                ))}
            </Stagger>
            </Spotlight>

            {/* Smart Comment Traffic Guard (only with a connected account) */}
            {accountId && <TrafficGuardCard accountId={accountId} />}

            {/* Recent Activity Feed (release-prep row 22; content-sanitised,
                owner-scoped via /api/activity — metadata only, no message bodies) */}
            {accountId && (
                <div className="bg-card border border-border rounded-xl p-5 space-y-3" data-testid="recent-activity-feed">
                    <div className="flex items-center justify-between border-b border-border/50 pb-3">
                        <h2 className="text-[14px] font-heading font-semibold text-foreground flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            Recent Activity
                        </h2>
                        <span className="text-[11px] text-muted-foreground font-medium">Real Event Trail</span>
                    </div>

                    {isActivityPending ? (
                        <div className="py-8 text-center text-[12.5px] text-muted-foreground">Loading activity…</div>
                    ) : isActivityError ? (
                        <div className="py-8 text-center space-y-2" role="alert">
                            <p className="text-[12.5px] font-medium text-foreground">Activity couldn&apos;t be loaded.</p>
                            <p className="text-[11px] text-muted-foreground">
                                Your DMs and comments are unaffected — this list just failed to load.
                            </p>
                            <button
                                onClick={() => void refetchActivity()}
                                className="mt-1 inline-flex h-8 items-center rounded-lg border border-border px-3 text-[12px] font-semibold hover:bg-muted transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            >
                                Try again
                            </button>
                        </div>
                    ) : (activities?.length ?? 0) > 0 ? (
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                            {activities?.map((act, idx) => (
                                <motion.div
                                    key={act.id}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.24), ease: [0.22, 1, 0.36, 1] }}
                                    className="p-2.5 rounded-lg border border-border/60 bg-muted/20 text-[12px] space-y-1"
                                    data-testid="activity-item"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-foreground truncate">{act.automationName}</span>
                                        <span className={cn(
                                            "px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider shrink-0",
                                            act.status === "sent" ? "bg-secondary/15 text-secondary" :
                                            act.status === "scheduled" ? "bg-primary/15 text-primary" :
                                            act.status === "held" ? "bg-amber-500/15 text-amber-600" :
                                            act.status === "waiting_response" ? "bg-amber-500/15 text-amber-600" :
                                            act.status === "failed" ? "bg-destructive/15 text-destructive" :
                                            "bg-muted text-muted-foreground"
                                        )}>
                                            {act.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                        <span className="capitalize">{act.type.replace(/_/g, " ")}</span>
                                        <span>{formatRelativeTime(act.timestamp)}</span>
                                    </div>
                                    {act.errorMessage && (
                                        <p className="text-[10.5px] text-destructive truncate">{act.errorMessage}</p>
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center space-y-2">
                            <p className="text-[12.5px] font-medium text-foreground">No recent events</p>
                            <p className="text-[11px] text-muted-foreground">
                                Triggered DMs, comments, and scheduled follow-ups will be listed here in real time.
                            </p>
                        </div>
                    )}

                    <div className="pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                        Private message contents are sanitized to protect privacy.
                    </div>
                </div>
            )}

            {/* Script Writer promo */}
            <Link href="/script-writer" className="block group focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-xl">
                <div className="relative overflow-hidden bg-card border border-primary/25 rounded-xl p-5">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <span className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                                <PencilLine className="w-5 h-5 text-muted-foreground" />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-[14px] font-heading font-semibold text-foreground">Script Writer</h2>
                                <p className="text-[13px] text-muted-foreground mt-0.5">
                                    Generate a hook-first Reel script tuned for Instagram - then turn its CTA keyword into an automation.
                                </p>
                            </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                    </div>
                </div>
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">

                {/* Getting started */}
                <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
                    <h2 className="text-[14px] font-heading font-semibold text-foreground">Getting started</h2>
                    <p className="text-[13px] text-muted-foreground mt-0.5 mb-4">
                        {checklistLoading
                            ? "Loading your setup…"
                            : allDone
                              ? "Everything is configured - your automations are live."
                              : "Four steps between you and a working automation."}
                    </p>
                    <div className="space-y-1.5">
                        {checklistLoading ? (
                            [1, 2, 3, 4].map((i) => (
                                <div key={i} className="h-10 rounded-lg bg-muted/40 animate-pulse" aria-label="Loading" />
                            ))
                        ) : checklist.map((item) => (
                            <Link key={item.label} href={item.href} className="block group focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-lg">
                                <div className={cn(
                                    "flex items-center justify-between h-10 px-3 rounded-lg border transition-colors",
                                    item.done
                                        ? "border-transparent bg-muted/40"
                                        : "border-border hover:border-foreground/25"
                                )}>
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        {item.done
                                            ? <CheckCircle className="w-4 h-4 text-secondary shrink-0" />
                                            : <Circle className="w-4 h-4 text-muted-foreground/40 shrink-0" />}
                                        <span className={cn(
                                            "text-[13px] truncate",
                                            item.done ? "text-muted-foreground line-through" : "text-foreground font-medium"
                                        )}>
                                            {item.label}
                                        </span>
                                    </div>
                                    {!item.done && (
                                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* System status + plan (right column) */}
                <div className="lg:col-span-2 flex flex-col gap-3">
                <div className="bg-card border border-border rounded-xl p-5">
                    <h2 className="text-[14px] font-heading font-semibold text-foreground mb-4">System</h2>
                    <div className="space-y-1.5">
                        {[
                            { label: "Meta app", ok: !!setup?.configured, detail: setup?.configured ? "Configured" : "Pending" },
                            { label: "Instagram", ok: !!connectedAccount, detail: connectedAccount ? `@${connectedAccount.username}` : "Not connected" },
                            { label: "Engine", ok: activeCount > 0, detail: activeCount > 0 ? `${activeCount} live` : "Idle" },
                        ].map((row) => (
                            <div key={row.label} className="flex items-center justify-between h-10 px-3 rounded-lg bg-muted/40">
                                <div className="flex items-center gap-2.5">
                                    <span className={cn("w-1.5 h-1.5 rounded-full", systemLoading ? "bg-muted-foreground/30" : row.ok ? "bg-secondary" : "bg-muted-foreground/40")} />
                                    <span className="text-[13px] font-medium text-foreground">{row.label}</span>
                                </div>
                                {systemLoading ? (
                                    <div className="h-4 w-20 rounded bg-muted animate-pulse" aria-label="Loading" />
                                ) : (
                                    <span className="text-[12px] text-muted-foreground truncate max-w-[120px]">{row.detail}</span>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Setup Wizard entry (owner directive,
                        2026-11-10): the wizard edits the PLATFORM's
                        Meta config — admins only. Customers never
                        see this button (and /setup 404s for them). */}
                    {isAdmin && !setupLoading && !setup?.configured && (
                        <Link
                            href="/setup"
                            className="mt-4 flex items-center justify-center gap-1.5 h-9 w-full rounded-lg bg-foreground text-background text-[13px] font-semibold hover:opacity-90 transition-opacity"
                        >
                            <Wrench className="w-3.5 h-3.5" />
                            Open Setup Wizard
                        </Link>
                    )}
                </div>

                {/* Plan — ALWAYS rendered (2026-11-09): loading,
                    error and Free included, from the same
                    billing-status resolution as /billing. */}
                <div className="bg-card border border-border rounded-xl p-5" data-testid="dashboard-plan-card">
                    <h2 className="text-[14px] font-heading font-semibold text-foreground mb-1">Plan</h2>
                    {billingPending ? (
                        <div className="h-6 w-28 rounded bg-muted animate-pulse mt-2" aria-label="Loading plan" />
                    ) : billingError || !billingStatus ? (
                        <>
                            <p className="text-[13px] text-muted-foreground mt-1">
                                Your plan could not be loaded here.
                            </p>
                            <Link href="/billing" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-foreground underline underline-offset-4">
                                Open Billing <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </>
                    ) : (
                        <>
                            <p className="text-xl font-heading font-semibold tracking-tight text-foreground mt-1">
                                {billingStatus.entitlement.planName}
                            </p>
                            <p className="text-[12.5px] text-muted-foreground mt-0.5">
                                {/* Persona-QA fix 7a (2026-11-09): the
                                    card named the state but never the
                                    DATE — a paying customer could not
                                    see when the period ends, a trial
                                    user when the trial ends, or a
                                    lapsed customer when it ended. All
                                    three dates ride the billing-status
                                    payload the card already fetches. */}
                                {billingStatus.subscription?.periodLapsed
                                    ? `Subscription ended on ${formatPlanDate(billingStatus.subscription?.currentPeriodEnd ?? null)} — this workspace is on Free limits.`
                                    : billingStatus.trial.active
                                      ? `Free trial — ${billingStatus.trial.daysRemaining} day(s) left, ends ${formatPlanDate(billingStatus.trial.endsAt)}.` 
                                      : billingStatus.subscription?.status === "active"
                                        ? `Active subscription. Current period ends ${formatPlanDate(billingStatus.subscription?.currentPeriodEnd ?? null)}.`
                                        : "Free plan limits apply to this workspace."}
                            </p>
                            {/* DMs used this month (Settings "Your plan"
                                section, owner 2026-12-02): same
                                billing-status usage block, no new
                                fetch. The 1,000 cap is DMs/month. */}
                            {billingStatus.usage && (
                                <p className="text-[12.5px] text-muted-foreground mt-1">
                                    {billingStatus.entitlement.limits?.dmsPerMonth == null
                                        ? `${billingStatus.usage.dmsSentThisMonth} DMs sent this month · Unlimited`
                                        : `${billingStatus.usage.dmsSentThisMonth} / ${billingStatus.entitlement.limits.dmsPerMonth} DMs used this month`}
                                </p>
                            )}
                            <Link href="/billing" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-foreground underline underline-offset-4">
                                Manage billing <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </>
                    )}
                </div>
                </div>
            </div>
        </div>
    );
}
