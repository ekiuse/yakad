"use client";

import {
    createContext,
    forwardRef,
    useContext,
    useState,
    type ButtonHTMLAttributes,
    type HTMLAttributes,
} from "react";
import { cva } from "class-variance-authority";
import { useButtonGroup } from "../ButtonGroup/ButtonGroup";
import type { ControlSize } from "../variants/scale";
import styles from "../ActionControls.module.css";

const toggleButtonVariants = cva(styles.toggleButton, {
    variants: {
        variant: {
            standard: styles.toggleStandard,
            outlined: styles.toggleOutlined,
            filled: styles.filled,
        },
        size: {
            extraSmall: styles.extraSmall,
            small: styles.small,
            medium: styles.medium,
            large: styles.large,
            extraLarge: styles.extraLarge,
        },
        shape: {
            round: styles.toggleRound,
            square: styles.toggleSquare,
        },
    },
    defaultVariants: {
        variant: "standard",
        size: "medium",
        shape: "round",
    },
});

const toggleGroupVariants = cva(styles.toggleGroup, {
    variants: {
        variant: {
            standard: styles.toggleGroupStandard,
            connected: styles.toggleGroupConnected,
        },
        orientation: {
            horizontal: null,
            vertical: styles.toggleGroupVertical,
        },
        size: {
            extraSmall: styles.toggleGroupExtraSmall,
            small: styles.toggleGroupSmall,
            medium: styles.toggleGroupMedium,
            large: styles.toggleGroupLarge,
            extraLarge: styles.toggleGroupExtraLarge,
        },
        shape: {
            round: styles.toggleGroupRound,
            square: styles.toggleGroupSquare,
        },
    },
    defaultVariants: {
        variant: "connected",
        orientation: "horizontal",
        size: "medium",
        shape: "round",
    },
});

type ToggleGroupValue = string | string[] | undefined;
type ToggleGroupType = "single" | "multiple";

export type ToggleButtonVariant = "standard" | "outlined" | "filled";
export type ToggleButtonShape = "round" | "square";
export type ToggleButtonGroupVariant = "standard" | "connected";

interface ToggleGroupContextValue {
    type: ToggleGroupType;
    value: ToggleGroupValue;
    disabled: boolean;
    allowEmpty: boolean;
    variant: ToggleButtonGroupVariant;
    orientation: "horizontal" | "vertical";
    size?: ControlSize;
    shape?: ToggleButtonShape;
    onValueChange: (value: ToggleGroupValue) => void;
}

const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);

export interface ToggleButtonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
    label: string;
    type?: ToggleGroupType;
    value?: ToggleGroupValue;
    defaultValue?: ToggleGroupValue;
    onValueChange?: (value: ToggleGroupValue) => void;
    disabled?: boolean;
    allowEmpty?: boolean;
    orientation?: "horizontal" | "vertical";
    /**
     * Material 3 Expressive button-group type for the selection.
     * `connected` (default): 2px spacing, full/square outer corners,
     * small inner corners, and the selected button's corners morph
     * to the outer shape. `standard`: separate buttons with
     * size-dependent spacing (18/12/8/8/8px for XS/S/M/L/XL) and
     * the pressed/selected button grows while neighbours compress.
     */
    variant?: ToggleButtonGroupVariant;
    /**
     * Size applied to child ToggleButtons that do not set their own
     * `size`. Also drives the standard spacing and connected inner
     * corner radius; when omitted those fall back to `medium`
     * (ToggleButton's default size).
     */
    size?: ControlSize;
    /**
     * Outer corner shape applied to child ToggleButtons that do not
     * set their own `shape`: `round` is a full corner, `square` uses
     * the size's square container shape.
     */
    shape?: ToggleButtonShape;
}

const ToggleButtonGroup = forwardRef<HTMLDivElement, ToggleButtonGroupProps>(
    function ToggleButtonGroup(
        {
            label,
            type = "single",
            value,
            defaultValue,
            onValueChange,
            disabled = false,
            allowEmpty = true,
            orientation = "horizontal",
            variant = "connected",
            size,
            shape,
            className,
            children,
            ...props
        },
        ref,
    ) {
        const [internalValue, setInternalValue] = useState<ToggleGroupValue>(defaultValue);
        const currentValue = value === undefined ? internalValue : value;

        const updateValue = (nextValue: ToggleGroupValue) => {
            if (value === undefined) setInternalValue(nextValue);
            onValueChange?.(nextValue);
        };

        return (
            <ToggleGroupContext.Provider
                value={{
                    type,
                    value: currentValue,
                    disabled,
                    allowEmpty,
                    variant,
                    orientation,
                    size,
                    shape,
                    onValueChange: updateValue,
                }}
            >
                <div
                    {...props}
                    ref={ref}
                    role="group"
                    aria-label={label}
                    data-slot="toggle-button-group"
                    data-orientation={orientation}
                    className={[
                        toggleGroupVariants({
                            variant,
                            orientation,
                            size: size ?? "medium",
                            shape: shape ?? "round",
                        }),
                        className,
                    ]
                        .filter(Boolean)
                        .join(" ")}
                >
                    {children}
                </div>
            </ToggleGroupContext.Provider>
        );
    },
);

ToggleButtonGroup.displayName = "ToggleButtonGroup";

export interface ToggleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
    value?: string;
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
    /**
     * - `standard`: no border, surface-container-low; selected is
     *   tonal (secondary-container).
     * - `outlined`: outline border on transparent; selected is
     *   inverse-surface.
     * - `filled`: surface-container-highest; selected is primary.
     */
    variant?: ToggleButtonVariant;
    /**
     * Expressive button scale, matching Button: extraSmall 32px,
     * small 40px, medium 56px, large 96px, extraLarge 136px tall,
     * with Button's typography, padding and icon size per size.
     * Falls back to the enclosing ToggleButtonGroup/ButtonGroup size,
     * then to `medium`.
     */
    size?: ControlSize;
    /**
     * Rest corner shape: `round` (full, morphing squarer when
     * selected) or `square` (the size's square shape, morphing to
     * full when selected). Falls back to the enclosing group's
     * shape, then to `round`.
     */
    shape?: ToggleButtonShape;
}

const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(
    function ToggleButton(
        {
            value,
            pressed,
            defaultPressed = false,
            onPressedChange,
            variant = "standard",
            size,
            shape,
            disabled = false,
            className,
            children,
            onClick,
            type: buttonType = "button",
            ...props
        },
        ref,
    ) {
        const group = useContext(ToggleGroupContext);
        const buttonGroup = useButtonGroup();
        const resolvedSize = size ?? group?.size ?? buttonGroup?.size ?? "medium";
        const resolvedShape = shape ?? group?.shape ?? buttonGroup?.shape ?? "round";
        const [internalPressed, setInternalPressed] = useState(defaultPressed);
        const groupPressed = group && value !== undefined
            ? group.type === "single"
                ? group.value === value
                : Array.isArray(group.value) && group.value.includes(value)
            : false;
        const isPressed = group && value !== undefined
            ? groupPressed
            : pressed ?? internalPressed;
        const isDisabled = disabled || Boolean(group?.disabled);

        const handleClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"] = (event) => {
            // With allowEmpty=false, re-clicking the selection that keeps the
            // group non-empty changes nothing: emit no change callbacks.
            const isLockedSelection = Boolean(
                group &&
                value !== undefined &&
                !group.allowEmpty &&
                isPressed &&
                (group.type === "single" ||
                    !Array.isArray(group.value) ||
                    group.value.length <= 1),
            );
            if (!isDisabled && !isLockedSelection) {
                const next = !isPressed;
                let reportedPressed = next;
                if (group && value !== undefined) {
                    if (group.type === "single") {
                        const nextValue = next || !group.allowEmpty ? value : undefined;
                        group.onValueChange(nextValue);
                        reportedPressed = nextValue === value;
                    } else {
                        const current = Array.isArray(group.value) ? group.value : [];
                        group.onValueChange(
                            next
                                ? [...current, value]
                                : current.filter((item) => item !== value),
                        );
                    }
                } else if (pressed === undefined) {
                    setInternalPressed(next);
                }
                onPressedChange?.(reportedPressed);
            }
            onClick?.(event);
        };

        return (
            <button
                {...props}
                ref={ref}
                type={buttonType}
                disabled={isDisabled}
                aria-pressed={isPressed}
                data-slot="toggle-button"
                data-yakad-state=""
                data-selected={isPressed ? "true" : "false"}
                onClick={handleClick}
                className={toggleButtonVariants({
                    variant,
                    size: resolvedSize,
                    shape: resolvedShape,
                    className,
                })}
            >
                {children}
            </button>
        );
    },
);

ToggleButton.displayName = "ToggleButton";

export { ToggleButton, ToggleButtonGroup };
