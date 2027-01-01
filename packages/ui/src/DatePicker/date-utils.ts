export function parseIsoDate(value?: string): Date | undefined {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(0);
    date.setFullYear(year, month - 1, day);
    date.setHours(12, 0, 0, 0);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return undefined;
    return date;
}

export function toIsoDate(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function shiftCalendarMonth(date: Date, amount: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
}

/**
 * Calendars the picker grid can render. Persian locales get a real Jalali
 * grid; every other locale is pinned to `gregory` so the month title, day
 * cells, and day numbers always agree instead of mixing a locale-default
 * calendar title over Gregorian cells. The value exchanged with callers
 * stays a Gregorian ISO date either way.
 */
export type DatePickerCalendar = "persian" | "gregory";

export function calendarForLocale(locale: string): DatePickerCalendar {
    try {
        return new Intl.Locale(locale).language === "fa" ? "persian" : "gregory";
    } catch {
        return /^fa(?:[-_]|$)/i.test(locale) ? "persian" : "gregory";
    }
}

export interface CalendarDateParts {
    year: number;
    month: number;
    day: number;
}

const partsFormatters = new Map<DatePickerCalendar, Intl.DateTimeFormat>();

/**
 * Year/month/day of a Gregorian `Date` in the given calendar, via Intl
 * (no calendar tables or extra dependency). Latin digits are requested so
 * the parts parse as numbers regardless of the display locale.
 */
export function getCalendarParts(date: Date, calendar: DatePickerCalendar): CalendarDateParts {
    if (calendar === "gregory") {
        return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
    }
    let formatter = partsFormatters.get(calendar);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
            year: "numeric",
            month: "numeric",
            day: "numeric",
        });
        partsFormatters.set(calendar, formatter);
    }
    const parts: CalendarDateParts = { year: 0, month: 0, day: 0 };
    for (const part of formatter.formatToParts(date)) {
        if (part.type === "year" || part.type === "month" || part.type === "day") {
            parts[part.type] = Number(part.value);
        }
    }
    return parts;
}

export function addDays(date: Date, amount: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 12);
}

export function isSameCalendarMonth(a: Date, b: Date, calendar: DatePickerCalendar): boolean {
    const partsA = getCalendarParts(a, calendar);
    const partsB = getCalendarParts(b, calendar);
    return partsA.year === partsB.year && partsA.month === partsB.month;
}

/** Signed whole-calendar-month distance from `from` to `to`. */
export function calendarMonthDelta(from: Date, to: Date, calendar: DatePickerCalendar): number {
    const partsFrom = getCalendarParts(from, calendar);
    const partsTo = getCalendarParts(to, calendar);
    return (partsTo.year - partsFrom.year) * 12 + (partsTo.month - partsFrom.month);
}

/** First day (as a Gregorian `Date` at noon) of the calendar month containing `date`. */
export function startOfCalendarMonth(date: Date, calendar: DatePickerCalendar): Date {
    return addDays(date, -(getCalendarParts(date, calendar).day - 1));
}

/** Length in days of the calendar month starting at `monthStart`. */
export function calendarMonthLength(monthStart: Date, calendar: DatePickerCalendar): number {
    for (let length = 28; length <= 31; length += 1) {
        if (!isSameCalendarMonth(addDays(monthStart, length), monthStart, calendar)) return length;
    }
    return 31;
}

/** First day of the calendar month `amount` months away from `monthStart`. */
export function shiftCalendarMonthStart(monthStart: Date, amount: number, calendar: DatePickerCalendar): Date {
    let start = startOfCalendarMonth(monthStart, calendar);
    const step = amount < 0 ? -1 : 1;
    for (let index = 0; index < Math.abs(amount); index += 1) {
        start = step > 0
            ? addDays(start, calendarMonthLength(start, calendar))
            : startOfCalendarMonth(addDays(start, -1), calendar);
    }
    return start;
}

/**
 * Move a date by whole calendar months, clamping the day to the last day
 * of the target month instead of overflowing into the month after it
 * (e.g. Jan 31 + 1 month -> Feb 28/29, not Mar 2/3; likewise 31 Shahrivar
 * + 1 month -> 30 Mehr in the Persian calendar).
 */
export function addCalendarMonths(date: Date, amount: number, calendar: DatePickerCalendar = "gregory"): Date {
    const parts = getCalendarParts(date, calendar);
    const targetStart = shiftCalendarMonthStart(date, amount, calendar);
    const day = Math.min(parts.day, calendarMonthLength(targetStart, calendar));
    return addDays(targetStart, day - 1);
}

/**
 * First day of the week for a locale as a JS weekday (0 = Sunday .. 6 =
 * Saturday), from Intl week info (`firstDay` is 1 = Monday .. 7 = Sunday).
 * Persian locales start on Saturday even where week info is unavailable
 * (older engines); other locales fall back to Sunday there, so e.g. fa-IR
 * starts on Saturday and de-DE on Monday when week info is supported.
 */
export function localeWeekStartsOn(locale: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
    try {
        const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
            weekInfo?: { firstDay?: number };
            getWeekInfo?: () => { firstDay?: number };
        };
        const firstDay = intlLocale.getWeekInfo?.().firstDay ?? intlLocale.weekInfo?.firstDay;
        if (typeof firstDay === "number" && firstDay >= 1 && firstDay <= 7) {
            return (firstDay % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
        }
        if (intlLocale.language === "fa") return 6;
    } catch {
        // Invalid locale tag: fall through to the Sunday default. The
        // DateTimeFormat constructors in the component surface the error.
    }
    return 0;
}
