import type React from 'react';

export type SortDirection = 'asc' | 'desc' | null;

export interface ColumnSortState {
    key: string;
    direction: Exclude<SortDirection, null>;
}

export interface ColumnFilterState {
    searchText?: string;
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
    filterable?: boolean;
    sortable?: boolean;
    filterValue?: (row: T) => string | string[] | number | null | undefined;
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
    onColumnFilterChange?: (filters: Record<string, ColumnFilterState>) => void;
    onSortChange?: (sort: ColumnSortState | null) => void;
    isRowExpanded?: (row: T) => boolean;
    renderExpandedRow?: (row: T) => React.ReactNode;
}

export const BLANK_VALUE_TOKEN = '__BLANK__';
export const BLANK_LABEL = '(Blanks)';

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
