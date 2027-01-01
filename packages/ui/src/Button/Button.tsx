"use client";

import React, { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { buttonTokens } from "../Theme/component/Button/tokens";
import styles from "./Button.module.css";

const buttonVariants = cva(styles.root, {
    variants: {
        variant: {
            filled: styles.filled,
            filledTonal: styles.tonal,
            tonal: styles.tonal,
            elevated: styles.elevated,
            outlined: styles.outlined,
            text: styles.text,
        },
        size: {
            extraSmall: styles.extraSmall,
            small: styles.small,
            medium: styles.medium,
            large: styles.large,
            extraLarge: styles.extraLarge,
        },
        shape: {
            round: styles.round,
            square: styles.square,
        },
        disabled: {
            true: styles.disabled,
            false: null,
        },
        iconOnly: {
            true: styles.iconOnly,
            false: null,
        },
    },
    defaultVariants: {
        variant: "filled",
        size: "small",
        shape: buttonTokens.shape.default,
        disabled: false,
        iconOnly: false,
    },
});

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

type NativeButtonProps = Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "color"
> &
    ButtonVariantProps & {
        asChild?: false;
    };

type SlottedButtonProps = Omit<
    React.ComponentPropsWithoutRef<typeof Slot>,
    "children" | "className"
> &
    ButtonVariantProps & {
        asChild: true;
        children: React.ReactElement;
        className?: string;
        disabled?: boolean;
    };

export type ButtonProps = NativeButtonProps | SlottedButtonProps;

/**
 * Swallows an activation event so a disabled slotted control (typically an
 * anchor, which has no native `disabled`) cannot be activated by pointer,
 * keyboard (Enter fires `click` on anchors/buttons, Space fires it on
 * buttons/`role="button"`), or synthetic dispatch. `preventDefault` also
 * stops anchor navigation and form submission.
 */
const preventActivation = (event: React.SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
};

/**
 * Keyboard variant: only activation keys are swallowed, so Tab and other
 * keys still work if a disabled slotted control is focused programmatically.
 */
const preventKeyActivation = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        preventActivation(event);
    }
};

const Button = forwardRef<HTMLElement, ButtonProps>((props, ref) => {
    if (props.asChild) {
        const {
            asChild,
            variant,
            size,
            shape,
            disabled = false,
            iconOnly,
            className,
            children,
            tabIndex,
            "aria-disabled": ariaDisabled,
            onClick,
            onDoubleClick,
            onKeyDown,
            onKeyUp,
            onKeyPress,
            onPointerDown,
            onPointerUp,
            onMouseDown,
            onMouseUp,
            ...slotProps
        } = props;

        void asChild;

        // When disabled, neither the handlers passed to Button nor the
        // child's own handlers may run. Radix Slot composes handlers by
        // calling the child's handler first with no `defaultPrevented`
        // check, so passing blocking handlers through Slot alone is not
        // enough: the child's activation handlers are replaced on a clone
        // as well. The same blocking handlers are passed via Slot so they
        // also reach a child component that forwards Slot props but was
        // cloned without effect.
        const activationProps = disabled
            ? {
                  onClick: preventActivation,
                  onDoubleClick: preventActivation,
                  onKeyDown: preventKeyActivation,
                  onKeyUp: preventKeyActivation,
                  onKeyPress: preventKeyActivation,
                  onPointerDown: preventActivation,
                  onPointerUp: preventActivation,
                  onMouseDown: preventActivation,
                  onMouseUp: preventActivation,
              }
            : {
                  onClick,
                  onDoubleClick,
                  onKeyDown,
                  onKeyUp,
                  onKeyPress,
                  onPointerDown,
                  onPointerUp,
                  onMouseDown,
                  onMouseUp,
              };

        // A native button/input child can be truly disabled; pass
        // `disabled` through Slot and on the clone (a child's own
        // `disabled={false}` would otherwise win Slot's prop merge).
        const isDisableableElement =
            typeof children.type === "string" &&
            (children.type === "button" || children.type === "input");

        const child =
            disabled && children.type !== React.Fragment
                ? React.cloneElement(
                      children as React.ReactElement<
                          Record<string, unknown>
                      >,
                      {
                          ...activationProps,
                          tabIndex: -1,
                          "aria-disabled": true,
                          ...(isDisableableElement
                              ? { disabled: true }
                              : null),
                      }
                  )
                : children;

        return (
            <Slot
                ref={ref}
                {...slotProps}
                {...activationProps}
                {...(disabled && isDisableableElement
                    ? { disabled: true }
                    : null)}
                className={[
                    buttonVariants({
                        variant,
                        size,
                        shape,
                        disabled,
                        iconOnly,
                    }),
                    className,
                ]
                    .filter(Boolean)
                    .join(" ")}
                aria-disabled={disabled || ariaDisabled || undefined}
                data-disabled={disabled ? "" : undefined}
                tabIndex={disabled ? -1 : tabIndex}
            >
                {child}
            </Slot>
        );
    }

    const {
        variant,
        size,
        shape,
        disabled = false,
        iconOnly,
        className,
        type = "button",
        ...buttonProps
    } = props;

    return (
        <button
            ref={ref as React.Ref<HTMLButtonElement>}
            type={type}
            disabled={disabled}
            className={[
                buttonVariants({
                    variant,
                    size,
                    shape,
                    disabled,
                    iconOnly,
                }),
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...buttonProps}
        />
    );
});

Button.displayName = "Button";

export type IconButtonProps = Omit<NativeButtonProps, "children" | "iconOnly"> & {
    /** Accessible name describing the icon action. */
    "aria-label": string;
    children: React.ReactNode;
};

const IconButton = forwardRef<HTMLElement, IconButtonProps>(
    ({ variant = "text", size = "small", shape = "round", ...props }, ref) => (
        <Button
            {...props}
            ref={ref}
            variant={variant}
            size={size}
            shape={shape}
            iconOnly
        />
    )
);

IconButton.displayName = "IconButton";

export { Button, IconButton, buttonVariants };
