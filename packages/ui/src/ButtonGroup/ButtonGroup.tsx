"use client";

import React, { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Divider } from "../Divider/Divider";
import styles from "./ButtonGroup.module.css";

const buttonGroupVariants = cva(styles.root, {
    variants: {
        orientation: {
            horizontal: styles.horizontal,
            vertical: styles.vertical,
        },
    },
    defaultVariants: {
        orientation: "horizontal",
    },
});

export type ButtonGroupProps = React.ComponentPropsWithoutRef<"div"> &
    VariantProps<typeof buttonGroupVariants>;

const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(
    function ButtonGroup({ className, orientation = "horizontal", ...props }, ref) {
        return (
            <div
                ref={ref}
                role="group"
                data-slot="button-group"
                data-orientation={orientation}
                className={[buttonGroupVariants({ orientation }), className]
                    .filter(Boolean)
                    .join(" ")}
                {...props}
            />
        );
    },
);

ButtonGroup.displayName = "ButtonGroup";

export type ButtonGroupTextProps = React.ComponentPropsWithoutRef<"div"> & {
    asChild?: boolean;
};

const ButtonGroupText = forwardRef<HTMLElement, ButtonGroupTextProps>(
    function ButtonGroupText({ className, asChild = false, ...props }, ref) {
        const textClassName = [styles.text, className].filter(Boolean).join(" ");

        if (asChild) {
            return (
                <Slot ref={ref} data-slot="button-group-text" className={textClassName} {...props} />
            );
        }

        return (
            <div
                ref={ref as React.Ref<HTMLDivElement>}
                data-slot="button-group-text"
                className={textClassName}
                {...props}
            />
        );
    },
);

ButtonGroupText.displayName = "ButtonGroupText";

export type ButtonGroupSeparatorProps = Omit<
    React.ComponentProps<typeof Divider>,
    "orientation"
> & {
    orientation?: "horizontal" | "vertical";
};

const ButtonGroupSeparator = forwardRef<HTMLDivElement, ButtonGroupSeparatorProps>(
    function ButtonGroupSeparator({ className, orientation = "vertical", ...props }, ref) {
        return (
            <Divider
                ref={ref}
                data-slot="button-group-separator"
                orientation={orientation}
                decorative
                className={[styles.separator, className]
                    .filter(Boolean)
                    .join(" ")}
                {...props}
            />
        );
    },
);

ButtonGroupSeparator.displayName = "ButtonGroupSeparator";

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText };
