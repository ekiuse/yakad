"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import styles from "../FormControls.module.css";
import { parseTime, formatTimeValue } from "./time-utils";

export type TimePickerFormat = "12h" | "24h";
export type TimePickerMode = "dial" | "input";

export interface TimePickerProps {
    id?: string;
    name?: string;
    label?: ReactNode;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    format?: TimePickerFormat;
    mode?: TimePickerMode;
    locale?: string;
    minuteStep?: number;
    disabled?: boolean;
    required?: boolean;
    error?: boolean | string;
    "aria-invalid"?: boolean | "true" | "false";
    "aria-describedby"?: string;
    "aria-labelledby"?: string;
    supportingText?: ReactNode;
    placeholder?: string;
    hourLabel?: string;
    minuteLabel?: string;
    periodLabel?: string;
    amLabel?: string;
    pmLabel?: string;
    cancelLabel?: string;
    confirmLabel?: string;
    /** Supporting label above the headline in the popover (M3 "Select time"). */
    selectTimeLabel?: string;
    className?: string;
}

/**
 * Resolve a text draft for an hour/minute field. An empty or non-numeric
 * draft keeps the previous value (clearing the field must not instantly
 * become 0); a numeric draft is truncated and clamped into range.
 */
const resolveDraft = (draft: string, fallback: number, min: number, max: number): number => {
    if (draft.trim() === "") return fallback;
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, Math.trunc(parsed)));
};

/**
 * M3 AM/PM selector: a vertical segmented control (not a native select).
 * Radiogroup pattern: one tab stop, arrows move focus and selection.
 */
const PeriodSegmented = (props: {
    period: "AM" | "PM";
    onPeriodChange: (period: "AM" | "PM") => void;
    amLabel: string;
    pmLabel: string;
    ariaLabel?: string;
    ariaLabelledBy?: string;
}) => {
    const { period, onPeriodChange, amLabel, pmLabel, ariaLabel, ariaLabelledBy } = props;
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? "AM"
            : event.key === "End" ? "PM"
                : period === "AM" ? "PM" : "AM";
        onPeriodChange(next);
        event.currentTarget
            .closest("[data-period-group]")
            ?.querySelector<HTMLButtonElement>(`[data-period="${next}"]`)
            ?.focus();
    };
    return (
        <div
            className={styles.timePeriodSegmented}
            role="radiogroup"
            data-period-group=""
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
        >
            {(["AM", "PM"] as const).map((option) => (
                <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={period === option}
                    tabIndex={period === option ? 0 : -1}
                    data-yakad-state=""
                    data-period={option}
                    data-selected={period === option ? "true" : "false"}
                    className={styles.timePeriodButton}
                    onClick={() => onPeriodChange(option)}
                    onKeyDown={handleKeyDown}
                >
                    {option === "AM" ? amLabel : pmLabel}
                </button>
            ))}
        </div>
    );
};

const TimePicker = (props: TimePickerProps) => {
    const {
        id,
        name,
        label,
        value,
        defaultValue,
        onValueChange,
        format = "24h",
        mode = "dial",
        locale = "en",
        minuteStep = 1,
        disabled = false,
        required = false,
        error = false,
        "aria-invalid": ariaInvalid,
        "aria-describedby": ariaDescribedBy,
        "aria-labelledby": ariaLabelledBy,
        supportingText,
        placeholder = "Select time",
        hourLabel = "Hour",
        minuteLabel = "Minute",
        periodLabel = "Period",
        amLabel = "AM",
        pmLabel = "PM",
        cancelLabel = "Cancel",
        confirmLabel = "OK",
        selectTimeLabel = "Select time",
        className,
    } = props;
    // Controlled iff the caller passed `value` at all, so a controlled
    // picker can be cleared by passing `value={undefined}` instead of
    // falling back to stale internal state.
    const isControlled = "value" in props;
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const labelId = `${controlId}-label`;
    const valueId = `${controlId}-value`;
    const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
    const currentValue = isControlled ? value : internalValue;
    const initialTime = parseTime(currentValue) ?? { hours: 9, minutes: 0 };
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<"hours" | "minutes">("hours");
    const [hours, setHours] = useState(format === "12h" ? (initialTime.hours % 12 || 12) : initialTime.hours);
    const [minutes, setMinutes] = useState(initialTime.minutes);
    const [period, setPeriod] = useState<"AM" | "PM">(initialTime.hours >= 12 ? "PM" : "AM");
    // Text drafts for input mode: clearing a field leaves an empty draft
    // that is only resolved (or reverted) on blur / confirm.
    const [hourDraft, setHourDraft] = useState(String(format === "12h" ? (initialTime.hours % 12 || 12) : initialTime.hours));
    const [minuteDraft, setMinuteDraft] = useState(String(initialTime.minutes));
    const dialRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    // Set when picking an hour advances to the minute dial, so focus moves
    // with the view instead of being dropped when the hour item unmounts.
    const focusDialRef = useRef(false);
    const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";
    const errorText = typeof error === "string" ? error : undefined;
    const supportingTextId = `${controlId}-supporting-text`;
    const normalizedMinuteStep = Number.isFinite(minuteStep) ? Math.min(60, Math.max(1, Math.floor(minuteStep))) : 1;
    const hourMin = format === "12h" ? 1 : 0;
    const hourMax = format === "12h" ? 12 : 23;

    useEffect(() => {
        const parsed = parseTime(currentValue);
        if (parsed) {
            const displayHours = format === "12h" ? (parsed.hours % 12 || 12) : parsed.hours;
            setHours(displayHours);
            setMinutes(parsed.minutes);
            setPeriod(parsed.hours >= 12 ? "PM" : "AM");
            setHourDraft(String(displayHours));
            setMinuteDraft(String(parsed.minutes));
        }
    }, [currentValue, format]);

    const displayValue = (() => {
        const parsed = parseTime(currentValue);
        if (!parsed) return undefined;
        return new Intl.DateTimeFormat(locale, {
            hour: "numeric",
            minute: "2-digit",
            hour12: format === "12h",
        }).format(new Date(2000, 0, 1, parsed.hours, parsed.minutes));
    })();

    const openPicker = (nextOpen: boolean) => {
        if (nextOpen) {
            const parsed = parseTime(currentValue) ?? { hours: 9, minutes: 0 };
            const displayHours = format === "12h" ? (parsed.hours % 12 || 12) : parsed.hours;
            setHours(displayHours);
            setMinutes(parsed.minutes);
            setPeriod(parsed.hours >= 12 ? "PM" : "AM");
            setHourDraft(String(displayHours));
            setMinuteDraft(String(parsed.minutes));
            setView("hours");
        }
        setOpen(nextOpen);
    };

    const dialHours = format === "12h"
        ? Array.from({ length: 12 }, (_, index) => index + 1)
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0];
    const dialMinuteStep = normalizedMinuteStep >= 5 && 60 % normalizedMinuteStep === 0
        ? normalizedMinuteStep
        : 5;
    const baseDialMinutes = Array.from({ length: 60 / dialMinuteStep }, (_, index) => index * dialMinuteStep);
    // A value that is not on a dial mark (e.g. 09:07 with minuteStep=1)
    // gets its own exact item at its true angle, so the dial always shows
    // a selected/checked state for the current minute instead of none.
    const dialMinutes = baseDialMinutes.includes(minutes)
        ? baseDialMinutes
        : [...baseDialMinutes, minutes].sort((a, b) => a - b);
    const activeDialValue = view === "hours" ? hours : minutes;
    const activeDialAngle = view === "hours"
        ? (hours % 12) * 30
        : minutes * 6;

    const focusDialValue = (dialValue: number) => {
        dialRef.current
            ?.querySelector<HTMLButtonElement>(`[data-dial-value="${dialValue}"]`)
            ?.focus();
    };

    useEffect(() => {
        if (!open || view !== "minutes" || !focusDialRef.current) return;
        focusDialRef.current = false;
        focusDialValue(minutes);
        // focusDialValue reads the DOM only; `minutes` is the focus target.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, view, minutes]);

    const selectDialHour = (nextHour: number) => {
        setHours(nextHour);
        focusDialRef.current = true;
        setView("minutes");
    };

    const selectDialMinute = (nextMinute: number) => {
        setMinutes(nextMinute);
    };

    // Radiogroup keyboard pattern: arrows move focus and selection together
    // (wrapping), Home/End jump to the ends. Arrowing through hours does
    // not advance to minutes; Enter/Space/click on an hour does. Right/Down
    // move clockwise around the dial, Left/Up counter-clockwise.
    const handleDialKeyDown = (event: KeyboardEvent<HTMLButtonElement>, dialValue: number) => {
        const values = view === "hours" ? dialHours : dialMinutes;
        const index = values.indexOf(dialValue);
        let nextIndex: number | undefined;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % values.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + values.length) % values.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = values.length - 1;
        if (nextIndex === undefined) return;
        event.preventDefault();
        const nextValue = values[nextIndex];
        if (view === "hours") setHours(nextValue);
        else setMinutes(nextValue);
        focusDialValue(nextValue);
    };

    const commitHourDraft = () => {
        const resolved = resolveDraft(hourDraft, hours, hourMin, hourMax);
        setHours(resolved);
        setHourDraft(String(resolved));
    };

    const commitMinuteDraft = () => {
        const resolved = resolveDraft(minuteDraft, minutes, 0, 59);
        setMinutes(resolved);
        setMinuteDraft(String(resolved));
    };

    const commit = () => {
        // In input mode the drafts are the source of truth at confirm time
        // (an empty draft resolves to the previous value, never 0).
        const draftHours = mode === "input" ? resolveDraft(hourDraft, hours, hourMin, hourMax) : hours;
        const draftMinutes = mode === "input" ? resolveDraft(minuteDraft, minutes, 0, 59) : minutes;
        let nextHours = Math.min(hourMax, Math.max(hourMin, draftHours));
        if (format === "12h") {
            nextHours = (nextHours % 12) + (period === "PM" ? 12 : 0);
        }
        let nextMinutes = Math.max(0, Math.round(draftMinutes / normalizedMinuteStep) * normalizedMinuteStep);
        if (nextMinutes >= 60) {
            nextHours = (nextHours + 1) % 24;
            nextMinutes = 0;
        }
        const nextValue = formatTimeValue(nextHours, nextMinutes);
        const displayHours = format === "12h" ? (nextHours % 12 || 12) : nextHours;
        setHours(displayHours);
        setMinutes(nextMinutes);
        setPeriod(nextHours >= 12 ? "PM" : "AM");
        setHourDraft(String(displayHours));
        setMinuteDraft(String(nextMinutes));
        if (!isControlled) setInternalValue(nextValue);
        onValueChange?.(nextValue);
        setOpen(false);
    };

    const displayHour = format === "12h" ? hours : String(hours).padStart(2, "0");
    const displayMinute = String(minutes).padStart(2, "0");

    return (
        <div className={[styles.timePicker, className].filter(Boolean).join(" ")} data-slot="time-picker">
            {label && <label id={labelId} className={styles.timePickerLabel} htmlFor={controlId}>{label}{required ? " *" : ""}</label>}
            <div className={styles.pickerControl}>
            <PopoverPrimitive.Root open={open} onOpenChange={openPicker}>
                <PopoverPrimitive.Trigger asChild>
                    <button
                        ref={triggerRef}
                        id={controlId}
                        type="button"
                        disabled={disabled}
                        aria-haspopup="dialog"
                        aria-expanded={open}
                        aria-invalid={invalid || undefined}
                        aria-required={required || undefined}
                        aria-describedby={[ariaDescribedBy, (supportingText || errorText) ? supportingTextId : undefined].filter(Boolean).join(" ") || undefined}
                        aria-labelledby={[ariaLabelledBy, label ? labelId : undefined, valueId].filter(Boolean).join(" ")}
                        data-slot="time-picker-trigger"
                        data-yakad-state=""
                        className={styles.timeTrigger}
                    >
                        <span id={valueId}>{displayValue ?? placeholder}</span>
                        <span aria-hidden="true">◷</span>
                    </button>
                </PopoverPrimitive.Trigger>
                <PopoverPrimitive.Portal>
                    <PopoverPrimitive.Content className={styles.timeContent} sideOffset={6} align="start" role="dialog" aria-label={typeof label === "string" ? label : "Choose time"}>
                        <span className={styles.timeSupportingLabel}>{selectTimeLabel}</span>
                        {mode === "dial" ? (
                            <div className={styles.timeDialPicker}>
                                <div className={styles.timeDialHeader} role="group" aria-label={`${hourLabel} / ${minuteLabel}`}>
                                    <button type="button" data-yakad-state="" className={styles.timeDialValue} data-active={view === "hours" ? "true" : "false"} onClick={() => setView("hours")} aria-pressed={view === "hours"} aria-label={`${hourLabel} ${displayHour}${format === "12h" ? ` ${period === "PM" ? pmLabel : amLabel}` : ""}`}>
                                        {displayHour}
                                    </button>
                                    <span aria-hidden="true">:</span>
                                    <button type="button" data-yakad-state="" className={styles.timeDialValue} data-active={view === "minutes" ? "true" : "false"} onClick={() => setView("minutes")} aria-pressed={view === "minutes"} aria-label={`${minuteLabel} ${displayMinute}`}>
                                        {displayMinute}
                                    </button>
                                    {format === "12h" && (
                                        <PeriodSegmented
                                            period={period}
                                            onPeriodChange={setPeriod}
                                            amLabel={amLabel}
                                            pmLabel={pmLabel}
                                            ariaLabel={periodLabel}
                                        />
                                    )}
                                </div>
                                <div ref={dialRef} className={styles.timeDial} role="radiogroup" aria-label={view === "hours" ? hourLabel : minuteLabel}>
                                    <span
                                        className={styles.timeDialHand}
                                        aria-hidden="true"
                                        style={{
                                            transform: `rotate(${180 - activeDialAngle}deg)`,
                                            blockSize: view === "hours" && format === "24h" && (hours === 0 || hours > 12) ? "58px" : "96px",
                                        }}
                                    />
                                    <span className={styles.timeDialCenter} aria-hidden="true" />
                                    {(view === "hours" ? dialHours : dialMinutes).map((dialValue) => {
                                        const angle = view === "hours" ? (dialValue % 12) * 30 : dialValue * 6;
                                        const inner = view === "hours" && format === "24h" && (dialValue === 0 || dialValue > 12);
                                        const isSelected = dialValue === activeDialValue;
                                        return (
                                            <button
                                                key={dialValue}
                                                type="button"
                                                role="radio"
                                                aria-checked={isSelected}
                                                tabIndex={isSelected ? 0 : -1}
                                                data-yakad-state=""
                                                data-dial-value={dialValue}
                                                className={styles.timeDialItem}
                                                data-selected={isSelected ? "true" : "false"}
                                                data-inner={inner ? "true" : "false"}
                                                aria-label={view === "hours" ? `${hourLabel} ${dialValue}` : `${minuteLabel} ${String(dialValue).padStart(2, "0")}`}
                                                style={{
                                                    transform: `rotate(${angle}deg) translateY(-${inner ? 58 : 96}px) rotate(${-angle}deg)`,
                                                    // An exact off-mark minute (e.g. 07 between
                                                    // 05 and 10) sits above its neighbours.
                                                    zIndex: isSelected ? 3 : undefined,
                                                }}
                                                onKeyDown={(event) => handleDialKeyDown(event, dialValue)}
                                                onClick={() => view === "hours" ? selectDialHour(dialValue) : selectDialMinute(dialValue)}
                                            >
                                                {view === "hours" ? (format === "24h" ? String(dialValue).padStart(2, "0") : dialValue) : String(dialValue).padStart(2, "0")}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className={styles.timeFields}>
                                <div className={styles.timeUnit}>
                                    <label htmlFor={`${controlId}-hour`}>{hourLabel}</label>
                                    <input
                                        id={`${controlId}-hour`}
                                        className={styles.timeInput}
                                        type="number"
                                        inputMode="numeric"
                                        min={hourMin}
                                        max={hourMax}
                                        value={hourDraft}
                                        onChange={(event) => setHourDraft(event.currentTarget.value)}
                                        onBlur={commitHourDraft}
                                    />
                                </div>
                                <span className={styles.timeSeparator} aria-hidden="true">:</span>
                                <div className={styles.timeUnit}>
                                    <label htmlFor={`${controlId}-minute`}>{minuteLabel}</label>
                                    <input
                                        id={`${controlId}-minute`}
                                        className={styles.timeInput}
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        max={59}
                                        step={normalizedMinuteStep}
                                        value={minuteDraft}
                                        onChange={(event) => setMinuteDraft(event.currentTarget.value)}
                                        onBlur={commitMinuteDraft}
                                    />
                                </div>
                                {format === "12h" && (
                                    <div className={styles.timeUnit}>
                                        <span id={`${controlId}-period-label`}>{periodLabel}</span>
                                        <PeriodSegmented
                                            period={period}
                                            onPeriodChange={setPeriod}
                                            amLabel={amLabel}
                                            pmLabel={pmLabel}
                                            ariaLabelledBy={`${controlId}-period-label`}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                        <div className={styles.timeActions}>
                            <button type="button" data-yakad-state="" className={styles.timeAction} onClick={() => setOpen(false)}>{cancelLabel}</button>
                            <button type="button" data-yakad-state="" className={styles.timeAction} onClick={commit}>{confirmLabel}</button>
                        </div>
                    </PopoverPrimitive.Content>
                </PopoverPrimitive.Portal>
            </PopoverPrimitive.Root>
            {(name || required) && (
                // A real (visually hidden) time input, not type="hidden":
                // hidden inputs are barred from constraint validation, so
                // `required` would never block an empty submit. This one
                // carries the HH:MM value for form submission and native
                // validation, stays out of the Tab order and the a11y tree,
                // and hands focus to the trigger when validation fails.
                <input
                    type="time"
                    className={styles.pickerNativeInput}
                    name={name}
                    value={parseTime(currentValue) ? currentValue : ""}
                    required={required}
                    disabled={disabled}
                    tabIndex={-1}
                    aria-hidden="true"
                    autoComplete="off"
                    onChange={() => {}}
                    onInvalid={() => triggerRef.current?.focus()}
                />
            )}
            </div>
            {(supportingText || errorText) && (
                <span id={supportingTextId} className={[styles.dateSupporting, invalid ? styles.dateError : undefined].filter(Boolean).join(" ")}>
                    {errorText ?? supportingText}
                </span>
            )}
        </div>
    );
};

TimePicker.displayName = "TimePicker";

export { TimePicker };
