import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Sidebar, MobileSidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";
import { ScrollMorph } from "@/components/ui/ScrollMorph";
import { PageTransition } from "@/components/motion/primitives";
import { readWorkspaceFlags } from "@/lib/tenancy/workspaceFlags";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { createServerClient } from "@/lib/supabase";
import { isAdminEmail } from "@/lib/admin/panel";
import { canUseCrossPosting } from "@/lib/owner";
import { readVerifiedUserEmail } from "@/lib/verifiedUserEmailHeader";

/**
 * The signed-in console is never indexed (SEO pass, 2026-11-10):
 * robots.ts disallows these routes and this metadata keeps any
 * stray crawl out of the index.
 */
export const metadata: Metadata = {
    robots: { index: false, follow: false },
};

/**
 * The signed-in user's identity, read server-side for the shell's
 * account area (functional audit fix, 2026-11-08): getUser()
 * verifies the session with the Auth server — never a local token
 * decode. Any failure renders the shell without an identity
 * rather than failing the layout.
 *
 * Slow-load fix (2026-11-23): the middleware already verified this
 * request's session and stamped the email onto the request headers
 * (display-only — see src/lib/verifiedUserEmailHeader.ts), so read
 * that first. Only when the header is absent (middleware bypassed)
 * fall back to a fresh getUser() round-trip.
 *
 * The header carries the email only — no user id — so the header
 * path returns id: null and callers that need the id (the owner
 * check) must tolerate that: isOwnerFree falls back to the email
 * (OWNER_EMAIL env + the hardcoded owner email) when the id is
 * absent, and the getUser() fallback supplies the full identity.
 */
async function readVerifiedUser(): Promise<{ id: string | null; email: string | null } | null> {
    try {
        const headerStore = await headers();
        const fromHeader = readVerifiedUserEmail(headerStore);
        if (fromHeader) return { id: null, email: fromHeader };
    } catch {
        // Fall through to the getUser() fallback below.
    }
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore);
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return null;
        return { id: user.id, email: user.email ?? null };
    } catch {
        return null;
    }
}

export default async function MainLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // Programme 18 / Phase G: the workspace flag is read server-side and
    // passed down as a prop. Flag OFF (default) ⇒ the provider is inert
    // and the sidebar renders exactly as before (no switcher, no nav
    // changes, no layout shift).
    const workspaceRuntimeEnabled = readWorkspaceFlags(process.env).workspaceRuntimeEnabled;
    const verifiedUser = await readVerifiedUser();
    const userEmail = verifiedUser?.email ?? null;
    // Setup Wizard visibility (owner directive, 2026-11-10): the
    // wizard administers the PLATFORM's Meta config, so its nav
    // item renders only for admins — the same ADMIN_EMAILS gate
    // as /admin, computed here server-side and passed down as a
    // bare boolean (the allowlist itself never reaches the
    // browser). The /setup route enforces the same gate itself.
    const isAdmin = isAdminEmail(userEmail, process.env);
    // Cross Posting admin-only gate (owner directive, 2026-12-02):
    // the nav entry is greyed out + non-clickable with a
    // "Coming Soon" badge for everyone except the owner, and the
    // /publish route enforces the same gate itself. The owner
    // keeps full access (testing + review submissions). Computed
    // here server-side from the verified session and passed down
    // as a bare boolean — the owner identity never reaches the
    // browser.
    const isCrossPostOwner = canUseCrossPosting(
        verifiedUser ? { id: verifiedUser.id ?? '', email: verifiedUser.email ?? undefined } : null,
    );
    return (
        <WorkspaceProvider workspaceRuntimeEnabled={workspaceRuntimeEnabled}>
        <div className="h-screen bg-background text-foreground flex overflow-hidden">

            {/* Desktop Sidebar (Collapsible) */}
            <Sidebar workspaceRuntimeEnabled={workspaceRuntimeEnabled} userEmail={userEmail} isAdmin={isAdmin} isCrossPostOwner={isCrossPostOwner} />

            {/* Mobile drawer (opened by the Topbar hamburger) */}
            <MobileSidebar workspaceRuntimeEnabled={workspaceRuntimeEnabled} userEmail={userEmail} isAdmin={isAdmin} isCrossPostOwner={isCrossPostOwner} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden relative z-10">
                <Topbar />

                <ScrollMorph />
                <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 scroll-smooth">
                    <PageTransition>{children}</PageTransition>
                </main>
            </div>
        </div>
        </WorkspaceProvider>
    );
}
