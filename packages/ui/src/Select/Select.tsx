"use client";

import {
    createContext,
    forwardRef,
    useContext,
    type AriaAttributes,
    type ComponentPropsWithoutRef,
    type ElementRef,
} from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { cva } from "class-variance-authority";
import styles from "../FormControls.module.css";

const selectTriggerVariants = cva(styles.selectTrigger);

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
export interface SelectTriggerForwardedProps
    extends Pick<
        AriaAttributes,
        "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-required"
    > {
    id?: string;
    className?: string;
}

export type SelectProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Root> &
    SelectTriggerForwardedProps;

const SelectTriggerContext = createContext<SelectTriggerForwardedProps | null>(null);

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
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        "aria-required": ariaRequired,
        required,
        children,
        ...rootProps
    } = props;
    // FormControl stamps data-slot="form-control" on its child; the trigger
    // keeps its own data-slot="select-trigger", so do not forward it.
    delete (rootProps as Record<string, unknown>)["data-slot"];

    const triggerProps: SelectTriggerForwardedProps = {
        id,
        className,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        // `required` stays a Root prop (hidden native select), but the
        // combobox trigger is what assistive technology reads.
        "aria-required": required ? true : ariaRequired,
    };

    return (
        <SelectPrimitive.Root {...rootProps} required={required}>
            <SelectTriggerContext.Provider value={triggerProps}>
                {children}
            </SelectTriggerContext.Provider>
        </SelectPrimitive.Root>
    );
}
Select.displayName = "Select";

export type SelectTriggerProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>;
const SelectTrigger = forwardRef<
    ElementRef<typeof SelectPrimitive.Trigger>,
    SelectTriggerProps
>(function SelectTrigger(props, ref) {
    const inherited = useContext(SelectTriggerContext);
    const {
        className,
        children,
        id,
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

    return (
        <SelectPrimitive.Trigger
            {...triggerProps}
            ref={ref}
            id={id ?? inherited?.id}
            aria-label={ariaLabel ?? inherited?.["aria-label"]}
            aria-labelledby={mergeIdTokens(ariaLabelledBy, inherited?.["aria-labelledby"])}
            aria-describedby={mergeIdTokens(ariaDescribedBy, inherited?.["aria-describedby"])}
            aria-invalid={mergedInvalid}
            aria-required={mergedRequired}
            data-slot="select-trigger"
            data-yakad-state=""
            className={selectTriggerVariants({
                className: [inherited?.className, className].filter(Boolean).join(" ") || undefined,
            })}
        >
            {children}
            <SelectPrimitive.Icon className={styles.selectIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                    <path d="m7 10 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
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
            <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
            <SelectPrimitive.ItemIndicator className={styles.selectItemIndicator} aria-hidden="true">
                <span>✓</span>
            </SelectPrimitive.ItemIndicator>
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
