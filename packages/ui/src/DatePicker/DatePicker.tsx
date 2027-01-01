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
import * as PopoverPrimitive from "@radix-ui/react-popover";
import styles from "../FormControls.module.css";
import {
    addCalendarMonths,
    addDays,
    calendarForLocale,
    calendarMonthDelta,
    calendarMonthLength,
    isSameCalendarMonth,
    localeWeekStartsOn,
    parseIsoDate,
    shiftCalendarMonthStart,
    startOfCalendarMonth,
    toIsoDate,
} from "./date-utils";

export type DatePickerWeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DatePickerProps {
    id?: string;
    name?: string;
    label?: ReactNode;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string | undefined) => void;
    min?: string;
    max?: string;
    disabledDates?: (date: Date) => boolean;
    locale?: string;
    dir?: "ltr" | "rtl";
    weekStartsOn?: DatePickerWeekStart;
    placeholder?: string;
    supportingText?: ReactNode;
    error?: boolean | string;
    "aria-invalid"?: boolean | "true" | "false";
    "aria-describedby"?: string;
    "aria-labelledby"?: string;
    disabled?: boolean;
    required?: boolean;
    todayLabel?: string;
    clearLabel?: string;
    cancelLabel?: string;
    confirmLabel?: string;
    /** Supporting label above the headline in the popover (M3 "Select date"). */
    selectDateLabel?: string;
    previousMonthLabel?: string;
    nextMonthLabel?: string;
    calendarLabel?: string;
    className?: string;
}

const DatePicker = (props: DatePickerProps) => {
    const {
        id,
        name,
        label,
        value,
        defaultValue,
        onValueChange,
        min,
        max,
        disabledDates,
        locale = "en",
        dir: dirProp,
        weekStartsOn: weekStartsOnProp,
        placeholder = "Select date",
        supportingText,
        error = false,
        "aria-invalid": ariaInvalid,
        "aria-describedby": ariaDescribedBy,
        "aria-labelledby": ariaLabelledBy,
        disabled = false,
        required = false,
        todayLabel = "Today",
        clearLabel = "Clear",
        cancelLabel = "Cancel",
        confirmLabel = "OK",
        selectDateLabel = "Select date",
        previousMonthLabel = "Previous month",
        nextMonthLabel = "Next month",
        calendarLabel = "Choose date",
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
    const currentDate = parseIsoDate(currentValue);
    const [open, setOpen] = useState(false);
    // M3 confirm mode: picking a day only edits this draft; the value is
    // committed (onValueChange fires) on OK, and Cancel / Escape / outside
    // dismissal revert to the committed value.
    const [draftValue, setDraftValue] = useState<string | undefined>(currentValue);
    const draftDate = parseIsoDate(draftValue);
    const rootRef = useRef<HTMLDivElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    // Set only when focus should move into the grid: opening the popover or
    // arrow-key navigation between days. Month prev/next clicks must keep
    // focus on the nav button instead of stealing it to a day cell.
    const focusDayRef = useRef(false);
    const [detectedDir, setDetectedDir] = useState<"ltr" | "rtl" | undefined>(undefined);
    const triggerRef = useRef<HTMLButtonElement>(null);
    // Persian locales render a real Jalali grid; other locales are pinned
    // to `gregory` (see date-utils). The exchanged value stays ISO.
    const calendar = calendarForLocale(locale);
    // The popover is portalled out of any `dir="rtl"` ancestor, so detect
    // the direction from the trigger's subtree and re-apply it to the
    // content (an explicit `dir` prop always wins). A Persian calendar
    // with no direction anywhere defaults to RTL.
    const dir = dirProp ?? detectedDir ?? (calendar === "persian" ? "rtl" : undefined);
    const [focusedDate, setFocusedDate] = useState<string | undefined>(currentValue);
    // First day of the visible calendar month (a Gregorian Date at noon,
    // even when the displayed calendar is Jalali).
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const initial = parseIsoDate(isControlled ? value : defaultValue) ?? new Date();
        return startOfCalendarMonth(initial, calendarForLocale(locale));
    });
    const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";
    const errorText = typeof error === "string" ? error : undefined;
    const supportingTextId = `${controlId}-supporting-text`;
    // Explicit `weekStartsOn` wins; otherwise derive it from the locale
    // (fa-IR -> Saturday, de-DE -> Monday, en -> Sunday).
    const weekStartsOn = useMemo(
        () => weekStartsOnProp ?? localeWeekStartsOn(locale),
        [locale, weekStartsOnProp],
    );

    const detectDir = () => {
        if (dirProp) return;
        const ancestorDir = rootRef.current?.closest("[dir]")?.getAttribute("dir");
        setDetectedDir(ancestorDir === "rtl" || ancestorDir === "ltr" ? ancestorDir : undefined);
    };

    useEffect(detectDir, [dirProp]);

    useEffect(() => {
        // While the popover is open the draft is isolated from external
        // value changes; re-anchor to the committed value on close.
        if (open) return;
        const nextDate = parseIsoDate(currentValue);
        if (nextDate) {
            setVisibleMonth(startOfCalendarMonth(nextDate, calendar));
            setFocusedDate(currentValue);
        }
    }, [currentValue, calendar, open]);

    // Re-anchor the grid when the locale (and thus calendar) changes.
    useEffect(() => {
        setVisibleMonth((month) => startOfCalendarMonth(month, calendar));
    }, [calendar]);

    // Title, weekday names, day numbers, and full dates all format in the
    // same calendar the grid is built in, so a Persian locale shows a
    // Jalali month over Jalali cells with Persian digits, and every other
    // locale is consistently Gregorian.
    const monthTitle = useMemo(
        () => new Intl.DateTimeFormat(locale, { calendar, month: "long", year: "numeric" }).format(visibleMonth),
        [locale, calendar, visibleMonth],
    );
    const weekdayLabels = useMemo(() => {
        const formatter = new Intl.DateTimeFormat(locale, { calendar, weekday: "short", timeZone: "UTC" });
        return Array.from({ length: 7 }, (_, index) => {
            const day = (weekStartsOn + index) % 7;
            return formatter.format(new Date(Date.UTC(2024, 0, 7 + day)));
        });
    }, [locale, calendar, weekStartsOn]);
    const fullDateFormatter = useMemo(
        () => new Intl.DateTimeFormat(locale, { calendar, year: "numeric", month: "long", day: "numeric" }),
        [locale, calendar],
    );
    // M3 headline: the draft date, large, in the same calendar/locale as
    // the grid (Jalali month/day for Persian locales).
    const headlineFormatter = useMemo(
        () => new Intl.DateTimeFormat(locale, { calendar, weekday: "short", month: "short", day: "numeric" }),
        [locale, calendar],
    );
    const dayNumberFormatter = useMemo(
        () => new Intl.DateTimeFormat(locale, { calendar, day: "numeric" }),
        [locale, calendar],
    );
    const calendarCells = useMemo(() => {
        const offset = (visibleMonth.getDay() - weekStartsOn + 7) % 7;
        return Array.from({ length: 42 }, (_, index) => addDays(visibleMonth, index - offset));
    }, [visibleMonth, weekStartsOn]);

    const formatDate = (date: Date) => fullDateFormatter.format(date);

    const selectDraftDate = (nextDate: Date, refocusDay = true) => {
        const nextValue = toIsoDate(nextDate);
        setDraftValue(nextValue);
        setFocusedDate(nextValue);
        if (!isSameCalendarMonth(nextDate, visibleMonth, calendar)) {
            // Selecting a leading/trailing day moves the grid to its month
            // so the draft selection stays visible; refocus its cell after
            // the remount.
            focusDayRef.current = refocusDay;
            setVisibleMonth(startOfCalendarMonth(nextDate, calendar));
        }
    };

    const confirmDraft = () => {
        if (!isControlled) setInternalValue(draftValue);
        onValueChange?.(draftValue);
        setOpen(false);
    };

    const cancelDraft = () => {
        setDraftValue(currentValue);
        setOpen(false);
    };

    const isDateDisabled = (date: Date) => {
        const iso = toIsoDate(date);
        return (min !== undefined && iso < min)
            || (max !== undefined && iso > max)
            || Boolean(disabledDates?.(date));
    };

    const today = toIsoDate(new Date());
    const todayDate = new Date();
    const firstFocusableDate = calendarCells.find((date) =>
        isSameCalendarMonth(date, visibleMonth, calendar) && !isDateDisabled(date),
    );
    const firstFocusableIso = firstFocusableDate ? toIsoDate(firstFocusableDate) : undefined;
    const selectedIsFocusable = currentDate ? !isDateDisabled(currentDate) : false;
    const draftIsFocusable = draftDate ? !isDateDisabled(draftDate) : false;

    // The single roving tab stop: the focused day when it is an enabled day
    // of the visible month, else the selected day in this month, else the
    // first enabled day. This keeps a valid tabIndex=0 cell after month
    // changes even if `focusedDate` points outside the visible month.
    const inVisibleMonth = (date?: Date) => Boolean(date)
        && isSameCalendarMonth(date!, visibleMonth, calendar);
    const focusedParsed = parseIsoDate(focusedDate);
    const rovingIso = (focusedParsed && inVisibleMonth(focusedParsed) && !isDateDisabled(focusedParsed))
        ? focusedDate
        : (draftDate && inVisibleMonth(draftDate) && draftIsFocusable)
            ? draftValue
            : firstFocusableIso
                ?? calendarCells.filter((date) => !isDateDisabled(date)).map(toIsoDate)[0];

    useEffect(() => {
        if (!open || !focusedDate || !focusDayRef.current) return;
        focusDayRef.current = false;
        calendarRef.current
            ?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate}"]`)
            ?.focus();
    }, [focusedDate, open, visibleMonth]);

    const handleOpenChange = (nextOpen: boolean) => {
        detectDir();
        // Seed the draft from the committed value on open; any dismissal
        // other than OK (Cancel, Escape, outside click) reverts it.
        setDraftValue(currentValue);
        if (nextOpen) {
            focusDayRef.current = true;
            if (currentDate && selectedIsFocusable) {
                setVisibleMonth(startOfCalendarMonth(currentDate, calendar));
                setFocusedDate(currentValue);
            } else {
                // Clamp the remembered day into the month being shown so
                // the focus target exists in the rendered grid.
                const base = focusedParsed ?? todayDate;
                const clamped = addCalendarMonths(base, calendarMonthDelta(base, visibleMonth, calendar), calendar);
                setFocusedDate(!isDateDisabled(clamped) ? toIsoDate(clamped) : firstFocusableIso ?? toIsoDate(clamped));
            }
        } else {
            focusDayRef.current = false;
        }
        setOpen(nextOpen);
    };

    const navigateMonth = (amount: number) => {
        // Keep focus on the nav button; only move the roving day, clamped
        // into the newly visible month (same day-of-month where possible,
        // otherwise the nearest enabled day of that month).
        focusDayRef.current = false;
        const targetMonth = shiftCalendarMonthStart(visibleMonth, amount, calendar);
        const base = focusedParsed ?? currentDate ?? todayDate;
        let clamped = addCalendarMonths(base, calendarMonthDelta(base, targetMonth, calendar), calendar);
        if (isDateDisabled(clamped)) {
            const daysInMonth = calendarMonthLength(targetMonth, calendar);
            const enabledDay = Array.from({ length: daysInMonth }, (_, index) => addDays(targetMonth, index))
                .filter((date) => !isDateDisabled(date))
                .sort((a, b) => Math.abs(a.getTime() - clamped.getTime()) - Math.abs(b.getTime() - clamped.getTime()))[0];
            if (enabledDay) clamped = enabledDay;
        }
        setFocusedDate(toIsoDate(clamped));
        setVisibleMonth(targetMonth);
    };

    const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
        let nextDate: Date | undefined;
        const day = date.getDate();
        const isRtl = dir === "rtl"
            || event.currentTarget.closest('[dir="rtl"]') !== null
            || window.getComputedStyle(event.currentTarget).direction === "rtl";
        if (event.key === "ArrowLeft") nextDate = new Date(date.getFullYear(), date.getMonth(), day + (isRtl ? 1 : -1), 12);
        else if (event.key === "ArrowRight") nextDate = new Date(date.getFullYear(), date.getMonth(), day + (isRtl ? -1 : 1), 12);
        else if (event.key === "ArrowUp") nextDate = new Date(date.getFullYear(), date.getMonth(), day - 7, 12);
        else if (event.key === "ArrowDown") nextDate = new Date(date.getFullYear(), date.getMonth(), day + 7, 12);
        else if (event.key === "Home") nextDate = new Date(date.getFullYear(), date.getMonth(), day - ((date.getDay() - weekStartsOn + 7) % 7), 12);
        else if (event.key === "End") nextDate = new Date(date.getFullYear(), date.getMonth(), day + (6 - (date.getDay() - weekStartsOn + 7) % 7), 12);
        // Clamp to the target month's last day: Jan 31 + PageDown is
        // Feb 28/29, never Mar 2/3 (and 31 Shahrivar -> 30 Mehr).
        else if (event.key === "PageUp") nextDate = addCalendarMonths(date, event.shiftKey ? -12 : -1, calendar);
        else if (event.key === "PageDown") nextDate = addCalendarMonths(date, event.shiftKey ? 12 : 1, calendar);

        if (!nextDate) return;
        event.preventDefault();
        if (isDateDisabled(nextDate)) {
            const delta = event.key === "ArrowLeft" ? (isRtl ? 1 : -1)
                : event.key === "ArrowRight" ? (isRtl ? -1 : 1)
                    : event.key === "ArrowUp" ? -7
                        : event.key === "ArrowDown" ? 7
                            : 0;
            if (delta !== 0) {
                for (let attempt = 0; attempt < 366 && isDateDisabled(nextDate); attempt += 1) {
                    nextDate = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate() + delta, 12);
                }
            }
            if (isDateDisabled(nextDate)) return;
        }
        const nextIso = toIsoDate(nextDate);
        if (nextIso !== toIsoDate(date)) focusDayRef.current = true;
        setFocusedDate(nextIso);
        if (!isSameCalendarMonth(nextDate, visibleMonth, calendar)) {
            setVisibleMonth(startOfCalendarMonth(nextDate, calendar));
        }
    };

    const isRtl = dir === "rtl";

    return (
        <div ref={rootRef} className={[styles.datePicker, className].filter(Boolean).join(" ")} data-slot="date-picker">
            {label && <label id={labelId} className={styles.datePickerLabel} htmlFor={controlId}>{label}{required ? " *" : ""}</label>}
            <div className={styles.pickerControl}>
            <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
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
                        data-invalid={invalid ? "true" : undefined}
                        data-slot="date-picker-trigger"
                        data-yakad-state=""
                        className={styles.dateTrigger}
                    >
                        <span id={valueId}>{currentDate ? formatDate(currentDate) : placeholder}</span>
                        <span aria-hidden="true">▦</span>
                    </button>
                </PopoverPrimitive.Trigger>
                <PopoverPrimitive.Portal>
                    <PopoverPrimitive.Content
                        className={styles.dateContent}
                        sideOffset={6}
                        align="start"
                        role="dialog"
                        dir={dir}
                        aria-label={calendarLabel}
                    >
                        <div className={styles.datePickerHeadline}>
                            <span className={styles.dateSupportingLabel}>{selectDateLabel}</span>
                            <span className={styles.dateHeadline} aria-live="polite">
                                {draftDate ? headlineFormatter.format(draftDate) : placeholder}
                            </span>
                        </div>
                        <div className={styles.dateHeader}>
                            <span className={styles.dateMonth} aria-live="polite">{monthTitle}</span>
                            <span>
                                {/* Chevrons mirror in RTL: "previous" points right. */}
                                <button type="button" data-yakad-state="" className={styles.dateNav} aria-label={previousMonthLabel} onClick={() => navigateMonth(-1)}><span aria-hidden="true">{isRtl ? "›" : "‹"}</span></button>
                                <button type="button" data-yakad-state="" className={styles.dateNav} aria-label={nextMonthLabel} onClick={() => navigateMonth(1)}><span aria-hidden="true">{isRtl ? "‹" : "›"}</span></button>
                            </span>
                        </div>
                        <div ref={calendarRef} className={styles.dateCalendar} role="grid" aria-label={monthTitle}>
                            <div role="row" className={styles.dateGrid}>
                                {weekdayLabels.map((weekday, index) => (
                                    <span key={`${weekday}-${index}`} role="columnheader" className={styles.dateWeekday}>{weekday}</span>
                                ))}
                            </div>
                            {Array.from({ length: 6 }, (_, weekIndex) => (
                                <div role="row" className={styles.dateGrid} key={weekIndex}>
                                    {calendarCells.slice(weekIndex * 7, weekIndex * 7 + 7).map((date) => {
                                        const iso = toIsoDate(date);
                                        const isSelected = iso === draftValue;
                                        const outside = !inVisibleMonth(date);
                                        return (
                                            <div key={iso} role="gridcell" aria-selected={isSelected} className={styles.dateCell}>
                                                <button
                                                    type="button"
                                                    data-yakad-state=""
                                                    className={styles.dateDay}
                                                    data-selected={isSelected ? "true" : "false"}
                                                    data-date={iso}
                                                    data-outside={outside ? "true" : "false"}
                                                    data-today={iso === today ? "true" : "false"}
                                                    aria-label={formatDate(date)}
                                                    aria-current={iso === today ? "date" : undefined}
                                                    tabIndex={iso === rovingIso ? 0 : -1}
                                                    disabled={isDateDisabled(date)}
                                                    onFocus={() => setFocusedDate(iso)}
                                                    onKeyDown={(event) => handleDayKeyDown(event, date)}
                                                    onClick={() => selectDraftDate(date)}
                                                >
                                                    {dayNumberFormatter.format(date)}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                        <div className={styles.dateFooter}>
                            <span className={styles.dateFooterGroup}>
                                <button type="button" data-yakad-state="" className={styles.dateTextButton} onClick={() => selectDraftDate(todayDate, false)} disabled={isDateDisabled(todayDate)}>{todayLabel}</button>
                                <button type="button" data-yakad-state="" className={styles.dateTextButton} onClick={() => setDraftValue(undefined)} disabled={!draftValue}>{clearLabel}</button>
                            </span>
                            <span className={styles.dateFooterGroup}>
                                <button type="button" data-yakad-state="" className={styles.dateTextButton} onClick={cancelDraft}>{cancelLabel}</button>
                                <button
                                    type="button"
                                    data-yakad-state=""
                                    className={styles.dateTextButton}
                                    onClick={confirmDraft}
                                    disabled={(required && !draftValue) || (draftDate ? isDateDisabled(draftDate) : false)}
                                >
                                    {confirmLabel}
                                </button>
                            </span>
                        </div>
                    </PopoverPrimitive.Content>
                </PopoverPrimitive.Portal>
            </PopoverPrimitive.Root>
            {(name || required) && (
                // A real (visually hidden) date input, not type="hidden":
                // hidden inputs are barred from constraint validation, so
                // `required` would never block an empty submit. This one
                // carries the ISO value for form submission and native
                // validation, stays out of the Tab order and the a11y tree,
                // and hands focus to the trigger when validation fails.
                <input
                    type="date"
                    className={styles.pickerNativeInput}
                    name={name}
                    value={currentDate ? toIsoDate(currentDate) : ""}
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

DatePicker.displayName = "DatePicker";

export { DatePicker };
