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
 * Move a date by whole months, clamping the day to the last day of the
 * target month instead of overflowing into the month after it
 * (e.g. Jan 31 + 1 month -> Feb 28/29, not Mar 2/3).
 */
export function addCalendarMonths(date: Date, amount: number): Date {
    const target = new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate();
    return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay), 12);
}

/**
 * First day of the week for a locale as a JS weekday (0 = Sunday .. 6 =
 * Saturday), from Intl week info (`firstDay` is 1 = Monday .. 7 = Sunday).
 * Falls back to Sunday where week info is unavailable (older engines), so
 * e.g. fa-IR starts on Saturday and de-DE on Monday when supported.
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
    } catch {
        // Invalid locale tag: fall through to the Sunday default. The
        // DateTimeFormat constructors in the component surface the error.
    }
    return 0;
}
