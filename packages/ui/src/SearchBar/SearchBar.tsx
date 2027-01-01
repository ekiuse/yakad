"use client";

import {
    forwardRef,
    useCallback,
    useRef,
    useState,
    type ChangeEvent,
    type InputHTMLAttributes,
    type ReactNode,
    type RefCallback,
} from "react";
import { cva } from "class-variance-authority";
import styles from "../FormControls.module.css";

const searchBarVariants = cva(styles.searchBar, {
    variants: {
        size: {
            small: styles.small,
            medium: null,
        },
        variant: {
            docked: null,
            fullScreen: styles.fullScreen,
        },
    },
    defaultVariants: {
        size: "medium",
        variant: "docked",
    },
});

export type SearchBarSize = "small" | "medium";
export type SearchBarVariant = "docked" | "fullScreen";

export interface SearchBarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue"> {
    value?: string;
    defaultValue?: string;
    size?: SearchBarSize;
    variant?: SearchBarVariant;
    label?: string;
    leadingIcon?: ReactNode;
    trailingAction?: ReactNode;
    clearable?: boolean;
    clearLabel?: string;
    onValueChange?: (value: string) => void;
    onClear?: () => void;
}

const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
    function SearchBar(props, ref) {
        const {
            size = "medium",
            variant = "docked",
            label = "Search",
            leadingIcon,
            trailingAction,
            clearable = true,
            clearLabel = "Clear search",
            onValueChange,
            onClear,
            onChange,
            value,
            defaultValue,
            className,
            placeholder = "Search",
            disabled,
            readOnly,
            "aria-invalid": ariaInvalid,
            ...rest
        } = props;

        // Controlled detection must not rely on `value !== undefined`: a
        // parent that controls the value clears it by passing `undefined`.
        // Once the `value` prop has been provided at all, the component
        // stays controlled, so a stale internal value can never resurface
        // after the parent clears it.
        const [wasValueControlled, setWasValueControlled] = useState(false);
        if ("value" in props && !wasValueControlled) setWasValueControlled(true);
        const isValueControlled = wasValueControlled || "value" in props;

        const [internalValue, setInternalValue] = useState(defaultValue ?? "");
        const currentValue = isValueControlled ? (value ?? "") : internalValue;
        const hasValue = currentValue.length > 0;
        const isInvalid = ariaInvalid === true || ariaInvalid === "true";

        const inputRef = useRef<HTMLInputElement | null>(null);
        const setInputRef = useCallback(
            (node: HTMLInputElement | null) => {
                inputRef.current = node;
                if (typeof ref === "function") {
                    const cleanup = (ref as RefCallback<HTMLInputElement>)(node);
                    if (typeof cleanup === "function") {
                        return () => {
                            inputRef.current = null;
                            cleanup();
                        };
                    }
                } else if (ref && typeof ref === "object") {
                    (ref as { current: HTMLInputElement | null }).current = node;
                }
                return undefined;
            },
            [ref],
        );

        const handleChange: InputHTMLAttributes<HTMLInputElement>["onChange"] = (event) => {
            if (!isValueControlled) setInternalValue(event.currentTarget.value);
            onChange?.(event);
            onValueChange?.(event.currentTarget.value);
        };

        const handleClear = () => {
            if (disabled || readOnly) return;
            const input = inputRef.current;
            if (!isValueControlled) setInternalValue("");
            if (input) {
                // Reflect the cleared value on the element first so the
                // change event below reads "" from target/currentTarget,
                // exactly like a user deleting the text themselves.
                input.value = "";
                if (onChange) {
                    const event = {
                        target: input,
                        currentTarget: input,
                        type: "change",
                        bubbles: true,
                        cancelable: false,
                        defaultPrevented: false,
                        eventPhase: 2,
                        isTrusted: false,
                        timeStamp: Date.now(),
                        nativeEvent: new Event("input", { bubbles: true }),
                        preventDefault: () => undefined,
                        stopPropagation: () => undefined,
                        persist: () => undefined,
                        isDefaultPrevented: () => false,
                        isPropagationStopped: () => false,
                    } as unknown as ChangeEvent<HTMLInputElement>;
                    onChange(event);
                }
            }
            onValueChange?.("");
            onClear?.();
            // The clear button unmounts once the value is empty; keep focus
            // in the search field instead of dropping it to the page body.
            input?.focus();
        };

        return (
            <div
                className={searchBarVariants({ size, variant, className })}
                data-slot="search-bar"
                data-yakad-state="group"
                data-invalid={isInvalid ? "true" : undefined}
            >
                <span className={styles.searchIcon} aria-hidden="true">
                    {leadingIcon ?? (
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                            <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                            <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                    )}
                </span>
                <input
                    {...rest}
                    ref={setInputRef}
                    type="search"
                    value={currentValue}
                    disabled={disabled}
                    readOnly={readOnly}
                    placeholder={placeholder}
                    aria-label={rest["aria-label"] ?? label}
                    aria-invalid={isInvalid || undefined}
                    onChange={handleChange}
                    className={styles.searchInput}
                />
                {clearable && hasValue && !disabled && !readOnly && (
                    <button type="button" data-yakad-state="" className={styles.searchAction} aria-label={clearLabel} onClick={handleClear}>
                        <span aria-hidden="true">×</span>
                    </button>
                )}
                {trailingAction}
            </div>
        );
    },
);

SearchBar.displayName = "SearchBar";

export { SearchBar };
