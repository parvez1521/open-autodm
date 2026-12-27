"use client";

import * as React from "react";

export interface IconButtonProps
    extends Omit<React.ComponentPropsWithRef<"button">, "aria-label" | "children"> {
    /** Required accessible name mapped to aria-label (WCAG ARIA14). */
    label: string;
    /** Mirror `label` to `title` for pointer tooltips when `title` is not explicitly set. Defaults to true. */
    showTooltip?: boolean;
    /** Decorative icon child(ren); element children automatically receive aria-hidden="true". */
    children: React.ReactNode;
}

export function IconButton({
    label,
    showTooltip = true,
    type = "button",
    title,
    children,
    ...props
}: IconButtonProps) {
    const decoratedChildren = React.Children.map(children, (child) => {
        if (React.isValidElement<Record<string, unknown>>(child)) {
            return React.cloneElement(child, { "aria-hidden": true });
        }
        return child;
    });

    return (
        <button
            type={type}
            aria-label={label}
            title={title ?? (showTooltip ? label : undefined)}
            {...props}
        >
            {decoratedChildren}
        </button>
    );
}
