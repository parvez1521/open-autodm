"use client";

/**
 * PublicHeader — the shared public-site header (owner directive
 * 2026-12-06, light mode toggle).
 *
 * One header for the landing page, the (saas) shell's public pages
 * via their own layout, and the SEO pages that used to inline a
 * copy of this header. The logo,
 * Sign in, Get started and the theme toggle are identical
 * everywhere; only the nav links vary per page (the `links` prop
 * carries them, with `active` marking the current page's entry —
 * rendered in foreground ink, the rest muted).
 *
 * The Get started button keeps the landing's motion press
 * (PRESS_HOVER / PRESS_TAP + SPRING_PRESS); the toggle sits
 * between Sign in and Get started, visible on every viewport
 * (the nav hides below lg, the action group does not).
 *
 * One behaviour change vs the old landing header: the logo is now
 * a link home (the SEO pages already linked it; the landing's
 * logo was a plain div).
 */
import { motion } from "motion/react";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PRESS_HOVER, PRESS_TAP, SPRING_PRESS } from "@/lib/motion/presets";

export interface PublicNavLink {
  label: string;
  href: string;
  /** Current page's entry — foreground ink; the rest are muted. */
  active?: boolean;
}

export function PublicHeader({
  links,
}: {
  links: readonly PublicNavLink[];
}) {
  return (
    <header className="relative z-10 border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
        <a href="/" className="flex items-center gap-3" aria-label="open-autoDM home">
          <LogoMark className="h-8 w-8" />
          <LogoWordmark className="text-[15px]" />
        </a>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={
                link.active
                  ? "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-foreground"
                  : "inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
              }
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
          <ThemeToggle />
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
  );
}
