"use client";

import { forwardRef, type ReactNode } from "react";
import { cva } from "class-variance-authority";
import { Button } from "../Button/Button";
import { Menu, MenuContent, MenuTrigger } from "../Menu/Menu";
import type { ControlSize } from "../variants/scale";
import styles from "../ActionControls.module.css";

const splitButtonVariants = cva(styles.splitButton, {
    variants: {
        variant: {
            filled: null,
            filledTonal: styles.tonal,
            tonal: styles.tonal,
            elevated: styles.elevated,
            outlined: styles.outlined,
            text: styles.text,
        },
        size: {
            extraSmall: styles.splitExtraSmall,
            small: styles.splitSmall,
            medium: styles.splitMedium,
            large: styles.splitLarge,
            extraLarge: styles.splitExtraLarge,
        },
        shape: {
            round: null,
            square: styles.splitSquare,
        },
    },
    defaultVariants: {
        variant: "filled",
        size: "medium",
        shape: "round",
    },
});

export interface SplitButtonProps {
    children: ReactNode;
    menuItems: ReactNode;
    menuLabel: string;
    onAction?: () => void;
    variant?: "filled" | "filledTonal" | "tonal" | "elevated" | "outlined" | "text";
    size?: ControlSize;
    /** Outer corner shape, mirroring Button: `round` is full, `square` uses the size's square shape. */
    shape?: "round" | "square";
    disabled?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    "aria-label"?: string;
}

const SplitButton = forwardRef<HTMLElement, SplitButtonProps>(
    function SplitButton(
        {
            children,
            menuItems,
            menuLabel,
            onAction,
            variant = "filled",
            size = "medium",
            shape = "round",
            disabled = false,
            open,
            defaultOpen,
            onOpenChange,
            "aria-label": actionLabel,
        },
        ref,
    ) {
        return (
            <div
                className={splitButtonVariants({ variant, size, shape })}
                data-slot="split-button"
            >
                <Button
                    ref={ref}
                    variant={variant}
                    size={size}
                    shape={shape}
                    disabled={disabled}
                    aria-label={actionLabel}
                    className={styles.splitActionButton}
                    onClick={onAction}
                >
                    {children}
                </Button>
                <Menu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
                    <MenuTrigger asChild>
                        <button
                            type="button"
                            data-yakad-state=""
                            className={styles.splitMenuTrigger}
                            aria-label={menuLabel}
                            disabled={disabled}
                        >
                            <span aria-hidden="true">⌄</span>
                        </button>
                    </MenuTrigger>
                    <MenuContent align="end" sideOffset={8}>
                        {menuItems}
                    </MenuContent>
                </Menu>
            </div>
        );
    },
);

SplitButton.displayName = "SplitButton";

export { SplitButton };
