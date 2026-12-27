import * as React from "react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ className, ...props }, ref) => {
        return (
            <select
                ref={ref}
                className={cn(
                    "w-full h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                    className
                )}
                {...props}
            />
        );
    }
);

Select.displayName = "Select";
