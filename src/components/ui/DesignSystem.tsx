"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { PRESS_HOVER, PRESS_TAP, SPRING_PRESS } from "@/lib/motion/presets";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[linear-gradient(120deg,#F97316,#EC4899)] text-[#1A1A1A] font-semibold shadow-xs hover:brightness-105",
  secondary:
    "bg-foreground text-background font-semibold hover:opacity-90",
  outline:
    "border border-border bg-card text-foreground font-medium hover:bg-muted/70 hover:border-foreground/20",
  ghost:
    "text-muted-foreground font-medium hover:bg-muted hover:text-foreground",
  danger:
    "bg-destructive/12 text-destructive border border-destructive/25 font-medium hover:bg-destructive/20",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-9 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-xl gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  disabled,
  type = "button",
  onClick,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const reduced = useReducedMotion();
  const classes = cn(
    "inline-flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className
  );
  if (reduced || disabled) {
    return (
      <button type={type} disabled={disabled} onClick={onClick} className={classes} {...rest}>
        {children}
      </button>
    );
  }
  return (
    <motion.button
      type={type}
      onClick={onClick}
      whileHover={PRESS_HOVER}
      whileTap={PRESS_TAP}
      transition={SPRING_PRESS}
      className={classes}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  brand: "bg-primary/12 text-primary border-primary/25",
  success: "bg-secondary/12 text-secondary border-secondary/25",
  warning: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
  danger: "bg-destructive/12 text-destructive border-destructive/25",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight",
        BADGE_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "surface-elevated rounded-xl p-5 transition-colors",
        className
      )}
    >
      {children}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  badge,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface-elevated rounded-xl p-5 flex flex-col justify-between gap-3",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </span>
        {icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            {icon}
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl font-heading font-bold tracking-tight tabular-nums text-foreground">
          {value}
        </div>
        {badge}
      </div>
      {hint && <p className="text-xs text-muted-foreground leading-relaxed">{hint}</p>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-border/70",
        className
      )}
    >
      <div className="space-y-1">
        {eyebrow && <p className="micro-label">{eyebrow}</p>}
        <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-foreground">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface-elevated rounded-xl px-6 py-12 text-center flex flex-col items-center justify-center gap-3",
        className
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/60 text-muted-foreground">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-heading font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("surface-elevated rounded-xl p-5 space-y-3 animate-pulse", className)}>
      <div className="h-3 w-24 rounded bg-muted" />
      <div className="h-7 w-20 rounded bg-muted" />
      <div className="h-3 w-40 rounded bg-muted/70" />
    </div>
  );
}
