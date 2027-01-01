"use client";

import {
    createContext,
    forwardRef,
    useContext,
    useId,
    useState,
    type AriaAttributes,
    type ComponentPropsWithoutRef,
    type ElementRef,
    type ReactNode,
} from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { cva } from "class-variance-authority";
import styles from "../FormControls.module.css";

const selectTriggerVariants = cva(styles.selectTrigger, {
    variants: {
        variant: {
            filled: styles.textFieldFilled,
            outlined: styles.textFieldOutlined,
        },
    },
    defaultVariants: {
        variant: "outlined",
    },
});

const SelectValue = SelectPrimitive.Value;
const SelectGroup = SelectPrimitive.Group;

/**
 * Props that belong on the trigger element (the combobox button), not on the
 * Radix Root, which renders no DOM node of its own. They may be set on
 * `Select` itself — e.g. by `FormControl`, which clones its child — and are
 * forwarded to `SelectTrigger`. Props set directly on `SelectTrigger` take
 * precedence, except `aria-labelledby`/`aria-describedby`, whose id tokens
 * are merged, and a true `aria-invalid`/`aria-required`, which always wins.
 */
/** M3 text-field variant for the trigger, as on `TextField`. */
export type SelectFieldVariant = "filled" | "outlined";

export interface SelectTriggerForwardedProps
    extends Pick<
        AriaAttributes,
        "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-required"
    > {
    id?: string;
    className?: string;
    /**
     * Outlined (default, preserving the previous outlined trigger, now
     * with the spec transparent container) or filled
     * (surface-container-highest with a bottom indicator).
     */
    variant?: SelectFieldVariant;
    /** Floating label rendered inside the trigger. */
    label?: string;
    /** Shown under the trigger; replaced by `errorText` while in error. */
    supportingText?: ReactNode;
    /** Error message shown in place of `supportingText` while in error. */
    errorText?: ReactNode;
    /** Equivalent to `aria-invalid`. */
    error?: boolean;
    leadingIcon?: ReactNode;
}

export type SelectProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Root> &
    SelectTriggerForwardedProps;

type SelectTriggerContextValue = SelectTriggerForwardedProps & {
    /** Whether a value is selected, so the floating label stays floated. */
    hasValue?: boolean;
};

const SelectTriggerContext = createContext<SelectTriggerContextValue | null>(null);

function mergeIdTokens(...values: Array<string | undefined>): string | undefined {
    const tokens = new Set<string>();
    for (const value of values) {
        if (!value) continue;
        for (const token of value.split(/\s+/)) {
            if (token) tokens.add(token);
        }
    }
    return tokens.size > 0 ? [...tokens].join(" ") : undefined;
}

function isTrue(value: boolean | "true" | "false" | undefined): boolean {
    return value === true || value === "true";
}

function Select(props: SelectProps) {
    const {
        id,
        className,
        variant,
        label,
        supportingText,
        errorText,
        error,
        leadingIcon,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        "aria-required": ariaRequired,
        required,
        value,
        defaultValue,
        onValueChange,
        children,
        ...rootProps
    } = props;
    // Track the selection so the trigger label can float. Controlled
    // `value` wins; uncontrolled selections are mirrored from changes.
    const [internalValue, setInternalValue] = useState(defaultValue);
    const selectedValue = value ?? internalValue;
    // FormControl stamps data-slot="form-control" on its child; the trigger
    // keeps its own data-slot="select-trigger", so do not forward it.
    delete (rootProps as Record<string, unknown>)["data-slot"];

    const triggerProps: SelectTriggerContextValue = {
        id,
        className,
        variant,
        label,
        supportingText,
        errorText,
        error,
        leadingIcon,
        hasValue: selectedValue !== undefined && selectedValue !== "",
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        // `required` stays a Root prop (hidden native select), but the
        // combobox trigger is what assistive technology reads.
        "aria-required": required ? true : ariaRequired,
    };

    return (
        <SelectPrimitive.Root
            {...rootProps}
            required={required}
            value={value}
            defaultValue={defaultValue}
            onValueChange={(nextValue) => {
                setInternalValue(nextValue);
                onValueChange?.(nextValue);
            }}
        >
            <SelectTriggerContext.Provider value={triggerProps}>
                {children}
            </SelectTriggerContext.Provider>
        </SelectPrimitive.Root>
    );
}
Select.displayName = "Select";

export type SelectTriggerProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> &
    Pick<
        SelectTriggerForwardedProps,
        "variant" | "label" | "supportingText" | "errorText" | "error" | "leadingIcon"
    >;
const SelectTrigger = forwardRef<
    ElementRef<typeof SelectPrimitive.Trigger>,
    SelectTriggerProps
>(function SelectTrigger(props, ref) {
    const inherited = useContext(SelectTriggerContext);
    const generatedId = useId();
    const {
        className,
        children,
        id,
        variant,
        label,
        supportingText,
        errorText,
        error,
        leadingIcon,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        "aria-required": ariaRequired,
        ...triggerProps
    } = props;

    const mergedInvalid =
        isTrue(ariaInvalid as boolean | "true" | "false" | undefined) ||
        isTrue(inherited?.["aria-invalid"] as boolean | "true" | "false" | undefined)
            ? true
            : (ariaInvalid ?? inherited?.["aria-invalid"]);
    const mergedRequired =
        isTrue(ariaRequired) || isTrue(inherited?.["aria-required"])
            ? true
            : (ariaRequired ?? inherited?.["aria-required"]);

    const resolvedVariant = variant ?? inherited?.variant ?? "outlined";
    const resolvedLabel = label ?? inherited?.label;
    const resolvedLeadingIcon = leadingIcon ?? inherited?.leadingIcon;
    const resolvedSupportingText = supportingText ?? inherited?.supportingText;
    const resolvedErrorText = errorText ?? inherited?.errorText;
    const inError =
        isTrue(mergedInvalid as boolean | "true" | "false" | undefined) ||
        Boolean(error ?? inherited?.error);
    const supportingContent =
        inError && resolvedErrorText !== undefined
            ? resolvedErrorText
            : resolvedSupportingText;
    const hasSupportingText =
        supportingContent !== undefined &&
        supportingContent !== null &&
        supportingContent !== false;
    const supportingTextId = `${generatedId}-supporting-text`;
    const describedBy = mergeIdTokens(
        ariaDescribedBy,
        inherited?.["aria-describedby"],
        hasSupportingText ? supportingTextId : undefined,
    );
    const resolvedAriaLabel = ariaLabel ?? inherited?.["aria-label"];
    const resolvedAriaLabelledBy = mergeIdTokens(
        ariaLabelledBy,
        inherited?.["aria-labelledby"],
    );

    const trigger = (
        <SelectPrimitive.Trigger
            {...triggerProps}
            ref={ref}
            id={id ?? inherited?.id}
            aria-label={resolvedAriaLabel}
            aria-labelledby={resolvedAriaLabelledBy}
            aria-describedby={describedBy}
            aria-invalid={inError ? true : mergedInvalid}
            aria-errormessage={inError && hasSupportingText ? supportingTextId : undefined}
            aria-required={mergedRequired}
            data-slot="select-trigger"
            data-has-label={resolvedLabel ? "true" : undefined}
            data-has-value={inherited?.hasValue ? "true" : undefined}
            data-yakad-state=""
            className={selectTriggerVariants({
                variant: resolvedVariant,
                className:
                    [inherited?.className, className].filter(Boolean).join(" ") ||
                    undefined,
            })}
        >
            {resolvedLeadingIcon && (
                <span className={styles.fieldLeadingIcon} aria-hidden="true">
                    {resolvedLeadingIcon}
                </span>
            )}
            <span className={styles.selectValueContainer}>
                {children}
                {resolvedLabel && (
                    <span
                        className={styles.fieldLabel}
                        // The floating label is the accessible name only
                        // when no aria-label/labelledby already provides one.
                        aria-hidden={
                            resolvedAriaLabel || resolvedAriaLabelledBy ? true : undefined
                        }
                    >
                        {resolvedLabel}
                        {isTrue(mergedRequired) && <span aria-hidden="true"> *</span>}
                    </span>
                )}
            </span>
            <SelectPrimitive.Icon className={styles.selectIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                    <path d="m7 10 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
    );

    if (!hasSupportingText) return trigger;

    return (
        <div
            className={styles.textFieldRoot}
            data-slot="select-field"
            data-error={inError ? "true" : undefined}
        >
            {trigger}
            <div
                id={supportingTextId}
                className={styles.fieldSupporting}
                data-error={inError ? "true" : undefined}
                aria-live={inError ? "polite" : undefined}
            >
                {supportingContent}
            </div>
        </div>
    );
});
SelectTrigger.displayName = "SelectTrigger";

export type SelectContentProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Content>;
const SelectContent = forwardRef<
    ElementRef<typeof SelectPrimitive.Content>,
    SelectContentProps
>(function SelectContent(
    { className, children, position = "popper", sideOffset = 4, ...props },
    ref,
) {
    return (
        <SelectPrimitive.Portal>
            <SelectPrimitive.Content
                {...props}
                ref={ref}
                position={position}
                sideOffset={sideOffset}
                data-slot="select-content"
                className={[styles.selectContent, className].filter(Boolean).join(" ")}
            >
                <SelectPrimitive.ScrollUpButton className={styles.selectScrollButton} aria-hidden="true">⌃</SelectPrimitive.ScrollUpButton>
                <SelectPrimitive.Viewport className={styles.selectViewport}>
                    {children}
                </SelectPrimitive.Viewport>
                <SelectPrimitive.ScrollDownButton className={styles.selectScrollButton} aria-hidden="true">⌄</SelectPrimitive.ScrollDownButton>
            </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
    );
});
SelectContent.displayName = "SelectContent";

export type SelectItemProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Item>;
const SelectItem = forwardRef<
    ElementRef<typeof SelectPrimitive.Item>,
    SelectItemProps
>(function SelectItem({ className, children, ...props }, ref) {
    return (
        <SelectPrimitive.Item
            {...props}
            ref={ref}
            data-slot="select-item"
            data-yakad-state=""
            className={[styles.selectItem, className].filter(Boolean).join(" ")}
        >
            <span className={styles.fieldCheckSlot} aria-hidden="true">
                <SelectPrimitive.ItemIndicator className={styles.selectItemIndicator}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                        <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </SelectPrimitive.ItemIndicator>
            </span>
            <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
        </SelectPrimitive.Item>
    );
});
SelectItem.displayName = "SelectItem";

export type SelectLabelProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Label>;
const SelectLabel = forwardRef<
    ElementRef<typeof SelectPrimitive.Label>,
    SelectLabelProps
>(function SelectLabel({ className, ...props }, ref) {
    return <SelectPrimitive.Label {...props} ref={ref} className={[styles.selectLabel, className].filter(Boolean).join(" ")} />;
});
SelectLabel.displayName = "SelectLabel";

export type SelectSeparatorProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>;
const SelectSeparator = forwardRef<
    ElementRef<typeof SelectPrimitive.Separator>,
    SelectSeparatorProps
>(function SelectSeparator({ className, ...props }, ref) {
    return <SelectPrimitive.Separator {...props} ref={ref} className={[styles.selectSeparator, className].filter(Boolean).join(" ")} />;
});
SelectSeparator.displayName = "SelectSeparator";

export {
    Select,
    SelectValue,
    SelectGroup,
    SelectTrigger,
    SelectContent,
    SelectItem,
    SelectLabel,
    SelectSeparator,
};
