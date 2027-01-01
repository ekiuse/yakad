"use client";

import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from "react";
import styles from "../FormControls.module.css";

export interface AutocompleteOption {
    value: string;
    label: string;
    disabled?: boolean;
}

/** M3 text-field variant for the input, as on `TextField`. */
export type AutocompleteFieldVariant = "filled" | "outlined";

export interface AutocompleteProps {
    id?: string;
    name?: string;
    /**
     * Outlined (default, preserving the previous outlined input, now with
     * the spec transparent container) or filled (surface-container-highest
     * with a bottom indicator).
     */
    variant?: AutocompleteFieldVariant;
    /** Floating label rendered inside the field. */
    label?: ReactNode;
    /** Shown under the field; replaced by `errorText` while in error. */
    supportingText?: ReactNode;
    /** Error message shown in place of `supportingText` while in error. */
    errorText?: ReactNode;
    leadingIcon?: ReactNode;
    /** Trailing slot; defaults to a dropdown chevron, `null` hides it. */
    trailingIcon?: ReactNode;
    ariaLabel?: string;
    options: AutocompleteOption[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string | undefined, option?: AutocompleteOption) => void;
    inputValue?: string;
    defaultInputValue?: string;
    onInputValueChange?: (value: string) => void;
    filterOptions?: (option: AutocompleteOption, query: string) => boolean;
    placeholder?: string;
    emptyMessage?: ReactNode;
    requiredMessage?: string;
    loading?: boolean;
    disabled?: boolean;
    required?: boolean;
    error?: boolean;
    "aria-invalid"?: boolean | "true" | "false";
    "aria-describedby"?: string;
    "aria-labelledby"?: string;
    className?: string;
}

const defaultFilter = (option: AutocompleteOption, query: string) =>
    option.label.toLocaleLowerCase().includes(query.toLocaleLowerCase());

const Autocomplete = (props: AutocompleteProps) => {
    const {
        id,
        name,
        variant = "outlined",
        label,
        supportingText,
        errorText,
        leadingIcon,
        trailingIcon,
        ariaLabel = "Choose an option",
        options,
        value,
        defaultValue,
        onValueChange,
        inputValue,
        defaultInputValue,
        onInputValueChange,
        filterOptions = defaultFilter,
        placeholder = "Search options",
        emptyMessage = "No results found",
        requiredMessage = "Choose an option from the list.",
        loading = false,
        disabled = false,
        required = false,
        error = false,
        "aria-invalid": ariaInvalid,
        "aria-describedby": ariaDescribedBy,
        "aria-labelledby": ariaLabelledBy,
        className,
    } = props;

    // Controlled detection must not rely on `value !== undefined`: a parent
    // that controls the value clears the selection by passing `undefined`.
    // Once the `value` (or `inputValue`) prop has been provided at all, the
    // component stays controlled for that prop, so a stale internal value
    // can never resurface after the parent clears it.
    const [wasValueControlled, setWasValueControlled] = useState(false);
    if ("value" in props && !wasValueControlled) setWasValueControlled(true);
    const isValueControlled = wasValueControlled || "value" in props;

    const [wasInputControlled, setWasInputControlled] = useState(false);
    if ("inputValue" in props && !wasInputControlled) setWasInputControlled(true);
    const isInputControlled = wasInputControlled || "inputValue" in props;

    const generatedId = useId();
    const controlId = id ?? generatedId;
    const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
    const rawSelectedValue = isValueControlled ? value : internalValue;
    const rawSelectedOption = options.find((option) => option.value === rawSelectedValue);
    const rawSelectedLabel = rawSelectedOption?.label;

    const [internalInput, setInternalInput] = useState(
        defaultInputValue ?? rawSelectedLabel ?? "",
    );
    const query = isInputControlled ? (inputValue ?? "") : internalInput;

    // The selection the user has edited away from. While the text no longer
    // matches that option's label the selection is stale: it must not be
    // reported as selected or submitted through the hidden input, even if a
    // controlled parent has not (yet) applied the `onValueChange(undefined)`
    // notification. Editing the text back to the exact label restores it.
    const [invalidatedValue, setInvalidatedValue] = useState<string | undefined>(undefined);
    const isSelectionStale =
        rawSelectedValue !== undefined &&
        invalidatedValue === rawSelectedValue &&
        query !== rawSelectedLabel;
    const selectedValue = isSelectionStale ? undefined : rawSelectedValue;

    const [open, setOpen] = useState(false);
    // Filtering only applies once the user actually types. Opening the list
    // (focus, click, arrow keys) with a selected label in the input shows
    // every option instead of filtering by that label.
    const [isFiltering, setIsFiltering] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const listboxId = `${controlId}-listbox`;
    const inputRef = useRef<HTMLInputElement>(null);
    const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";
    const accessibleLabel = typeof label === "string" || typeof label === "number" ? String(label) : ariaLabel;
    const supportingContent = invalid && errorText !== undefined ? errorText : supportingText;
    const hasSupportingText =
        supportingContent !== undefined &&
        supportingContent !== null &&
        supportingContent !== false;
    const supportingTextId = `${controlId}-supporting-text`;
    const describedBy =
        [ariaDescribedBy, hasSupportingText ? supportingTextId : undefined]
            .filter(Boolean)
            .join(" ") || undefined;

    // A new raw value (parent applied a change, or an option was chosen)
    // supersedes any earlier invalidation.
    const previousRawValueRef = useRef(rawSelectedValue);
    useEffect(() => {
        if (previousRawValueRef.current !== rawSelectedValue) {
            previousRawValueRef.current = rawSelectedValue;
            setInvalidatedValue(undefined);
        }
    }, [rawSelectedValue]);

    // Keep the displayed text in sync with externally changed selections:
    // a new selection shows its label, and a cleared selection removes its
    // label instead of leaving it behind. While the user is typing in the
    // open list the sync is deferred until it closes, so their text is
    // never overwritten mid-edit.
    const previousSelectedLabelRef = useRef(rawSelectedLabel);
    const inputDirtyRef = useRef(false);
    useEffect(() => {
        if (isInputControlled || (open && inputDirtyRef.current)) return;
        const previousLabel = previousSelectedLabelRef.current;
        previousSelectedLabelRef.current = rawSelectedLabel;
        if (rawSelectedLabel !== undefined && rawSelectedLabel !== previousLabel) {
            setInternalInput(rawSelectedLabel);
        } else if (
            rawSelectedLabel === undefined &&
            previousLabel !== undefined &&
            !inputDirtyRef.current &&
            internalInput === previousLabel
        ) {
            setInternalInput("");
        }
        inputDirtyRef.current = false;
    }, [rawSelectedLabel, internalInput, isInputControlled, open]);

    useEffect(() => {
        inputRef.current?.setCustomValidity(
            required && !selectedValue && query ? requiredMessage : "",
        );
    }, [required, requiredMessage, selectedValue, query]);

    const filteredOptions = useMemo(
        () => (isFiltering ? options.filter((option) => filterOptions(option, query)) : options),
        [options, query, filterOptions, isFiltering],
    );

    const updateQuery = (nextQuery: string) => {
        if (!isInputControlled) setInternalInput(nextQuery);
        onInputValueChange?.(nextQuery);
        inputDirtyRef.current = true;
        setIsFiltering(true);
        setActiveIndex(-1);
        setOpen(true);

        const stillMatchesSelection =
            rawSelectedValue !== undefined && nextQuery === rawSelectedLabel;
        if (rawSelectedValue !== undefined) {
            if (stillMatchesSelection) {
                setInvalidatedValue(undefined);
            } else {
                // The text no longer represents the selected option, so the
                // selection is cleared rather than submitted stale.
                if (!isValueControlled) setInternalValue(undefined);
                if (invalidatedValue !== rawSelectedValue) onValueChange?.(undefined);
                setInvalidatedValue(rawSelectedValue);
            }
        }
        inputRef.current?.setCustomValidity(
            required && nextQuery && !stillMatchesSelection ? requiredMessage : "",
        );
    };

    const chooseOption = (option: AutocompleteOption) => {
        if (option.disabled) return;
        if (!isValueControlled) setInternalValue(option.value);
        if (!isInputControlled) setInternalInput(option.label);
        setInvalidatedValue(undefined);
        inputDirtyRef.current = false;
        setIsFiltering(false);
        onValueChange?.(option.value, option);
        onInputValueChange?.(option.label);
        inputRef.current?.setCustomValidity("");
        setOpen(false);
        setActiveIndex(-1);
    };

    // Opening shows every option when the input holds the selected label
    // (or is empty); a query the user typed earlier keeps filtering.
    const filteringOnOpen = query.length > 0 && query !== rawSelectedLabel;
    const openList = () => {
        setIsFiltering(filteringOnOpen);
        setActiveIndex(-1);
        setOpen(true);
    };

    const findEnabledIndex = (list: AutocompleteOption[], start: number, direction: 1 | -1) => {
        if (list.length === 0) return -1;
        for (let step = 0; step < list.length; step += 1) {
            const index = (start + direction * step + list.length) % list.length;
            if (!list[index]?.disabled) return index;
        }
        return -1;
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const direction = event.key === "ArrowDown" ? 1 : -1;
            // When opening via the keyboard, navigate the list that is about
            // to be shown, which may be unfiltered even if a previous
            // session left filtering on.
            const list = open
                ? filteredOptions
                : filteringOnOpen
                  ? options.filter((option) => filterOptions(option, query))
                  : options;
            if (!open) {
                setIsFiltering(filteringOnOpen);
                setOpen(true);
            }
            setActiveIndex((index) =>
                findEnabledIndex(
                    list,
                    index < 0 ? (direction === 1 ? 0 : list.length - 1) : index + direction,
                    direction,
                ),
            );
        } else if (event.key === "Enter" && open && activeIndex >= 0) {
            event.preventDefault();
            const option = filteredOptions[activeIndex];
            if (option) chooseOption(option);
        } else if (event.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
        }
    };

    return (
        <div
            className={[styles.autocomplete, className].filter(Boolean).join(" ")}
            data-slot="autocomplete"
            data-invalid={invalid ? "true" : undefined}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setOpen(false);
                    setActiveIndex(-1);
                }
            }}
        >
            <div
                className={[
                    styles.textFieldControl,
                    styles.autocompleteControl,
                    variant === "filled"
                        ? styles.textFieldFilled
                        : styles.textFieldOutlined,
                ].join(" ")}
                data-has-label={label ? "true" : undefined}
                data-open={open ? "true" : undefined}
                data-disabled={disabled ? "true" : undefined}
            >
                {leadingIcon && (
                    <span className={styles.fieldLeadingIcon} aria-hidden="true">
                        {leadingIcon}
                    </span>
                )}
                <div className={styles.fieldInputContainer}>
                    <input
                        id={controlId}
                        ref={inputRef}
                        data-yakad-state=""
                        className={styles.autocompleteInput}
                        role="combobox"
                        aria-autocomplete="list"
                        aria-label={accessibleLabel}
                        aria-expanded={open}
                        aria-controls={listboxId}
                        aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
                        aria-invalid={invalid || undefined}
                        aria-describedby={describedBy}
                        aria-errormessage={invalid && hasSupportingText ? supportingTextId : undefined}
                        aria-labelledby={ariaLabelledBy}
                        aria-required={required || undefined}
                        autoComplete="off"
                        placeholder={placeholder}
                        value={query}
                        disabled={disabled}
                        required={required}
                        onFocus={openList}
                        onClick={() => {
                            if (!open) openList();
                        }}
                        onChange={(event) => updateQuery(event.currentTarget.value)}
                        onKeyDown={handleKeyDown}
                    />
                    {label && (
                        <label className={styles.fieldLabel} htmlFor={controlId}>
                            {label}
                            {required && <span aria-hidden="true"> *</span>}
                        </label>
                    )}
                </div>
                {trailingIcon !== null && (
                    <span className={styles.fieldTrailingIcon} aria-hidden="true">
                        {trailingIcon ?? (
                            <span className={styles.autocompleteChevron}>
                                <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                                    <path d="m7 10 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                        )}
                    </span>
                )}
                {open && (
                    <div id={listboxId} role="listbox" aria-label={accessibleLabel} className={styles.autocompleteList}>
                        {loading ? (
                            <div className={styles.autocompleteEmpty} role="status">Loading…</div>
                        ) : filteredOptions.length > 0 ? (
                            filteredOptions.map((option, index) => (
                                <button
                                    key={option.value}
                                    id={`${listboxId}-option-${index}`}
                                    type="button"
                                    role="option"
                                    tabIndex={-1}
                                    aria-selected={option.value === selectedValue}
                                    disabled={option.disabled}
                                    data-active={index === activeIndex ? "true" : "false"}
                                    data-yakad-state=""
                                    className={styles.autocompleteOption}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => chooseOption(option)}
                                >
                                    <span className={styles.fieldCheckSlot} aria-hidden="true">
                                        {option.value === selectedValue && (
                                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                                                <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        )}
                                    </span>
                                    <span>{option.label}</span>
                                </button>
                            ))
                        ) : (
                            <div className={styles.autocompleteEmpty}>{emptyMessage}</div>
                        )}
                    </div>
                )}
            </div>
            {name && <input type="hidden" name={name} value={selectedValue ?? ""} disabled={disabled} />}
            {hasSupportingText && (
                <div
                    id={supportingTextId}
                    className={styles.fieldSupporting}
                    data-error={invalid ? "true" : undefined}
                    aria-live={invalid ? "polite" : undefined}
                >
                    {supportingContent}
                </div>
            )}
        </div>
    );
};

Autocomplete.displayName = "Autocomplete";

export { Autocomplete };
