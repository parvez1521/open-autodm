import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusBadgeTone =
    | "primary"
    | "info"
    | "success"
    | "warning"
    | "purple"
    | "neutral";

export const STATUS_TONE_CLASSES: Record<StatusBadgeTone, string> = {
    primary: "bg-status-primary-bg text-status-primary-fg border-status-primary-border",
    info: "bg-status-info-bg text-status-info-fg border-status-info-border",
    success: "bg-status-success-bg text-status-success-fg border-status-success-border",
    warning: "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
    purple: "bg-status-purple-bg text-status-purple-fg border-status-purple-border",
    neutral: "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border",
};

const SIZE_CLASSES = {
    xs: "px-1.5 py-0.5 text-[10px] gap-1",
    sm: "px-2.5 py-1 text-[10px] gap-1.5",
} as const;

const SHAPE_CLASSES = {
    rounded: "rounded-md",
    pill: "rounded-full",
} as const;

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    tone?: StatusBadgeTone;
    size?: keyof typeof SIZE_CLASSES;
    shape?: keyof typeof SHAPE_CLASSES;
}

/**
 * Shared semantic status badge backed by WCAG 2.2 AA (>= 4.5:1) CSS custom
 * property pairs in globals.css. Always renders an explicit 1px border so
 * non-text contrast and Windows High Contrast Mode (forced-colors) preserve
 * chip boundaries when background tints are stripped.
 */
export function StatusBadge({
    tone = "neutral",
    size = "xs",
    shape = "rounded",
    className,
    children,
    ...props
}: StatusBadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center border font-semibold leading-tight shrink-0",
                STATUS_TONE_CLASSES[tone],
                SIZE_CLASSES[size],
                SHAPE_CLASSES[shape],
                className
            )}
            {...props}
        >
            {children}
        </span>
    );
}
