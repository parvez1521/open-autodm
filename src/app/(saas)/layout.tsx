import Link from "next/link";
import { SaasNavAccount } from "@/components/saas/SaasNavAccount";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PageTransition, ScrollProgress } from "@/components/motion/primitives";

/**
 * SaaS shell for the public pages (pricing / onboarding /
 * get-started) served on opendm.in. This route group began as the
 * Phase 13 productization prototype; since the 2026-11-08 domain
 * move it IS the live product surface, so the old prototype banner
 * badge was removed (2026-11-09 cleanup). The capabilities behind
 * it stay flag-gated exactly as before.
 *
 * Billing is NOT a public page: /billing is a signed-in, workspace-
 * bound console destination, so it moved to the (main) shell on
 * 2026-11-22 (audit fix) — the app sidebar + middleware protection
 * instead of this marketing header. The URL is unchanged, so the
 * header's Billing link below still resolves; it now lands in the
 * console shell.
 *
 * QA fix (2026-11-08): the last nav slot is session-aware
 * (SaasNavAccount) — signed-out visitors see the exact "Get started"
 * link this header always rendered; a signed-in user sees their
 * email and an "Open app" entry instead.
 */
export default function SaasPrototypeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScrollProgress />
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <LogoMark className="h-8 w-8" />
            <LogoWordmark className="text-[15px]" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3 text-sm text-muted-foreground">
            <Link href="/auto-dm" className="hidden sm:inline-flex h-9 items-center rounded-lg px-3 hover:text-foreground hover:bg-muted/50 transition-colors">Auto DM</Link>
            <Link href="/pricing" className="inline-flex h-9 items-center rounded-lg px-3 hover:text-foreground hover:bg-muted/50 transition-colors">Pricing</Link>
            <Link href="/login" className="hidden sm:inline-flex h-9 items-center rounded-lg px-3 text-foreground font-medium hover:bg-muted/60 transition-colors">Sign in</Link>
            <ThemeToggle />
            <SaasNavAccount />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  );
}
