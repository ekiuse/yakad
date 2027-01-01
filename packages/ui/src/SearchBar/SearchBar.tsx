"use client";

import {
    forwardRef,
    useCallback,
    useEffect,
    useId,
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

/**
 * @deprecated M3 search bars are always 56px tall. `"small"` (formerly
 * 48px) is accepted for compatibility and now maps to 56px, the same as
 * `"medium"`.
 */
export type SearchBarSize = "small" | "medium";
export type SearchBarVariant = "docked" | "fullScreen";

export interface SearchBarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue"> {
    value?: string;
    defaultValue?: string;
    /** @deprecated Always 56px; `"small"` now maps to 56px (see SearchBarSize). */
    size?: SearchBarSize;
    /**
     * `docked` (default) renders the bar in place. `fullScreen` opens an
     * expanding full-screen search view (back button, divider and
     * suggestions) when the field is focused.
     */
    variant?: SearchBarVariant;
    label?: string;
    leadingIcon?: ReactNode;
    trailingAction?: ReactNode;
    clearable?: boolean;
    clearLabel?: string;
    onValueChange?: (value: string) => void;
    onClear?: () => void;
    /**
     * Suggestions for the full-screen search view: either an array of
     * strings (rendered as selectable suggestion rows) or arbitrary
     * content. `children` takes precedence when both are set.
     */
    suggestions?: ReactNode;
    /** Custom full-screen search-view content (e.g. a suggestions list). */
    children?: ReactNode;
    /** Controlled open state of the full-screen search view. */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Called when the search view's back button is pressed. */
    onBack?: () => void;
    backLabel?: string;
    /** Called with the chosen string suggestion. */
    onSuggestionSelect?: (suggestion: string) => void;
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
            suggestions,
            children,
            open: openProp,
            defaultOpen = false,
            onOpenChange,
            onBack,
            backLabel = "Back",
            onSuggestionSelect,
            onChange,
            onFocus,
            onKeyDown,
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

        const isFullScreen = variant === "fullScreen";
        const [internalOpen, setInternalOpen] = useState(defaultOpen);
        const isOpen = isFullScreen && (openProp ?? internalOpen);
        const generatedId = useId();
        const suggestionsId = `${generatedId}-suggestions`;
        const hasSuggestions =
            (children !== undefined && children !== null && children !== false) ||
            (suggestions !== undefined && suggestions !== null && suggestions !== false);

        const requestOpen = useCallback(
            (nextOpen: boolean) => {
                if (openProp === undefined) setInternalOpen(nextOpen);
                onOpenChange?.(nextOpen);
            },
            [openProp, onOpenChange],
        );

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

        // Reflect a programmatic value on the element first so the change
        // event reads it from target/currentTarget, exactly like a user
        // typing or deleting the text themselves.
        const fireChange = (nextValue: string) => {
            const input = inputRef.current;
            if (!input || !onChange) return;
            input.value = nextValue;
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
        };

        const handleClear = () => {
            if (disabled || readOnly) return;
            const input = inputRef.current;
            if (!isValueControlled) setInternalValue("");
            fireChange("");
            onValueChange?.("");
            onClear?.();
            // The clear button unmounts once the value is empty; keep focus
            // in the search field instead of dropping it to the page body.
            input?.focus();
        };

        const handleBack = () => {
            requestOpen(false);
            onBack?.();
            inputRef.current?.blur();
        };

        const handleSuggestionSelect = (suggestion: string) => {
            if (disabled || readOnly) return;
            if (!isValueControlled) setInternalValue(suggestion);
            fireChange(suggestion);
            onValueChange?.(suggestion);
            onSuggestionSelect?.(suggestion);
            requestOpen(false);
            inputRef.current?.focus();
        };

        // While the search view is open it owns the screen: keep focus in
        // the field, lock body scroll, and let Escape dismiss it from
        // anywhere inside the view (including the suggestions list).
        useEffect(() => {
            if (!isOpen) return undefined;
            if (document.activeElement !== inputRef.current) {
                inputRef.current?.focus();
            }
            const previousOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            const handleEscape = (event: KeyboardEvent) => {
                if (event.key === "Escape") {
                    requestOpen(false);
                    inputRef.current?.blur();
                }
            };
            document.addEventListener("keydown", handleEscape);
            return () => {
                document.body.style.overflow = previousOverflow;
                document.removeEventListener("keydown", handleEscape);
            };
        }, [isOpen, requestOpen]);

        const isStringSuggestions =
            children === undefined &&
            Array.isArray(suggestions) &&
            suggestions.every((item) => typeof item === "string");
        const suggestionContent =
            children ??
            (isStringSuggestions
                ? (suggestions as string[]).map((suggestion, index) => (
                      <button
                          key={`${suggestion}-${index}`}
                          type="button"
                          role="option"
                          aria-selected={suggestion === currentValue}
                          data-yakad-state=""
                          className={styles.searchSuggestion}
                          onClick={() => handleSuggestionSelect(suggestion)}
                      >
                          <span className={styles.searchSuggestionIcon} aria-hidden="true">
                              <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                                  <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                                  <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              </svg>
                          </span>
                          <span>{suggestion}</span>
                      </button>
                  ))
                : suggestions);

        const bar = (
            <div
                className={searchBarVariants({ size, variant, className })}
                data-slot="search-bar"
                data-open={isOpen ? "true" : undefined}
                data-yakad-state="group"
                data-invalid={isInvalid ? "true" : undefined}
            >
                {isOpen ? (
                    <button
                        type="button"
                        data-yakad-state=""
                        className={styles.searchAction}
                        aria-label={backLabel}
                        onClick={handleBack}
                    >
                        <span className={styles.searchBackIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                                <path d="M20 12H5m6-6-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </span>
                    </button>
                ) : (
                    <span className={styles.searchIcon} aria-hidden="true">
                        {leadingIcon ?? (
                            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                                <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                                <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                        )}
                    </span>
                )}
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
                    aria-expanded={isFullScreen ? isOpen : undefined}
                    aria-controls={isFullScreen && hasSuggestions ? suggestionsId : undefined}
                    onChange={handleChange}
                    onFocus={(event) => {
                        onFocus?.(event);
                        if (isFullScreen && !disabled && !readOnly) requestOpen(true);
                    }}
                    onKeyDown={onKeyDown}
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

        if (!isFullScreen) return bar;

        // The same bar element moves into the overlay, so the input (and
        // its focus/value) survives opening and closing the search view.
        return (
            <div
                className={isOpen ? styles.searchView : styles.searchFullScreenWrap}
                data-slot={isOpen ? "search-view" : undefined}
                data-open={isOpen ? "true" : undefined}
                role={isOpen ? "dialog" : undefined}
                aria-modal={isOpen ? true : undefined}
                aria-label={isOpen ? label : undefined}
                onKeyDown={(event) => {
                    if (!isOpen || event.key !== "Tab") return;
                    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
                        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
                    );
                    if (focusable.length === 0) return;
                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last?.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first?.focus();
                    }
                }}
            >
                {bar}
                {isOpen && (
                    <>
                        <div className={styles.searchDivider} role="separator" />
                        {hasSuggestions && (
                            <div
                                id={suggestionsId}
                                className={styles.searchSuggestions}
                                role={isStringSuggestions ? "listbox" : undefined}
                                aria-label={label}
                            >
                                {suggestionContent}
                            </div>
                        )}
                    </>
                )}
            </div>
        );
    },
);

SearchBar.displayName = "SearchBar";

export { SearchBar };
