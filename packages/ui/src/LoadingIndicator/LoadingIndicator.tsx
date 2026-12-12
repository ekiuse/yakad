import type { HTMLAttributes } from "react";
import styles from "./LoadingIndicator.module.css";

export interface LoadingIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
    label?: string;
    size?: "small" | "medium" | "large";
    /** Contained draws the morphing shape inside a primary-container track. */
    variant?: "contained" | "uncontained";
}

export function LoadingIndicator({
    label = "Loading",
    size = "medium",
    variant = "uncontained",
    className,
    ...props
}: LoadingIndicatorProps) {
    return (
        <span
            {...props}
            className={[styles.root, className].filter(Boolean).join(" ")}
            data-size={size}
            data-variant={variant}
            role="status"
            aria-label={label}
            data-slot="loading-indicator"
        >
            <span className={styles.shape} aria-hidden="true" />
        </span>
    );
}
