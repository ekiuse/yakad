import {
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
} from "react";
import { cva } from "class-variance-authority";
import styles from "./Badge.module.css";

const badgeVariants = cva(styles.badge, {
    variants: {
        variant: {
            small: styles.small,
            large: null,
        },
        tone: {
            error: null,
            primary: styles.primary,
            secondary: styles.secondary,
            tertiary: styles.tertiary,
        },
        overlap: {
            true: null,
            false: styles.noOverlap,
        },
    },
    defaultVariants: {
        variant: "large",
        tone: "error",
        overlap: true,
    },
});

export type BadgeVariant = "small" | "large";
export type BadgeTone = "error" | "primary" | "secondary" | "tertiary";

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
    children?: ReactNode;
    value?: number | string;
    max?: number;
    variant?: BadgeVariant;
    tone?: BadgeTone;
    dot?: boolean;
    invisible?: boolean;
    showZero?: boolean;
    overlap?: boolean;
    label?: string;
}

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
    function Badge(
        {
            children,
            value,
            max = 99,
            variant = "large",
            tone = "error",
            dot = false,
            invisible = false,
            showZero = false,
            overlap = true,
            label,
            className,
            "aria-label": ariaLabel,
            ...props
        },
        ref,
    ) {
        // Numeric strings count as numbers, so the cap (and zero/negative
        // handling) applies to "150" exactly as it does to 150.
        const numericValue =
            typeof value === "number" && Number.isFinite(value)
                ? value
                : typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))
                  ? Number(value)
                  : undefined;
        const hasValue =
            value !== undefined &&
            value !== null &&
            !(typeof value === "string" && value.trim() === "") &&
            !(typeof value === "number" && !Number.isFinite(value));
        // Negative counts are meaningless: clamp to zero, which then follows
        // the usual zero rule (hidden unless showZero).
        const clampedValue =
            numericValue === undefined ? undefined : Math.max(0, numericValue);
        const isZero = clampedValue === 0;
        const hidden = invisible || (!dot && !hasValue) || (hasValue && isZero && !showZero);
        const safeMax = Number.isFinite(max) ? Math.max(0, max) : 99;
        const displayValue =
            clampedValue === undefined
                ? value
                : clampedValue > safeMax
                  ? `${safeMax}+`
                  : clampedValue;
        // An explicit empty label marks the badge decorative.
        const accessibleLabel =
            label ??
            ariaLabel ??
            (dot
                ? "Notification"
                : hasValue
                  ? `${clampedValue ?? value} notifications`
                  : undefined);
        const shouldOverlap = overlap && Boolean(children);
        // Small badges are dots visually: they never render the value as
        // (invisible but screen-reader-visible) text.
        const isDotLike = dot || variant === "small";

        return (
            <span
                {...props}
                ref={ref}
                className={[styles.root, className].filter(Boolean).join(" ")}
                data-slot="badge-root"
            >
                {children}
                {!hidden ? (
                    <>
                        {/* Visual only: aria-label on a generic span is ignored
                            by assistive tech and the raw value would duplicate
                            the accessible text below. */}
                        <span
                            className={badgeVariants({
                                variant: dot ? "small" : variant,
                                tone,
                                overlap: shouldOverlap,
                            })}
                            aria-hidden="true"
                            data-slot="badge"
                        >
                            {isDotLike ? null : displayValue}
                        </span>
                        {accessibleLabel ? (
                            <span className={styles.visuallyHidden}>{accessibleLabel}</span>
                        ) : null}
                    </>
                ) : null}
            </span>
        );
    },
);

Badge.displayName = "Badge";
export { Badge };
