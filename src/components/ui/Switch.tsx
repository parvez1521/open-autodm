"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type SwitchLabelProps =
    | {
          /** Accessible name mapped to aria-label (WCAG ARIA14). */
          label: string;
          labelledBy?: never;
      }
    | {
          /** ID of the visible label element mapped to aria-labelledby (WCAG ARIA16). */
          labelledBy: string;
          label?: never;
      };

export type SwitchProps = Omit<
    React.ComponentPropsWithRef<"button">,
    "role" | "aria-checked" | "aria-label" | "aria-labelledby" | "onChange" | "children"
> &
    SwitchLabelProps & {
        /** Current checked state of the switch. */
        checked: boolean;
        /** Callback invoked with the next checked state when toggled. */
        onCheckedChange: (checked: boolean) => void;
        /** Optional className override for the switch thumb. */
        thumbClassName?: string;
    };

export function Switch({
    checked,
    onCheckedChange,
    label,
    labelledBy,
    disabled,
    className,
    thumbClassName,
    onClick,
    type = "button",
    ...props
}: SwitchProps) {
    return (
        <button
            type={type}
            role="switch"
            aria-checked={checked}
            aria-label={label}
            aria-labelledby={labelledBy}
            disabled={disabled}
            onClick={(e) => {
                onClick?.(e);
                if (!e.defaultPrevented && !disabled) {
                    onCheckedChange(!checked);
                }
            }}
            className={cn(
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-40 disabled:cursor-not-allowed",
                checked ? "bg-secondary" : "bg-muted-foreground/25",
                className
            )}
            {...props}
        >
            <span
                aria-hidden="true"
                className={cn(
                    "pointer-events-none inline-block h-4 w-4 translate-y-[2px] rounded-full bg-white shadow-sm transition-transform duration-200",
                    checked ? "translate-x-[18px]" : "translate-x-[2px]",
                    thumbClassName
                )}
            />
        </button>
    );
}
