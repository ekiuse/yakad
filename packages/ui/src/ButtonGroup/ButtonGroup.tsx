"use client";

import React, { createContext, forwardRef, useContext } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Divider } from "../Divider/Divider";
import type { ControlSize } from "../variants/scale";
import styles from "./ButtonGroup.module.css";

const buttonGroupVariants = cva(styles.root, {
    variants: {
        variant: {
            standard: styles.standard,
            connected: styles.connected,
        },
        orientation: {
            horizontal: styles.horizontal,
            vertical: styles.vertical,
        },
        shape: {
            round: styles.shapeRound,
            square: styles.shapeSquare,
        },
        size: {
            extraSmall: styles.sizeExtraSmall,
            small: styles.sizeSmall,
            medium: styles.sizeMedium,
            large: styles.sizeLarge,
            extraLarge: styles.sizeExtraLarge,
        },
        // Only an explicitly passed `size` is propagated onto the children
        // (see ButtonGroup.module.css); the size class above always reflects
        // the effective size so spacing/shape tokens have a value.
        sized: {
            true: styles.sized,
            false: null,
        },
        shaped: {
            true: styles.shaped,
            false: null,
        },
    },
    defaultVariants: {
        variant: "standard",
        orientation: "horizontal",
        shape: "round",
        size: "small",
        sized: false,
        shaped: false,
    },
});

export type ButtonGroupVariant = "standard" | "connected";
export type ButtonGroupShape = "round" | "square";

export interface ButtonGroupContextValue {
    variant: ButtonGroupVariant;
    orientation: "horizontal" | "vertical";
    shape: ButtonGroupShape;
    /** The explicitly passed size, if any; undefined leaves child sizing alone. */
    size?: ControlSize;
}

const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null);

/**
 * Read the enclosing ButtonGroup's variant/size/shape/orientation.
 * Returns null outside a ButtonGroup. Custom children can use this to
 * match the group; Button children are sized via CSS variables instead
 * (Button does not consume this context), and ToggleButton reads it as
 * a fallback for its own `size`/`shape` props.
 */
export function useButtonGroup(): ButtonGroupContextValue | null {
    return useContext(ButtonGroupContext);
}

export type ButtonGroupProps = React.ComponentPropsWithoutRef<"div"> &
    Omit<VariantProps<typeof buttonGroupVariants>, "sized" | "shaped" | "size" | "variant" | "shape" | "orientation"> & {
        /**
         * Material 3 Expressive button group type.
         * - `standard` (default): separate buttons with size-dependent
         *   spacing (18/12/8/8/8px for XS/S/M/L/XL); the pressed or
         *   selected (`aria-pressed`/`aria-checked`/`data-selected`)
         *   button grows slightly while its neighbours compress.
         * - `connected`: 2px spacing, full/square outer corners and
         *   small inner corners; the selected button's corners morph
         *   to the outer shape.
         */
        variant?: ButtonGroupVariant;
        orientation?: "horizontal" | "vertical";
        /**
         * Size propagated to direct Button/ToggleButton children,
         * overriding their own size. When omitted, children keep their
         * own size and spacing/shape tokens fall back to `small`
         * (Button's default size).
         */
        size?: ControlSize;
        /**
         * Outer corner shape. `round` is a full corner, `square` uses
         * the size's square container shape. In a standard group this
         * is only applied to children when passed explicitly.
         */
        shape?: ButtonGroupShape;
        /**
         * Accessible name for the group, applied as `aria-label`
         * (an explicit `aria-label`/`aria-labelledby` takes precedence).
         * The group itself carries no selection semantics: selection
         * belongs on the children (`aria-pressed`, or use
         * ToggleButtonGroup for a managed single/multiple selection).
         */
        label?: string;
    };

const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(
    function ButtonGroup(
        {
            className,
            variant = "standard",
            orientation = "horizontal",
            size,
            shape,
            label,
            role = "group",
            children,
            style,
            ...props
        },
        ref,
    ) {
        const effectiveShape = shape ?? "round";
        return (
            <ButtonGroupContext.Provider
                value={{ variant, orientation, shape: effectiveShape, size }}
            >
                <div
                    {...props}
                    ref={ref}
                    role={role}
                    aria-label={props["aria-label"] ?? (props["aria-labelledby"] ? undefined : label)}
                    data-slot="button-group"
                    data-orientation={orientation}
                    style={style}
                    className={[
                        buttonGroupVariants({
                            variant,
                            orientation,
                            shape: effectiveShape,
                            size: size ?? "small",
                            sized: size !== undefined,
                            shaped: shape !== undefined,
                        }),
                        className,
                    ]
                        .filter(Boolean)
                        .join(" ")}
                >
                    {children}
                </div>
            </ButtonGroupContext.Provider>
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
