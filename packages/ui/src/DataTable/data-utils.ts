export type DataTableComparable = string | number | boolean | Date | null | undefined;

/**
 * Normalizes a comparable value into a [rank, numericValue, textValue] key.
 *
 * Ranks give mixed-type values a deterministic total order (so the comparator
 * never produces NaN, e.g. for `Number("abc") - 1`):
 *   0 - missing values: null, undefined, NaN and invalid Dates
 *   1 - numeric-like values: finite/infinite numbers, valid Dates (timestamp),
 *       booleans (false = 0, true = 1) and numeric strings ("10", "-2.5")
 *   2 - remaining (non-numeric) strings, compared with localeCompare
 *
 * Values that normalize to the same key compare equal, so the stable sort in
 * `sortData` keeps their original relative order (e.g. `1`, `"1"` and `true`).
 */
function comparableKey(value: DataTableComparable): [number, number, string] {
    if (value == null) return [0, 0, ""];
    if (value instanceof Date) {
        const time = value.getTime();
        return Number.isNaN(time) ? [0, 0, ""] : [1, time, ""];
    }
    if (typeof value === "boolean") return [1, value ? 1 : 0, ""];
    if (typeof value === "number") {
        return Number.isNaN(value) ? [0, 0, ""] : [1, value, ""];
    }
    const trimmed = value.trim();
    if (trimmed !== "") {
        const numeric = Number(trimmed);
        if (!Number.isNaN(numeric)) return [1, numeric, ""];
    }
    return [2, 0, value];
}

export function compareDataValues(left: DataTableComparable, right: DataTableComparable): number {
    const [leftRank, leftNumber, leftText] = comparableKey(left);
    const [rightRank, rightNumber, rightText] = comparableKey(right);
    if (leftRank !== rightRank) return leftRank < rightRank ? -1 : 1;
    if (leftRank === 1 && leftNumber !== rightNumber) {
        // Relational comparison (not subtraction) so Infinity - Infinity
        // can never leak NaN into the sort.
        return leftNumber < rightNumber ? -1 : 1;
    }
    if (leftRank === 2) {
        const result = leftText.localeCompare(rightText, undefined, { numeric: true, sensitivity: "base" });
        return Number.isNaN(result) ? 0 : result;
    }
    return 0;
}

/** Stable client-side sorting. Return the original order when no accessor is supplied. */
export function sortData<T>(
    data: readonly T[],
    getValue: ((row: T) => DataTableComparable) | undefined,
    direction: "asc" | "desc" | null,
): T[] {
    if (!getValue || !direction) return [...data];
    return data
        .map((row, index) => ({ row, index, value: getValue(row) }))
        .sort((a, b) => {
            const compared = compareDataValues(a.value, b.value);
            const result = Number.isNaN(compared) ? 0 : compared;
            // Ties always keep the original order, in both directions.
            return (direction === "desc" ? -result : result) || a.index - b.index;
        })
        .map((item) => item.row);
}

/**
 * Returns one page and safely normalizes invalid page inputs.
 * An out-of-range pageIndex (e.g. after the data shrank) is clamped to the
 * last available page instead of returning an empty slice.
 */
export function paginateData<T>(
    data: readonly T[],
    pageIndex: number,
    pageSize: number,
): T[] {
    const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10;
    const requestedPageIndex = Number.isFinite(pageIndex) ? Math.max(0, Math.floor(pageIndex)) : 0;
    const pageCount = Math.max(1, Math.ceil(data.length / safePageSize));
    const safePageIndex = Math.min(requestedPageIndex, pageCount - 1);
    return data.slice(safePageIndex * safePageSize, (safePageIndex + 1) * safePageSize);
}

/** Case-insensitive global filtering across the supplied primitive accessors. */
export function filterData<T>(
    data: readonly T[],
    query: string,
    accessors: readonly ((row: T) => string | number | boolean | Date | null | undefined)[],
): T[] {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [...data];
    // A real query with nothing searchable cannot match any row; returning
    // every row would silently pretend the filter matched everything.
    if (accessors.length === 0) return [];
    return data.filter((row) => accessors.some((getValue) => {
        const value = getValue(row);
        return value !== null && value !== undefined
            && String(value).toLowerCase().includes(normalizedQuery);
    }));
}
