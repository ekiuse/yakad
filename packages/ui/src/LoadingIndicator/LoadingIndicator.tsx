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
    /**
     * Contained draws the morphing shape inside a primary-container
     * container; uncontained draws it on its own. Either way the active
     * shape is 38px inside a 48px container at the default size.
     */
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
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                data-indeterminate="true"
                data-slot="loading-indicator"
            >
                {/* The morph sequence (soft burst, cookie 9, pentagon, pill,
                    sunny, cookie 4, oval) lives in the stylesheet as
                    interpolable `d: path(...)` keyframes; this soft-burst
                    path is the static frame for reduced motion and for
                    engines without CSS path interpolation. */}
                <svg className={styles.shape} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <path className={styles.shapePath} d="M50.00 2.00C51.84 2.00 53.94 5.99 55.51 8.12C57.09 10.25 57.67 14.29 59.44 14.76C61.22 15.24 63.74 12.03 66.16 10.98C68.59 9.92 72.41 7.51 74.00 8.43C75.59 9.35 75.41 13.86 75.71 16.49C76.01 19.12 74.50 22.91 75.80 24.20C77.09 25.50 80.88 23.99 83.51 24.29C86.14 24.59 90.65 24.41 91.57 26.00C92.49 27.59 90.08 31.41 89.02 33.84C87.97 36.26 84.76 38.78 85.24 40.56C85.71 42.33 89.75 42.91 91.88 44.49C94.01 46.06 98.00 48.16 98.00 50.00C98.00 51.84 94.01 53.94 91.88 55.51C89.75 57.09 85.71 57.67 85.24 59.44C84.76 61.22 87.97 63.74 89.02 66.16C90.08 68.59 92.49 72.41 91.57 74.00C90.65 75.59 86.14 75.41 83.51 75.71C80.88 76.01 77.09 74.50 75.80 75.80C74.50 77.09 76.01 80.88 75.71 83.51C75.41 86.14 75.59 90.65 74.00 91.57C72.41 92.49 68.59 90.08 66.16 89.02C63.74 87.97 61.22 84.76 59.44 85.24C57.67 85.71 57.09 89.75 55.51 91.88C53.94 94.01 51.84 98.00 50.00 98.00C48.16 98.00 46.06 94.01 44.49 91.88C42.91 89.75 42.33 85.71 40.56 85.24C38.78 84.76 36.26 87.97 33.84 89.02C31.41 90.08 27.59 92.49 26.00 91.57C24.41 90.65 24.59 86.14 24.29 83.51C23.99 80.88 25.50 77.09 24.20 75.80C22.91 74.50 19.12 76.01 16.49 75.71C13.86 75.41 9.35 75.59 8.43 74.00C7.51 72.41 9.92 68.59 10.98 66.16C12.03 63.74 15.24 61.22 14.76 59.44C14.29 57.67 10.25 57.09 8.12 55.51C5.99 53.94 2.00 51.84 2.00 50.00C2.00 48.16 5.99 46.06 8.12 44.49C10.25 42.91 14.29 42.33 14.76 40.56C15.24 38.78 12.03 36.26 10.98 33.84C9.92 31.41 7.51 27.59 8.43 26.00C9.35 24.41 13.86 24.59 16.49 24.29C19.12 23.99 22.91 25.50 24.20 24.20C25.50 22.91 23.99 19.12 24.29 16.49C24.59 13.86 24.41 9.35 26.00 8.43C27.59 7.51 31.41 9.92 33.84 10.98C36.26 12.03 38.78 15.24 40.56 14.76C42.33 14.29 42.91 10.25 44.49 8.12C46.06 5.99 48.16 2.00 50.00 2.00Z" />
                </svg>
            </span>
        );
    },
);

LoadingIndicator.displayName = "LoadingIndicator";

export { LoadingIndicator };
