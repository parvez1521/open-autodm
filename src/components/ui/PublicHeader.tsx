"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { List, X } from "@/components/phosphor";
import { LogoMark, LogoWordmark } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { EASE_OUT, PRESS_HOVER, PRESS_TAP, SPRING_PRESS } from "@/lib/motion/presets";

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduced = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
        <a href="/" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap" aria-label="open-autoDM home">
          <LogoMark className="h-8 w-8 shrink-0" />
          <LogoWordmark className="text-[15px] whitespace-nowrap" />
        </a>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={
                link.active
                  ? "inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-foreground bg-muted/60"
                  : "inline-flex h-9 items-center rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/40"
              }
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href="/login"
            className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
          >
            Sign in
          </a>
          <ThemeToggle />
          <motion.a
            href="/get-started"
            whileHover={reduced ? undefined : PRESS_HOVER}
            whileTap={reduced ? undefined : PRESS_TAP}
            transition={SPRING_PRESS}
            className="hidden sm:inline-flex h-9 shrink-0 whitespace-nowrap items-center rounded-lg bg-foreground px-3.5 sm:px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Get started
          </motion.a>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <List className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, height: 0 }}
            animate={reduced ? undefined : { opacity: 1, height: "auto" }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden border-t border-border bg-background lg:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
            >
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={
                    link.active
                      ? "rounded-lg bg-muted px-3 py-2.5 text-sm font-medium text-foreground"
                      : "rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  }
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-2 flex items-center gap-2 border-t border-border pt-3 sm:hidden">
                <a
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-border bg-card text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Sign in
                </a>
                <a
                  href="/get-started"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-foreground text-sm font-semibold text-background"
                >
                  Get started
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
