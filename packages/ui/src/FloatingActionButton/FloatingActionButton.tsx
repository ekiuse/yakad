"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cva } from "class-variance-authority";
import styles from "../ActionControls.module.css";

const fabVariants = cva(styles.fab, {
    variants: {
        variant: {
            primary: styles.primary,
            surface: styles.surface,
            secondary: styles.secondary,
            tertiary: styles.tertiary,
        },
        size: {
            small: styles.small,
            regular: styles.regular,
            medium: styles.medium,
            large: styles.large,
        },
    },
    defaultVariants: {
        variant: "primary",
        size: "regular",
    },
});

const extendedFabVariants = cva(styles.extendedFab, {
    variants: {
        variant: {
            primary: styles.primary,
            surface: styles.surface,
            secondary: styles.secondary,
            tertiary: styles.tertiary,
        },
        size: {
            small: styles.extendedSmall,
            medium: styles.extendedMedium,
            large: styles.extendedLarge,
        },
    },
    defaultVariants: {
        variant: "primary",
        size: "small",
    },
});

export type FloatingActionButtonVariant = "primary" | "surface" | "secondary" | "tertiary";
/**
 * Material 3 Expressive FAB sizes: `small` 40px, `regular` 56px,
 * `medium` 80px, `large` 96px. `medium` used to be the 56px container;
 * that size is now `regular` (and remains the default), so an explicit
 * `size="medium"` renders larger than before.
 */
export type FloatingActionButtonSize = "small" | "regular" | "medium" | "large";
/**
 * Extended FAB sizes: `small` 56px, `medium` 80px, `large` 96px tall.
 * The default is `small`, preserving the previous 56px default render;
 * explicit `medium`/`large` are larger than their pre-Expressive sizes.
 */
export type ExtendedFloatingActionButtonSize = "small" | "medium" | "large";

export interface FloatingActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color" | "size"> {
    "aria-label": string;
    variant?: FloatingActionButtonVariant;
    size?: FloatingActionButtonSize;
}

const FloatingActionButton = forwardRef<HTMLButtonElement, FloatingActionButtonProps>(
    function FloatingActionButton(
        {
            variant = "primary",
            size = "regular",
            className,
            children,
            type = "button",
            ...props
        },
        ref,
    ) {
        return (
            <button
                {...props}
                ref={ref}
                type={type}
                data-slot="floating-action-button"
                className={fabVariants({ variant, size, className })}
            >
                <span className={styles.fabIcon} aria-hidden="true">{children}</span>
            </button>
        );
    },
);

FloatingActionButton.displayName = "FloatingActionButton";

export interface ExtendedFloatingActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color" | "children" | "size"> {
    children: ReactNode;
    icon?: ReactNode;
    variant?: FloatingActionButtonVariant;
    size?: ExtendedFloatingActionButtonSize;
}

const ExtendedFloatingActionButton = forwardRef<HTMLButtonElement, ExtendedFloatingActionButtonProps>(
    function ExtendedFloatingActionButton(
        {
            variant = "primary",
            size = "small",
            icon,
            className,
            children,
            type = "button",
            ...props
        },
        ref,
    ) {
        return (
            <button
                {...props}
                ref={ref}
                type={type}
                data-slot="extended-floating-action-button"
                className={extendedFabVariants({ variant, size, className })}
            >
                {icon && <span className={styles.fabIcon} aria-hidden="true">{icon}</span>}
                <span className={styles.extendedFabLabel}>{children}</span>
            </button>
        );
    },
);

ExtendedFloatingActionButton.displayName = "ExtendedFloatingActionButton";

export { FloatingActionButton, ExtendedFloatingActionButton };
