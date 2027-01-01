"use client";

import { isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cva } from "class-variance-authority";
import { Checkbox } from "../CheckBox/CheckBox";
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    type TableSize,
} from "../Table/Table";
import styles from "./DataTable.module.css";
import { filterData, paginateData, sortData } from "./data-utils";
export { filterData, paginateData, sortData } from "./data-utils";

const dataTableVariants = cva(styles.root);

export type DataTableSortDirection = "asc" | "desc";

export interface DataTableSorting {
    id: string;
    direction: DataTableSortDirection;
}

export interface DataTablePagination {
    pageIndex: number;
    pageSize: number;
}

export type DataTableRowSelection = Record<string, boolean>;

export interface DataTableColumn<T> {
    id: string;
    header: ReactNode;
    accessor?: (row: T) => ReactNode;
    cell?: (row: T, rowIndex: number) => ReactNode;
    sortValue?: (row: T) => string | number | boolean | Date | null | undefined;
    filterValue?: (row: T) => string | number | boolean | null | undefined;
    sortable?: boolean;
    align?: "start" | "center" | "end";
    width?: string;
}

export interface DataTableProps<T> {
    data: readonly T[];
    columns: readonly DataTableColumn<T>[];
    getRowId?: (row: T, index: number) => string;
    caption?: ReactNode;
    size?: TableSize;
    stickyHeader?: boolean;
    maxHeight?: string;
    loading?: boolean;
    emptyState?: ReactNode;
    selectable?: boolean;
    rowSelection?: DataTableRowSelection;
    onRowSelectionChange?: (selection: DataTableRowSelection) => void;
    columnVisibility?: Record<string, boolean>;
    onColumnVisibilityChange?: (visibility: Record<string, boolean>) => void;
    enableColumnVisibility?: boolean;
    sorting?: DataTableSorting | null;
    onSortingChange?: (sorting: DataTableSorting | null) => void;
    manualSorting?: boolean;
    filterable?: boolean;
    globalFilter?: string;
    onGlobalFilterChange?: (value: string) => void;
    manualFiltering?: boolean;
    filterPlaceholder?: string;
    pagination?: DataTablePagination;
    onPaginationChange?: (pagination: DataTablePagination) => void;
    manualPagination?: boolean;
    pageCount?: number;
    totalRows?: number;
    pageSizeOptions?: number[];
    label?: string;
}

type FilterValue = string | number | boolean | Date | null | undefined;

/** Extracts the human-readable text from a rendered ReactNode, if any. */
function reactNodeText(node: ReactNode): string {
    if (node === null || node === undefined || typeof node === "boolean") return "";
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(reactNodeText).join(" ");
    if (isValidElement(node)) {
        const props = node.props as { children?: ReactNode; "aria-label"?: unknown };
        const childrenText = reactNodeText(props.children);
        if (childrenText.trim()) return childrenText;
        return typeof props["aria-label"] === "string" ? props["aria-label"] : "";
    }
    return "";
}

/** A column's human-readable name: its header text, falling back to its id. */
function columnLabel<T>(column: DataTableColumn<T>): string {
    return reactNodeText(column.header).trim() || column.id;
}

/**
 * The searchable value of a column's accessor. Accessors may return rendered
 * nodes (e.g. a formatted `<span>`), so extract their text instead of only
 * accepting primitives — otherwise cell+accessor columns are unsearchable.
 */
function accessorFilterValue<T>(column: DataTableColumn<T>, row: T): FilterValue {
    const value = column.accessor?.(row);
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        return value;
    }
    if (value instanceof Date) return value;
    const text = reactNodeText(value).trim();
    return text ? text : undefined;
}

/** Visible columns, keeping at least the first column if all are hidden. */
function getVisibleColumns<T>(
    columns: readonly DataTableColumn<T>[],
    visibility: Record<string, boolean>,
): DataTableColumn<T>[] {
    const visible = columns.filter((column) => visibility[column.id] !== false);
    return visible.length > 0 ? visible : columns.slice(0, 1);
}

function sanitizeCount(value: number | undefined): number | undefined {
    return value !== undefined && Number.isFinite(value)
        ? Math.max(0, Math.floor(value))
        : undefined;
}

export function DataTable<T>({
    data,
    columns,
    getRowId,
    caption,
    size = "medium",
    stickyHeader = false,
    maxHeight,
    loading = false,
    emptyState = "No results found.",
    selectable = false,
    rowSelection,
    onRowSelectionChange,
    columnVisibility,
    onColumnVisibilityChange,
    enableColumnVisibility = false,
    sorting,
    onSortingChange,
    manualSorting = false,
    filterable = false,
    globalFilter,
    onGlobalFilterChange,
    manualFiltering = false,
    filterPlaceholder = "Filter rows…",
    pagination,
    onPaginationChange,
    manualPagination = false,
    pageCount,
    totalRows,
    pageSizeOptions = [10, 25, 50],
    label = "Data table",
}: DataTableProps<T>) {
    const normalizedPageSizeOptions = [...new Set(
        pageSizeOptions
            .filter((option) => Number.isFinite(option) && option > 0)
            .map((option) => Math.floor(option)),
    )];
    const basePageSizeOptions = normalizedPageSizeOptions.length > 0
        ? normalizedPageSizeOptions
        : [10, 25, 50];

    const [internalSorting, setInternalSorting] = useState<DataTableSorting | null>(null);
    const [internalPagination, setInternalPagination] = useState<DataTablePagination>({
        pageIndex: 0,
        pageSize: basePageSizeOptions[0] ?? 10,
    });
    const [internalSelection, setInternalSelection] = useState<DataTableRowSelection>({});
    const [internalColumnVisibility, setInternalColumnVisibility] = useState<Record<string, boolean>>({});
    const [internalFilter, setInternalFilter] = useState("");

    const currentFilter = globalFilter ?? internalFilter;
    const currentSorting = sorting !== undefined ? sorting : internalSorting;
    const currentSelection = rowSelection ?? internalSelection;
    const currentColumnVisibility = columnVisibility ?? internalColumnVisibility;

    // Never render a table with zero columns: if every column is hidden
    // (uncontrolled toggling is blocked below, but a controlled
    // `columnVisibility` can still hide them all), keep the first column.
    const visibleColumns = getVisibleColumns(columns, currentColumnVisibility);
    const visibleColumnIds = new Set(visibleColumns.map((column) => column.id));
    const identify = getRowId ?? ((_row: T, index: number) => String(index));

    const filteredData = useMemo(() => {
        if (manualFiltering) return [...data];
        // Search only what is visible, consistently for every visible column:
        // hidden columns must not match, and columns that render through
        // `cell` are still searchable through their `accessor` (including
        // accessors returning rendered nodes), `filterValue` or `sortValue`.
        const accessors: ((row: T) => FilterValue)[] = [];
        for (const column of getVisibleColumns(columns, currentColumnVisibility)) {
            if (column.filterValue) {
                const filterValue = column.filterValue;
                accessors.push((row) => filterValue(row));
            }
            if (column.accessor) {
                accessors.push((row) => accessorFilterValue(column, row));
            }
            if (column.sortValue) {
                const sortValue = column.sortValue;
                accessors.push((row) => sortValue(row));
            }
        }
        return filterData(data, currentFilter, accessors);
    }, [data, columns, currentColumnVisibility, currentFilter, manualFiltering]);

    const sortedData = useMemo(() => {
        if (manualSorting || !currentSorting) return [...filteredData];
        const column = columns.find((item) => item.id === currentSorting.id);
        return sortData(filteredData, column?.sortValue, currentSorting.direction);
    }, [filteredData, columns, currentSorting, manualSorting]);

    // --- Pagination: clamp the requested page to the available range. ---
    const requestedPagination = pagination ?? internalPagination;
    const pageSize = Number.isFinite(requestedPagination.pageSize)
        ? Math.max(1, Math.floor(requestedPagination.pageSize))
        : 10;
    const requestedPageIndex = Number.isFinite(requestedPagination.pageIndex)
        ? Math.max(0, Math.floor(requestedPagination.pageIndex))
        : 0;

    const sanitizedTotalRows = sanitizeCount(totalRows);
    const sanitizedPageCount = sanitizeCount(pageCount);
    // With manual pagination the supplied rows are just the current page, so
    // the row count is only known when the caller provides totalRows/pageCount.
    const knownRowCount = sanitizedTotalRows
        ?? (manualPagination ? undefined : filteredData.length);
    const pageCountFromRows = knownRowCount !== undefined
        ? Math.max(1, Math.ceil(knownRowCount / pageSize))
        : undefined;
    const calculatedPageCount = sanitizedPageCount !== undefined
        ? Math.max(1, pageCountFromRows !== undefined
            ? Math.min(sanitizedPageCount, pageCountFromRows)
            : sanitizedPageCount)
        : pageCountFromRows
            ?? Math.max(requestedPageIndex + 1, Math.ceil(sortedData.length / pageSize), 1);

    const clampedPageIndex = Math.min(requestedPageIndex, calculatedPageCount - 1);
    // A controlled pageSize that is not one of the options must still render
    // as the select's current value, so include it in the option list.
    const availablePageSizeOptions = [...new Set([...basePageSizeOptions, pageSize])]
        .sort((a, b) => a - b);

    // When the row count shrinks (or a controlled pageIndex starts out of
    // range), pull the page back into range and tell the caller. Rendering
    // already uses the clamped page above; this effect only syncs state.
    // The ref guard avoids notifying repeatedly if a controlled parent
    // ignores the correction and re-renders with the same out-of-range page.
    const lastClampNotificationRef = useRef<string | null>(null);
    const rawRequestedPageIndex = requestedPagination.pageIndex;
    const rawRequestedPageSize = requestedPagination.pageSize;
    useEffect(() => {
        if (rawRequestedPageIndex === clampedPageIndex && rawRequestedPageSize === pageSize) {
            lastClampNotificationRef.current = null;
            return;
        }
        const notificationKey = [
            rawRequestedPageIndex,
            rawRequestedPageSize,
            clampedPageIndex,
            pageSize,
            calculatedPageCount,
            knownRowCount ?? "",
        ].join(":");
        if (lastClampNotificationRef.current === notificationKey) return;
        lastClampNotificationRef.current = notificationKey;
        if (!pagination) {
            setInternalPagination({ pageIndex: clampedPageIndex, pageSize });
        }
        onPaginationChange?.({ pageIndex: clampedPageIndex, pageSize });
    }, [
        rawRequestedPageIndex,
        rawRequestedPageSize,
        clampedPageIndex,
        pageSize,
        calculatedPageCount,
        knownRowCount,
        pagination,
        onPaginationChange,
    ]);

    const updateSorting = (next: DataTableSorting | null) => {
        if (sorting === undefined) setInternalSorting(next);
        onSortingChange?.(next);
    };

    const updatePagination = (next: DataTablePagination) => {
        if (!pagination) setInternalPagination(next);
        onPaginationChange?.(next);
    };

    const updateFilter = (next: string) => {
        if (globalFilter === undefined) setInternalFilter(next);
        onGlobalFilterChange?.(next);
        if (clampedPageIndex !== 0 || rawRequestedPageIndex !== 0) {
            updatePagination({ pageIndex: 0, pageSize });
        }
    };

    const updateSelection = (next: DataTableRowSelection) => {
        if (!rowSelection) setInternalSelection(next);
        onRowSelectionChange?.(next);
    };

    const updateColumnVisibility = (id: string, visible: boolean) => {
        // Keep at least one column visible.
        if (!visible && visibleColumns.length <= 1 && visibleColumnIds.has(id)) return;
        const next = { ...currentColumnVisibility, [id]: visible };
        if (columnVisibility === undefined) setInternalColumnVisibility(next);
        onColumnVisibilityChange?.(next);
    };

    const visibleRows = manualPagination
        ? [...sortedData]
        : paginateData(sortedData, clampedPageIndex, pageSize);
    const visibleIds = visibleRows.map((row, index) => identify(row, clampedPageIndex * pageSize + index));
    const selectedCount = visibleIds.filter((id) => currentSelection[id]).length;
    const allVisibleSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;
    const someVisibleSelected = selectedCount > 0 && !allVisibleSelected;

    const toggleAllVisible = (checked: boolean) => {
        const next = { ...currentSelection };
        visibleIds.forEach((id) => {
            if (checked) next[id] = true;
            else delete next[id];
        });
        updateSelection(next);
    };

    const toggleRow = (id: string, checked: boolean) => {
        const next = { ...currentSelection };
        if (checked) next[id] = true;
        else delete next[id];
        updateSelection(next);
    };

    const toggleSort = (column: DataTableColumn<T>) => {
        if (!column.sortable || (!manualSorting && !column.sortValue)) return;
        const next: DataTableSorting | null =
            !currentSorting || currentSorting.id !== column.id
                ? { id: column.id, direction: "asc" }
                : currentSorting.direction === "asc"
                    ? { id: column.id, direction: "desc" }
                    : null;
        updateSorting(next);
    };

    /**
     * A human-readable name for a row, taken from the first visible column
     * with meaningful text, so the selection checkbox is not labelled with a
     * raw (often opaque) row id when a better label is on screen.
     */
    const rowLabel = (row: T, absoluteIndex: number, id: string): string => {
        for (const column of getVisibleColumns(columns, currentColumnVisibility)) {
            const candidates: FilterValue[] = [
                column.accessor ? accessorFilterValue(column, row) : undefined,
                column.cell ? reactNodeText(column.cell(row, absoluteIndex)) : undefined,
                column.filterValue?.(row),
                column.sortValue?.(row),
            ];
            for (const candidate of candidates) {
                if (candidate === null || candidate === undefined) continue;
                const text = String(candidate).trim();
                if (text && text !== id) {
                    return text.length > 80 ? `${text.slice(0, 80).trimEnd()}…` : text;
                }
            }
        }
        return String(absoluteIndex + 1);
    };

    const rangeTotal = sanitizedTotalRows
        ?? (manualPagination ? undefined : sortedData.length);
    const startRow = visibleRows.length === 0 || rangeTotal === 0
        ? 0
        : clampedPageIndex * pageSize + 1;
    const endRow = startRow === 0
        ? 0
        : Math.min(startRow + visibleRows.length - 1, rangeTotal ?? startRow + visibleRows.length - 1);
    const statusColSpan = Math.max(1, visibleColumns.length + (selectable ? 1 : 0));

    return (
        <div className={dataTableVariants()} data-slot="data-table" aria-busy={loading || undefined}>
            {enableColumnVisibility ? (
                <details className={styles.columnChooser}>
                    <summary>Columns</summary>
                    <div className={styles.columnOptions}>
                        {columns.map((column) => {
                            const visible = visibleColumnIds.has(column.id);
                            return (
                                <div key={column.id} className={styles.columnOption}>
                                    <Checkbox
                                        checked={visible}
                                        // The last visible column cannot be hidden.
                                        disabled={visible && visibleColumns.length <= 1}
                                        onCheckedChange={(checked) => updateColumnVisibility(column.id, checked === true)}
                                        aria-label={`Show ${columnLabel(column)} column`}
                                    />
                                    <span>{columnLabel(column)}</span>
                                </div>
                            );
                        })}
                    </div>
                </details>
            ) : null}
            {filterable ? (
                <div className={styles.filterBar}>
                    <label className={styles.filterLabel}>
                        <span>Filter</span>
                        <input
                            className={styles.filterInput}
                            type="search"
                            value={currentFilter}
                            placeholder={filterPlaceholder}
                            onChange={(event) => updateFilter(event.currentTarget.value)}
                        />
                    </label>
                </div>
            ) : null}
            <Table
                size={size}
                stickyHeader={stickyHeader}
                containerMaxHeight={maxHeight}
                containerLabel={label}
            >
                {caption ? <TableCaption>{caption}</TableCaption> : null}
                <TableHeader>
                    <TableRow>
                        {selectable ? (
                            <TableHead className={styles.selectionCell}>
                                <Checkbox
                                    checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                                    onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                                    aria-label="Select all rows on this page"
                                />
                            </TableHead>
                        ) : null}
                        {visibleColumns.map((column) => {
                            const canSort = Boolean(column.sortable && (manualSorting || column.sortValue));
                            const active = currentSorting?.id === column.id;
                            const nextSortState = !active
                                ? "sort ascending"
                                : currentSorting?.direction === "asc"
                                    ? "sorted ascending, sort descending"
                                    : "sorted descending, clear sorting";
                            return (
                                <TableHead
                                    key={column.id}
                                    // aria-sort belongs only on the sorted column.
                                    aria-sort={active
                                        ? currentSorting?.direction === "asc" ? "ascending" : "descending"
                                        : undefined}
                                    data-align={column.align ?? "start"}
                                    style={column.width ? { width: column.width } : undefined}
                                >
                                    {canSort ? (
                                        <button
                                            className={styles.sortButton}
                                            type="button"
                                            onClick={() => toggleSort(column)}
                                            // For plain-text headers the label names the
                                            // column and the next sort state. For rich
                                            // headers, omit aria-label so the header
                                            // text itself stays in the accessible name,
                                            // extended by the visually hidden suffix.
                                            aria-label={typeof column.header === "string" || typeof column.header === "number"
                                                ? `${columnLabel(column)}, ${nextSortState}`
                                                : undefined}
                                        >
                                            {column.header}
                                            <span className={styles.srOnly}>, {nextSortState}</span>
                                            <span aria-hidden="true">{active ? currentSorting?.direction === "asc" ? "↑" : "↓" : "↕"}</span>
                                        </button>
                                    ) : column.header}
                                </TableHead>
                            );
                        })}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow>
                            <TableCell colSpan={statusColSpan}>
                                <span className={styles.status} role="status">Loading…</span>
                            </TableCell>
                        </TableRow>
                    ) : visibleRows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={statusColSpan}>
                                <span className={styles.status}>{emptyState}</span>
                            </TableCell>
                        </TableRow>
                    ) : visibleRows.map((row, rowIndex) => {
                        const absoluteIndex = clampedPageIndex * pageSize + rowIndex;
                        const id = identify(row, absoluteIndex);
                        return (
                            <TableRow key={id} data-state={currentSelection[id] ? "selected" : undefined}>
                                {selectable ? (
                                    <TableCell className={styles.selectionCell}>
                                        <Checkbox
                                            checked={Boolean(currentSelection[id])}
                                            onCheckedChange={(checked) => toggleRow(id, checked === true)}
                                            aria-label={`Select row ${rowLabel(row, absoluteIndex, id)}`}
                                        />
                                    </TableCell>
                                ) : null}
                                {visibleColumns.map((column) => (
                                    <TableCell
                                        key={column.id}
                                        data-align={column.align ?? "start"}
                                    >
                                        {column.cell ? column.cell(row, absoluteIndex) : column.accessor ? column.accessor(row) : null}
                                    </TableCell>
                                ))}
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
            <div className={styles.pagination} data-slot="data-table-pagination">
                <span className={styles.range}>
                    {startRow}–{endRow} of {rangeTotal ?? endRow}
                </span>
                <label className={styles.pageSize}>
                    <span>Rows per page</span>
                    <select
                        value={pageSize}
                        onChange={(event) => updatePagination({ pageIndex: 0, pageSize: Number(event.currentTarget.value) })}
                    >
                        {availablePageSizeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                </label>
                <button
                    className={styles.pageButton}
                    type="button"
                    disabled={clampedPageIndex <= 0}
                    onClick={() => updatePagination({ pageSize, pageIndex: Math.max(0, clampedPageIndex - 1) })}
                    aria-label="Previous page"
                >
                    ‹
                </button>
                <span className={styles.pageNumber}>
                    {clampedPageIndex + 1} / {calculatedPageCount}
                </span>
                <button
                    className={styles.pageButton}
                    type="button"
                    disabled={clampedPageIndex >= calculatedPageCount - 1}
                    onClick={() => updatePagination({ pageSize, pageIndex: Math.min(calculatedPageCount - 1, clampedPageIndex + 1) })}
                    aria-label="Next page"
                >
                    ›
                </button>
            </div>
        </div>
    );
}
