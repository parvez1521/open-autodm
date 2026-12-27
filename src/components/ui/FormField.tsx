"use client";

import * as React from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface FormFieldControlProps {
    id: string;
    "aria-describedby"?: string;
    required?: boolean;
    "aria-required"?: "true";
}

export interface FormFieldProps {
    /** Visible or screen-reader-only label text (required for accessibility). */
    label: Exclude<React.ReactNode, null | undefined | boolean>;
    /** Optional explicit id override; defaults to React useId(). */
    id?: string;
    /** Visually hide the label while keeping it programmatically associated (WCAG H44). */
    srOnlyLabel?: boolean;
    /** Optional helper text linked to the control via aria-describedby (WCAG ARIA1). */
    helperText?: React.ReactNode;
    /** Optional validation/error text linked to the control via aria-describedby (WCAG ARIA1). */
    error?: React.ReactNode;
    /** Marks the control as required (sets required and aria-required="true", WCAG ARIA2). */
    required?: boolean;
    /** Render a visual asterisk (*) next to the label (hidden from assistive tech). */
    showRequiredIndicator?: boolean;
    /** Optional wrapper div className. */
    className?: string;
    /** Optional label className. */
    labelClassName?: string;
    /** Optional helper text className. */
    helperClassName?: string;
    /** Optional error text className. */
    errorClassName?: string;
    /** Either a form control element or a render function receiving bound control props. */
    children:
        | React.ReactElement<Partial<FormFieldControlProps>>
        | ((props: FormFieldControlProps) => React.ReactNode);
}

export function FormField({
    label,
    id: idProp,
    srOnlyLabel = false,
    helperText,
    error,
    required = false,
    showRequiredIndicator = false,
    className,
    labelClassName,
    helperClassName,
    errorClassName,
    children,
}: FormFieldProps) {
    const generatedId = useId();
    const childElement = typeof children === "function" ? null : children;
    const childId =
        childElement && typeof childElement.props.id === "string"
            ? childElement.props.id
            : undefined;

    const controlId = idProp ?? childId ?? generatedId;
    const helperId = helperText ? `${controlId}-helper` : undefined;
    const errorId = error ? `${controlId}-error` : undefined;

    const existingDescribedBy =
        childElement && typeof childElement.props["aria-describedby"] === "string"
            ? childElement.props["aria-describedby"]
            : undefined;

    const describedBy =
        [existingDescribedBy, helperId, errorId].filter(Boolean).join(" ") || undefined;

    const controlProps: FormFieldControlProps = {
        id: controlId,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(required ? { required: true, "aria-required": "true" as const } : {}),
    };

    const renderedControl =
        typeof children === "function"
            ? children(controlProps)
            : React.cloneElement(children, controlProps);

    return (
        <div className={className}>
            <label
                htmlFor={controlId}
                className={
                    srOnlyLabel
                        ? cn("sr-only", labelClassName)
                        : cn("micro-label block mb-1", labelClassName)
                }
            >
                {label}
                {required && showRequiredIndicator && (
                    <span aria-hidden="true"> *</span>
                )}
            </label>
            {renderedControl}
            {helperText && (
                <p
                    id={helperId}
                    className={cn("text-[11px] text-muted-foreground mt-1", helperClassName)}
                >
                    {helperText}
                </p>
            )}
            {error && (
                <p
                    id={errorId}
                    role="alert"
                    className={cn("text-[12px] text-destructive font-medium mt-1", errorClassName)}
                >
                    {error}
                </p>
            )}
        </div>
    );
}
