import * as React from "react";
import { cn } from "@/lib/utils";

export interface SwitchProps
    extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
    ({ checked, onCheckedChange, disabled, className, onClick, ...props }, ref) => {
        return (
            <button
                ref={ref}
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={(e) => {
                    onClick?.(e);
                    if (!e.defaultPrevented && !disabled) {
                        onCheckedChange(!checked);
                    }
                }}
                className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
                    checked ? "bg-secondary" : "bg-input",
                    className
                )}
                {...props}
            >
                <span
                    className={cn(
                        "pointer-events-none inline-block h-4 w-4 translate-y-[2px] rounded-full bg-white shadow-sm transition-transform duration-200",
                        checked ? "translate-x-[18px]" : "translate-x-[2px]"
                    )}
                />
            </button>
        );
    }
);

Switch.displayName = "Switch";
