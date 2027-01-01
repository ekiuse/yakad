"use client";

import { forwardRef, useState, type ReactNode } from "react";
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

/** Material `keyboard_arrow_down`, drawn so it can rotate as one shape. */
function ChevronDownIcon() {
    return (
        <svg
            className={styles.splitChevron}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            focusable="false"
        >
            <path
                d="m6 9.5 6 6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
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
            defaultOpen = false,
            onOpenChange,
            "aria-label": actionLabel,
        },
        ref,
    ) {
        // Track openness on the wrapper too: Radix only stamps
        // aria-expanded/data-state on the trigger, but the expressive
        // morph (chevron rotation, inner corners opening to a pill)
        // spans both halves.
        const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
        const isOpen = open ?? uncontrolledOpen;
        const handleOpenChange = (nextOpen: boolean) => {
            setUncontrolledOpen(nextOpen);
            onOpenChange?.(nextOpen);
        };

        return (
            <div
                className={splitButtonVariants({ variant, size, shape })}
                data-slot="split-button"
                data-state={isOpen ? "open" : "closed"}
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
                <Menu open={isOpen} onOpenChange={handleOpenChange}>
                    <MenuTrigger asChild>
                        <button
                            type="button"
                            data-yakad-state=""
                            className={styles.splitMenuTrigger}
                            aria-label={menuLabel}
                            aria-haspopup="menu"
                            aria-expanded={isOpen}
                            disabled={disabled}
                        >
                            <ChevronDownIcon />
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
