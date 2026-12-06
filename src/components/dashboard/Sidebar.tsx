"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    House,
    Robot,
    ChartBar,
    Gear,
    Wrench,
    PencilLine,
    FilmSlate,
    UploadSimple,
    TrendUp,
    Waveform,
    Receipt,
    Users,
    CaretLeft,
    CaretRight,
    X,
} from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion/presets";
import { useEffect, useState } from "react";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { AccountSwitcher } from "@/components/dashboard/AccountSwitcher";
import { SessionFooter } from "@/components/dashboard/SessionFooter";
import { WorkspaceSwitcher } from "@/components/workspace/WorkspaceSwitcher";
import { useUiStore } from "@/lib/store";

const NAV = {
    Workspace: [
        { name: "Dashboard", href: "/dashboard", icon: House, external: false },
        { name: "Automations", href: "/automations", icon: Robot, external: false },
        { name: "Analytics", href: "/analytics", icon: ChartBar, external: false },
        { name: "Script Writer", href: "/script-writer", icon: PencilLine, external: false },
        // Text-to-Voice (owner directive, 2026-12-06): the voiceover
        // UI as its own top-level section, like Cross Posting —
        // NOT inside Creator Studio. No admin gate, no Coming Soon
        // (unlike Cross Posting above); the /text-to-voice route
        // renders the same voiceover tool for any signed-in user.
        { name: "Text-to-Voice", href: "/text-to-voice", icon: Waveform, external: false },
        // Publish (cross-posting P0 2026-11-30): top-level section next
        // to Automations — NOT inside Creator Studio, which
        // is a script/image toolkit. Facebook video publishing first.
        { name: "Cross Posting", href: "/publish", icon: UploadSimple, external: false },
        // Affiliates (2026-12-03): any signed-in user can join the
        // programme — NO admin gate (unlike Cross Posting above).
        { name: "Affiliates", href: "/affiliates/dashboard", icon: TrendUp, external: false },
        // Creator Studio (Programme S1): in-app section under /studio.
        { name: "Creator Studio", href: "/studio", icon: FilmSlate, external: false },
    ],
    System: [
        { name: "Setup Wizard", href: "/setup", icon: Wrench, external: false },
        { name: "Settings", href: "/settings", icon: Gear, external: false },
        // Persona-QA fixes 4 + 5 (2026-11-09): the console sidebar
        // had NO Billing entry at all (billing was reachable only
        // via the dashboard plan card or the marketing shell's
        // header — QA read that as "intermittently missing"), and
        // the members UI at /settings/workspace was discoverable
        // only through the workspace switcher's menu. Both are
        // first-class console destinations now.
        { name: "Members", href: "/settings/workspace", icon: Users, external: false },
        { name: "Billing", href: "/billing", icon: Receipt, external: false },
    ],
};

/**
 * Shared nav groups, used by both the desktop sidebar and the mobile
 * drawer. The active item is marked by the logo-gradient fill
 * (orange #F97316 → pink #EC4899, theme rework 2026-12-01) with
 * obsidian text and icon — the old flat-lavender pill washed out
 * on the dark ground, and a cream icon on it was near-invisible.
 * Inactive items read in warm cream at 75% so they stay clearly
 * legible next to the active pill.
 *
 * Setup Wizard (owner directive, 2026-11-10): the item renders ONLY
 * when `isAdmin` — a server-computed boolean from the (main) layout
 * (the ADMIN_EMAILS gate, same as /admin). It defaults to false, so
 * any render path that does not prove adminship hides the item; the
 * /setup route additionally 404s non-admins server-side.
 *
 * Cross Posting (owner directive, 2026-12-02): the item renders
 * greyed out + non-clickable with a "Coming Soon" badge unless
 * `isCrossPostOwner` — a server-computed boolean from the (main)
 * layout (the owner check in src/lib/owner.ts). It defaults to
 * false, so any render path that does not prove ownership gates the
 * item; the /publish route enforces the same gate itself, so the
 * entry cannot be reached by direct URL either. The owner sees the
 * item exactly as before.
 */
function NavGroups({
    collapsed,
    onNavigate,
    isAdmin = false,
    isCrossPostOwner = false,
}: {
    collapsed: boolean;
    onNavigate?: () => void;
    isAdmin?: boolean;
    isCrossPostOwner?: boolean;
}) {
    const pathname = usePathname();
    const reduced = useReducedMotion();
    const visibleNav = Object.entries(NAV).map(
        ([group, items]) =>
            [
                group,
                isAdmin ? items : items.filter((item) => item.href !== "/setup"),
            ] as const,
    );

    return (
        <>
            {visibleNav.map(([group, items]) => (
                <div key={group} className="mb-5">
                    {!collapsed && (
                        <div className="micro-label px-4 mb-1.5">{group}</div>
                    )}
                    <nav className="px-2 space-y-px">
                        {items.map((item) => {
                            // /settings/workspace belongs to the
                            // Members item (persona-QA fix 4): without
                            // the exception, the Settings prefix match
                            // would light both items on that page.
                            const isActive =
                                !item.external &&
                                pathname.startsWith(item.href) &&
                                !(item.href === "/settings" && pathname.startsWith("/settings/workspace"));
                            // Cross Posting admin-only gate (owner
                            // directive, 2026-12-02): non-owners get
                            // a greyed-out, non-clickable row with a
                            // "Coming Soon" badge — a <span>, never a
                            // <Link>, so there is nothing to click.
                            // The owner renders the normal link below.
                            if (item.href === "/publish" && !isCrossPostOwner) {
                                return (
                                    <span
                                        key={item.name}
                                        aria-disabled="true"
                                        title={collapsed ? "Cross Posting — Coming Soon" : undefined}
                                        className={cn(
                                            "group relative flex items-center h-8 rounded-md text-[13px] text-muted-foreground/50 cursor-not-allowed",
                                            collapsed ? "justify-center" : "px-2.5 gap-2.5"
                                        )}
                                    >
                                        <item.icon className="w-4 h-4 shrink-0" />
                                        {!collapsed && (
                                            <>
                                                <span className="truncate">{item.name}</span>
                                                <span className="ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold bg-amber-500/15 text-amber-600 shrink-0">
                                                    Coming Soon
                                                </span>
                                            </>
                                        )}
                                    </span>
                                );
                            }
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    target={item.external ? "_blank" : undefined}
                                    rel={item.external ? "noopener noreferrer" : undefined}
                                    title={collapsed ? item.name : undefined}
                                    onClick={onNavigate}
                                    className={cn(
                                        "group relative flex items-center h-8 rounded-md text-[13px] transition-colors",
                                        collapsed ? "justify-center" : "px-2.5 gap-2.5",
                                        isActive
                                            ? "bg-[linear-gradient(120deg,#F97316,#EC4899)] text-obsidian font-semibold"
                                            : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
                                    )}
                                >
                                    {isActive && (
                                        reduced ? (
                                            <span
                                                className="absolute inset-0 rounded-md bg-[linear-gradient(120deg,#F97316,#EC4899)]"
                                                aria-hidden
                                            />
                                        ) : (
                                            <motion.span
                                                layoutId="sidebar-active-pill"
                                                transition={SPRING_SNAPPY}
                                                className="absolute inset-0 rounded-md bg-[linear-gradient(120deg,#F97316,#EC4899)]"
                                                aria-hidden
                                            />
                                        )
                                    )}
                                    <item.icon className={cn("relative z-10 w-4 h-4 shrink-0", isActive ? "text-obsidian" : "")} />
                                    {!collapsed && <span className="relative z-10 truncate">{item.name}</span>}
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            ))}
        </>
    );
}

export function Sidebar({ workspaceRuntimeEnabled = false, userEmail = null, isAdmin = false, isCrossPostOwner = false }: { workspaceRuntimeEnabled?: boolean; userEmail?: string | null; isAdmin?: boolean; isCrossPostOwner?: boolean } = {}) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <motion.aside
            initial={false}
            animate={{ width: isCollapsed ? 64 : 232 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="flex-shrink-0 h-screen sticky top-0 left-0 hidden lg:flex flex-col bg-background border-r border-border overflow-visible z-50"
        >
            {/* Collapse toggle */}
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="absolute -right-2.5 top-7 w-5 h-5 bg-card border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-50"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                {isCollapsed ? <CaretRight className="w-3 h-3" /> : <CaretLeft className="w-3 h-3" />}
            </button>

            {/* Brand */}
            <div className={cn(
                "h-14 flex items-center border-b border-border transition-all",
                isCollapsed ? "justify-center px-0" : "gap-2.5 px-4"
            )}>
                <LogoMark className="w-6 h-6 shrink-0" />
                <AnimatePresence mode="popLayout">
                    {!isCollapsed && (
                        <motion.span
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -6 }}
                            className="truncate"
                        >
                            <LogoWordmark className="text-[13px]" />
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>

            {/* Nav */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none py-4">
                <NavGroups collapsed={isCollapsed} isAdmin={isAdmin} isCrossPostOwner={isCrossPostOwner} />
            </div>

            {/* Workspace switcher — Programme 18 Phase G, flag-gated:
                rendered ONLY when the server passed workspaceRuntimeEnabled;
                flag OFF ⇒ this block contributes nothing. */}
            {workspaceRuntimeEnabled && (
                <div className={cn("border-t border-border p-2.5", isCollapsed && "px-2")}>
                    <WorkspaceSwitcher isCollapsed={isCollapsed} />
                </div>
            )}

            {/* Account switcher + session (email, support/legal, sign out) */}
            <div className={cn("border-t border-border p-2.5", isCollapsed && "px-2")}>
                <AccountSwitcher isCollapsed={isCollapsed} userEmail={userEmail} />
                <SessionFooter email={userEmail} collapsed={isCollapsed} />
            </div>
        </motion.aside>
    );
}

/**
 * Mobile navigation drawer (< lg). Opened by the Topbar hamburger via
 * useUiStore; closes on backdrop tap, the X button, Escape, or navigation.
 */
export function MobileSidebar({ workspaceRuntimeEnabled = false, userEmail = null, isAdmin = false, isCrossPostOwner = false }: { workspaceRuntimeEnabled?: boolean; userEmail?: string | null; isAdmin?: boolean; isCrossPostOwner?: boolean } = {}) {
    const isOpen = useUiStore((s) => s.mobileSidebarOpen);
    const close = useUiStore((s) => s.closeMobileSidebar);
    const pathname = usePathname();

    // Any route change closes the drawer
    useEffect(() => {
        close();
    }, [pathname, close]);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent): void => {
            if (e.key === "Escape") close();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isOpen, close]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="lg:hidden fixed inset-0 z-50">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={close}
                        className="absolute inset-0 bg-black/45"
                    />

                    {/* Panel */}
                    <motion.aside
                        initial={{ x: -280 }}
                        animate={{ x: 0 }}
                        exit={{ x: -280 }}
                        transition={{ duration: 0.22, ease: "easeInOut" }}
                        className="absolute inset-y-0 left-0 w-[260px] flex flex-col bg-background border-r border-border shadow-2xl"
                    >
                        {/* Brand */}
                        <div className="h-14 flex items-center justify-between border-b border-border pl-4 pr-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <LogoMark className="w-6 h-6 shrink-0" />
                                <LogoWordmark className="text-[13px]" />
                            </div>
                            <button
                                onClick={close}
                                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                aria-label="Close menu"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Nav */}
                        <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none py-4">
                            <NavGroups collapsed={false} onNavigate={close} isAdmin={isAdmin} isCrossPostOwner={isCrossPostOwner} />
                        </div>

                        {/* Workspace switcher — flag-gated, as desktop. */}
                        {workspaceRuntimeEnabled && (
                            <div className="border-t border-border p-2.5">
                                <WorkspaceSwitcher isCollapsed={false} />
                            </div>
                        )}

                        {/* Account switcher + session (email, support/legal, sign out) */}
                        <div className="border-t border-border p-2.5">
                            <AccountSwitcher isCollapsed={false} userEmail={userEmail} />
                            <SessionFooter email={userEmail} onNavigate={close} />
                        </div>
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}
