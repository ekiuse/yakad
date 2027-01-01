import { forwardRef, type HTMLAttributes } from "react";
import { cva } from "class-variance-authority";
import type { ControlSize } from "../variants/scale";
import styles from "./LoadingIndicator.module.css";

const loadingIndicatorVariants = cva(styles.root, {
    variants: {
        size: {
            extraSmall: styles.extraSmall,
            small: styles.small,
            medium: styles.medium,
            large: styles.large,
            extraLarge: styles.extraLarge,
        },
        variant: {
            contained: styles.contained,
            uncontained: null,
        },
    },
    defaultVariants: {
        size: "medium",
        variant: "uncontained",
    },
});

export interface LoadingIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
    label?: string;
    size?: ControlSize;
    /** Contained draws the morphing shape inside a primary-container track. */
    variant?: "contained" | "uncontained";
}

const LoadingIndicator = forwardRef<HTMLSpanElement, LoadingIndicatorProps>(
    function LoadingIndicator(
        {
            label = "Loading",
            size = "medium",
            variant = "uncontained",
            className,
            ...props
        },
        ref,
    ) {
        return (
            <span
                {...props}
                ref={ref}
                className={loadingIndicatorVariants({ size, variant, className })}
                role="status"
                aria-label={label}
                data-slot="loading-indicator"
            >
                <span className={styles.shape} aria-hidden="true" />
            </span>
        );
    },
);

LoadingIndicator.displayName = "LoadingIndicator";

export { LoadingIndicator };
