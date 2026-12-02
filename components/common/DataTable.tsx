import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    ArrowDown,
    ArrowUp,
    Check,
    Filter,
    Search,
    X,
} from 'lucide-react';

export type SortDirection = 'asc' | 'desc' | null;

export interface ColumnSortState {
    key: string;
    direction: Exclude<SortDirection, null>;
}

export interface ColumnFilterState {
    /** Text typed in the column filter search box when applied as a text filter, or undefined. */
    searchText?: string;
    /** Explicit list of selected values; undefined means "all values allowed (no filter)". */
    selectedValues?: string[];
}

export interface DataTableColumn<T> {
    key: string;
    header: string;
    align?: 'left' | 'right' | 'center';
    width?: string;
    headerClassName?: string;
    cellClassName?: string;
    render: (row: T, index: number) => React.ReactNode;
    /**
     * Enable Excel-style column filter popover. Defaults to true when `filterValue` is provided.
     * Set to `false` for action/progress columns.
     */
    filterable?: boolean;
    /**
     * Enable Sort A-Z / Z-A in the column header popover. Defaults to true when `sortValue` or `filterValue` is provided.
     */
    sortable?: boolean;
    /**
     * Extracts string value(s) for unique-value checkboxes and text search in the column filter.
     * Returning an array (e.g. `row.tests`) lets users filter by any individual item.
     */
    filterValue?: (row: T) => string | string[] | number | null | undefined;
    /**
     * Extracts comparable value for sorting. Falls back to `filterValue` if omitted.
     */
    sortValue?: (row: T) => string | number | Date | null | undefined;
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    rows: T[];
    rowKey: (row: T, index: number) => string;
    isLoading?: boolean;
    loadingText?: string;
    emptyState?: React.ReactNode;
    emptyTitle?: string;
    emptySubtitle?: string;
    onRowClick?: (row: T) => void;
    onRowKeyDown?: (e: React.KeyboardEvent<HTMLTableRowElement>, row: T) => void;
    rowTitle?: (row: T) => string | undefined;
    rowRole?: string;
    rowTabIndex?: number;
    className?: string;
    tableClassName?: string;
    rowClassName?: (row: T, index: number) => string;
    striped?: boolean;
    compact?: boolean;
    /** Optional callback when column filters change (useful for future server-side integration). */
    onColumnFilterChange?: (filters: Record<string, ColumnFilterState>) => void;
    /** Optional callback when column sort changes. */
    onSortChange?: (sort: ColumnSortState | null) => void;
}

const BLANK_VALUE_TOKEN = '__BLANK__';
const BLANK_LABEL = '(Blanks)';

const alignMap: Record<'left' | 'right' | 'center', string> = {
    left: 'text-left',
    right: 'text-right',
    center: 'text-center',
};

const justifyMap: Record<'left' | 'right' | 'center', string> = {
    left: 'justify-start',
    right: 'justify-end',
    center: 'justify-center',
};

/**
 * Normalizes a column's `filterValue` output into an array of trimmed string tokens.
 */
export function extractFilterTokens<T>(
    row: T,
    filterValue?: DataTableColumn<T>['filterValue'],
): string[] {
    if (!filterValue) return [];
    const raw = filterValue(row);
    if (raw === null || raw === undefined) return [BLANK_VALUE_TOKEN];
    if (Array.isArray(raw)) {
        const cleaned = raw
            .map((v) => String(v ?? '').trim())
            .filter((v) => v.length > 0);
        return cleaned.length > 0 ? cleaned : [BLANK_VALUE_TOKEN];
    }
    const str = String(raw).trim();
    return str.length > 0 ? [str] : [BLANK_VALUE_TOKEN];
}

/**
 * Computes sorted unique filter values for a column across all rows.
 */
export function getUniqueColumnValues<T>(
    rows: T[],
    filterValue?: DataTableColumn<T>['filterValue'],
): string[] {
    if (!filterValue) return [];
    const set = new Set<string>();
    for (const row of rows) {
        for (const token of extractFilterTokens(row, filterValue)) {
            set.add(token);
        }
    }
    return Array.from(set).sort((a, b) => {
        if (a === BLANK_VALUE_TOKEN) return 1;
        if (b === BLANK_VALUE_TOKEN) return -1;
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });
}

/**
 * Applies active column filters and sorting to `rows`.
 */
export function applyColumnFiltersAndSort<T>(
    rows: T[],
    columns: DataTableColumn<T>[],
    filters: Record<string, ColumnFilterState>,
    sort: ColumnSortState | null,
): T[] {
    const activeFilterEntries = Object.entries(filters).filter(([, state]) => {
        const hasSelected = state.selectedValues !== undefined;
        const hasSearch = Boolean(state.searchText && state.searchText.trim().length > 0);
        return hasSelected || hasSearch;
    });

    let result = rows;

    if (activeFilterEntries.length > 0) {
        const colMap = new Map(columns.map((c) => [c.key, c]));
        result = rows.filter((row) => {
            for (const [colKey, state] of activeFilterEntries) {
                const col = colMap.get(colKey);
                if (!col || !col.filterValue) continue;
                const tokens = extractFilterTokens(row, col.filterValue);

                if (state.selectedValues !== undefined) {
                    const selectedSet = new Set(state.selectedValues);
                    const matchesSelected = tokens.some((t) => selectedSet.has(t));
                    if (!matchesSelected) return false;
                }

                if (state.searchText && state.searchText.trim().length > 0) {
                    const needle = state.searchText.trim().toLowerCase();
                    const matchesText = tokens.some((t) => {
                        const label = t === BLANK_VALUE_TOKEN ? BLANK_LABEL : t;
                        return label.toLowerCase().includes(needle);
                    });
                    if (!matchesText) return false;
                }
            }
            return true;
        });
    }

    if (sort) {
        const sortCol = columns.find((c) => c.key === sort.key);
        const extractor = sortCol?.sortValue ?? sortCol?.filterValue;
        if (extractor) {
            result = [...result].sort((a, b) => {
                const valA = extractor(a);
                const valB = extractor(b);

                const norm = (v: unknown): string | number => {
                    if (v === null || v === undefined) return '';
                    if (v instanceof Date) return v.getTime();
                    if (typeof v === 'number') return Number.isNaN(v) ? 0 : v;
                    if (Array.isArray(v)) return v.join(', ');
                    return String(v);
                };

                const nA = norm(valA);
                const nB = norm(valB);

                let cmp = 0;
                if (typeof nA === 'number' && typeof nB === 'number') {
                    cmp = nA - nB;
                } else {
                    cmp = String(nA).localeCompare(String(nB), undefined, {
                        numeric: true,
                        sensitivity: 'base',
                    });
                }

                return sort.direction === 'asc' ? cmp : -cmp;
            });
        }
    }

    return result;
}

interface PopoverPosition {
    top: number;
    left: number;
}

/**
 * Common modular DataTable with Excel-style per-column filter & sort popovers.
 */
export function DataTable<T>({
    columns,
    rows,
    rowKey,
    isLoading = false,
    loadingText = 'Loading records...',
    emptyState,
    emptyTitle = 'No records found',
    emptySubtitle = 'Try adjusting your search or filters.',
    onRowClick,
    onRowKeyDown,
    rowTitle,
    rowRole,
    rowTabIndex,
    className = '',
    tableClassName = '',
    rowClassName,
    striped = false,
    compact = false,
    onColumnFilterChange,
    onSortChange,
}: DataTableProps<T>) {
    const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilterState>>({});
    const [sortState, setSortState] = useState<ColumnSortState | null>(null);
    const [openColKey, setOpenColKey] = useState<string | null>(null);
    const [popoverPos, setPopoverPos] = useState<PopoverPosition>({ top: 0, left: 0 });

    // Draft state inside the open Excel popover
    const [draftSearch, setDraftSearch] = useState('');
    const [draftSelected, setDraftSelected] = useState<Set<string>>(new Set());

    const popoverRef = useRef<HTMLDivElement | null>(null);
    const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const activeColumn = useMemo(
        () => columns.find((c) => c.key === openColKey) ?? null,
        [columns, openColKey],
    );

    const uniqueValuesForOpenCol = useMemo(() => {
        if (!activeColumn?.filterValue) return [];
        return getUniqueColumnValues(rows, activeColumn.filterValue);
    }, [rows, activeColumn]);

    const filteredUniqueValues = useMemo(() => {
        const q = draftSearch.trim().toLowerCase();
        if (!q) return uniqueValuesForOpenCol;
        return uniqueValuesForOpenCol.filter((v) => {
            const label = v === BLANK_VALUE_TOKEN ? BLANK_LABEL : v;
            return label.toLowerCase().includes(q);
        });
    }, [uniqueValuesForOpenCol, draftSearch]);

    const processedRows = useMemo(
        () => applyColumnFiltersAndSort(rows, columns, columnFilters, sortState),
        [rows, columns, columnFilters, sortState],
    );

    const activeFilterCount = useMemo(
        () =>
            Object.values(columnFilters).filter(
                (f) => f.selectedValues !== undefined || Boolean(f.searchText?.trim()),
            ).length,
        [columnFilters],
    );

    const openPopover = (col: DataTableColumn<T>, buttonEl: HTMLButtonElement) => {
        if (openColKey === col.key) {
            setOpenColKey(null);
            return;
        }

        const rect = buttonEl.getBoundingClientRect();
        const popoverWidth = 272;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        let left = rect.left;
        if (left + popoverWidth > viewportWidth - 12) {
            left = Math.max(12, rect.right - popoverWidth);
        }

        let top = rect.bottom + 6;
        if (top + 360 > viewportHeight - 12) {
            top = Math.max(12, rect.top - 360);
        }

        setPopoverPos({ top, left });

        const existing = columnFilters[col.key];
        const allVals = col.filterValue ? getUniqueColumnValues(rows, col.filterValue) : [];
        setDraftSearch(existing?.searchText ?? '');
        setDraftSelected(
            existing?.selectedValues !== undefined
                ? new Set(existing.selectedValues)
                : new Set(allVals),
        );
        setOpenColKey(col.key);
    };

    // Close popover on outside click or Escape
    useEffect(() => {
        if (!openColKey) return;

        const handleMouseDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (popoverRef.current?.contains(target)) return;
            const trigger = triggerRefs.current[openColKey];
            if (trigger?.contains(target)) return;
            setOpenColKey(null);
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpenColKey(null);
        };

        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [openColKey]);

    const updateFilters = (next: Record<string, ColumnFilterState>) => {
        setColumnFilters(next);
        onColumnFilterChange?.(next);
    };

    const updateSort = (next: ColumnSortState | null) => {
        setSortState(next);
        onSortChange?.(next);
    };

    const handleApplyPopover = () => {
        if (!activeColumn) return;
        const next = { ...columnFilters };
        const allSelected =
            uniqueValuesForOpenCol.length > 0 &&
            uniqueValuesForOpenCol.every((v) => draftSelected.has(v));
        const trimmedSearch = draftSearch.trim();

        if (allSelected && !trimmedSearch) {
            delete next[activeColumn.key];
        } else {
            next[activeColumn.key] = {
                selectedValues: allSelected ? undefined : Array.from(draftSelected),
                searchText: trimmedSearch || undefined,
            };
        }

        updateFilters(next);
        setOpenColKey(null);
    };

    const handleClearColumnFilter = (colKey: string) => {
        const next = { ...columnFilters };
        delete next[colKey];
        updateFilters(next);
        if (openColKey === colKey) {
            setOpenColKey(null);
        }
    };

    const handleClearAll = () => {
        updateFilters({});
        updateSort(null);
        setOpenColKey(null);
    };

    const toggleSortDirection = (colKey: string, dir: Exclude<SortDirection, null>) => {
        if (sortState?.key === colKey && sortState.direction === dir) {
            updateSort(null);
        } else {
            updateSort({ key: colKey, direction: dir });
        }
    };

    const cellPad = compact ? 'px-3 py-2.5' : 'px-4 py-3';
    const headPad = compact ? 'px-3 py-2.5' : 'px-4 py-3';

    return (
        <div className={`bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden ${className}`}>
            {(activeFilterCount > 0 || sortState) && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-cyan-50/70 border-b border-cyan-100 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-cyan-800">
                            Showing {processedRows.length} of {rows.length}
                        </span>
                        {Object.entries(columnFilters).map(([key, state]) => {
                            const col = columns.find((c) => c.key === key);
                            if (!col) return null;
                            const count = state.selectedValues?.length;
                            const text = state.searchText?.trim();
                            return (
                                <span
                                    key={key}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-cyan-200 text-cyan-800 font-medium"
                                >
                                    <span>{col.header}:</span>
                                    {text && <span className="font-semibold">"{text}"</span>}
                                    {count !== undefined && (
                                        <span className="font-semibold">{count} selected</span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleClearColumnFilter(key)}
                                        className="ml-0.5 text-cyan-600 hover:text-cyan-900"
                                        title={`Clear ${col.header} filter`}
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            );
                        })}
                        {sortState && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-teal-200 text-teal-800 font-medium">
                                <span>
                                    Sorted: {columns.find((c) => c.key === sortState.key)?.header} (
                                    {sortState.direction === 'asc' ? 'A→Z' : 'Z→A'})
                                </span>
                                <button
                                    type="button"
                                    onClick={() => updateSort(null)}
                                    className="ml-0.5 text-teal-600 hover:text-teal-900"
                                    title="Clear sort"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={handleClearAll}
                        className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 underline cursor-pointer"
                    >
                        Clear all
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="flex justify-center items-center py-12">
                    <svg className="animate-spin h-8 w-8 text-cyan-600" viewBox="0 0 24 24">
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                        />
                        <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                    </svg>
                    <span className="ml-3 text-gray-600">{loadingText}</span>
                </div>
            ) : rows.length === 0 ? (
                emptyState ?? (
                    <div className="text-center py-12 text-gray-500">
                        <p className="font-medium text-gray-700">{emptyTitle}</p>
                        {emptySubtitle && <p className="mt-1 text-sm text-gray-400">{emptySubtitle}</p>}
                    </div>
                )
            ) : processedRows.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <p className="font-medium text-gray-700">No rows match the active column filters</p>
                    <button
                        type="button"
                        onClick={handleClearAll}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 cursor-pointer"
                    >
                        <X className="w-3.5 h-3.5" />
                        Clear column filters
                    </button>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className={`min-w-full divide-y divide-gray-200 ${tableClassName}`}>
                        <thead className="bg-gradient-to-r from-cyan-50 to-teal-50">
                            <tr>
                                {columns.map((col) => {
                                    const align = col.align ?? 'left';
                                    const isFilterable = col.filterable !== false && Boolean(col.filterValue);
                                    const isSortable =
                                        col.sortable !== false && Boolean(col.sortValue ?? col.filterValue);
                                    const showMenu = isFilterable || isSortable;
                                    const colFilter = columnFilters[col.key];
                                    const isFiltered = Boolean(
                                        colFilter &&
                                            (colFilter.selectedValues !== undefined ||
                                                colFilter.searchText?.trim()),
                                    );
                                    const colSort =
                                        sortState?.key === col.key ? sortState.direction : null;

                                    return (
                                        <th
                                            key={col.key}
                                            scope="col"
                                            className={`${headPad} ${alignMap[align]} text-xs font-semibold text-gray-700 uppercase tracking-wider select-none ${col.width ?? ''} ${col.headerClassName ?? ''}`}
                                        >
                                            <div className={`inline-flex items-center gap-1.5 ${justifyMap[align]} w-full`}>
                                                <span>{col.header}</span>
                                                {showMenu && (
                                                    <button
                                                        ref={(el) => {
                                                            triggerRefs.current[col.key] = el;
                                                        }}
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openPopover(col, e.currentTarget);
                                                        }}
                                                        className={`inline-flex items-center justify-center p-1 rounded border transition-colors cursor-pointer ${
                                                            isFiltered || colSort
                                                                ? 'bg-cyan-100 text-cyan-700 border-cyan-300'
                                                                : 'bg-white/70 text-gray-400 border-transparent hover:text-gray-700 hover:bg-white hover:border-gray-200'
                                                        }`}
                                                        title={`Filter / sort ${col.header}`}
                                                        aria-label={`Filter ${col.header}`}
                                                    >
                                                        {colSort === 'asc' ? (
                                                            <ArrowUp className="w-3 h-3" />
                                                        ) : colSort === 'desc' ? (
                                                            <ArrowDown className="w-3 h-3" />
                                                        ) : (
                                                            <Filter className="w-3 h-3" />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {processedRows.map((row, idx) => (
                                <tr
                                    key={rowKey(row, idx)}
                                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                                    onKeyDown={onRowKeyDown ? (e) => onRowKeyDown(e, row) : undefined}
                                    role={rowRole}
                                    tabIndex={rowTabIndex}
                                    title={rowTitle ? rowTitle(row) : undefined}
                                    className={`transition-colors ${
                                        striped && idx % 2 !== 0 ? 'bg-slate-50/50' : ''
                                    } ${onRowClick ? 'hover:bg-cyan-50 cursor-pointer' : 'hover:bg-slate-50/70'} ${
                                        rowClassName ? rowClassName(row, idx) : ''
                                    }`}
                                >
                                    {columns.map((col) => (
                                        <td
                                            key={col.key}
                                            className={`${cellPad} ${alignMap[col.align ?? 'left']} ${col.cellClassName ?? ''}`}
                                        >
                                            {col.render(row, idx)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {openColKey &&
                activeColumn &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={popoverRef}
                        style={{ top: popoverPos.top, left: popoverPos.left }}
                        className="fixed z-50 w-72 bg-white border border-gray-200 rounded-xl shadow-xl p-3 text-xs text-gray-700"
                    >
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                            <span className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                                {activeColumn.header}
                            </span>
                            <button
                                type="button"
                                onClick={() => setOpenColKey(null)}
                                className="text-gray-400 hover:text-gray-600 p-0.5 rounded"
                                aria-label="Close filter"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {activeColumn.sortable !== false &&
                            Boolean(activeColumn.sortValue ?? activeColumn.filterValue) && (
                                <div className="flex gap-1.5 mb-2.5">
                                    <button
                                        type="button"
                                        onClick={() => toggleSortDirection(activeColumn.key, 'asc')}
                                        className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
                                            sortState?.key === activeColumn.key &&
                                            sortState.direction === 'asc'
                                                ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                                                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                    >
                                        <ArrowUp className="w-3 h-3" />
                                        Sort A → Z
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleSortDirection(activeColumn.key, 'desc')}
                                        className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
                                            sortState?.key === activeColumn.key &&
                                            sortState.direction === 'desc'
                                                ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                                                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                    >
                                        <ArrowDown className="w-3 h-3" />
                                        Sort Z → A
                                    </button>
                                </div>
                            )}

                        {activeColumn.filterable !== false && activeColumn.filterValue && (
                            <>
                                <div className="relative mb-2">
                                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={draftSearch}
                                        onChange={(e) => setDraftSearch(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleApplyPopover();
                                            }
                                        }}
                                        placeholder="Search in column..."
                                        autoFocus
                                        className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500 focus:bg-white"
                                    />
                                    {draftSearch && (
                                        <button
                                            type="button"
                                            onClick={() => setDraftSearch('')}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            aria-label="Clear search"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center justify-between text-[11px] mb-1.5 px-0.5">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const next = new Set(draftSelected);
                                                filteredUniqueValues.forEach((v) => next.add(v));
                                                setDraftSelected(next);
                                            }}
                                            className="text-cyan-700 hover:text-cyan-900 font-semibold cursor-pointer"
                                        >
                                            Select All
                                        </button>
                                        <span className="text-gray-300">|</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const next = new Set(draftSelected);
                                                filteredUniqueValues.forEach((v) => next.delete(v));
                                                setDraftSelected(next);
                                            }}
                                            className="text-gray-500 hover:text-gray-800 font-semibold cursor-pointer"
                                        >
                                            Deselect All
                                        </button>
                                    </div>
                                    <span className="text-gray-400">
                                        {draftSelected.size}/{uniqueValuesForOpenCol.length}
                                    </span>
                                </div>

                                <div className="max-h-44 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50 mb-2.5">
                                    {filteredUniqueValues.length === 0 ? (
                                        <div className="py-4 text-center text-gray-400">
                                            No matching values
                                        </div>
                                    ) : (
                                        filteredUniqueValues.map((val) => {
                                            const checked = draftSelected.has(val);
                                            const label = val === BLANK_VALUE_TOKEN ? BLANK_LABEL : val;
                                            return (
                                                <label
                                                    key={val}
                                                    className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-cyan-50/60 cursor-pointer"
                                                >
                                                    <span
                                                        className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${
                                                            checked
                                                                ? 'bg-cyan-600 border-cyan-600 text-white'
                                                                : 'bg-white border-gray-300'
                                                        }`}
                                                    >
                                                        {checked && <Check className="w-3 h-3" />}
                                                    </span>
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => {
                                                            const next = new Set(draftSelected);
                                                            if (checked) next.delete(val);
                                                            else next.add(val);
                                                            setDraftSelected(next);
                                                        }}
                                                        className="sr-only"
                                                    />
                                                    <span className="truncate text-gray-700" title={label}>
                                                        {label}
                                                    </span>
                                                </label>
                                            );
                                        })
                                    )}
                                </div>
                            </>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => handleClearColumnFilter(activeColumn.key)}
                                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium cursor-pointer"
                            >
                                Clear Filter
                            </button>
                            <button
                                type="button"
                                onClick={handleApplyPopover}
                                className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white hover:bg-cyan-700 font-semibold cursor-pointer"
                            >
                                Apply
                            </button>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}

export default DataTable;
