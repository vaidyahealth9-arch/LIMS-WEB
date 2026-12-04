import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Filter, X } from 'lucide-react';
import {
    BLANK_LABEL,
    BLANK_VALUE_TOKEN,
    applyColumnFiltersAndSort,
    extractFilterTokens,
    getUniqueColumnValues,
    type ColumnFilterState,
    type ColumnSortState,
    type DataTableColumn,
    type DataTableProps,
    type SortDirection,
} from './dataTableUtils';
import { ColumnFilterPopover } from './ColumnFilterPopover';

export {
    applyColumnFiltersAndSort,
    extractFilterTokens,
    getUniqueColumnValues,
    type ColumnFilterState,
    type ColumnSortState,
    type DataTableColumn,
    type DataTableProps,
    type SortDirection,
};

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
    isRowExpanded,
    renderExpandedRow,
}: DataTableProps<T>) {
    const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilterState>>({});
    const [sortState, setSortState] = useState<ColumnSortState | null>(null);
    const [openColKey, setOpenColKey] = useState<string | null>(null);
    const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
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
        let left = rect.left;
        if (left + popoverWidth > window.innerWidth - 12) {
            left = Math.max(12, rect.right - popoverWidth);
        }
        let top = rect.bottom + 6;
        if (top + 360 > window.innerHeight - 12) {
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

    useEffect(() => {
        if (!openColKey) return;
        const handleMouseDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (popoverRef.current?.contains(target)) return;
            if (triggerRefs.current[openColKey]?.contains(target)) return;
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
        if (openColKey === colKey) setOpenColKey(null);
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
                                    {count !== undefined && <span className="font-semibold">{count} selected</span>}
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
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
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
                                    const isSortable = col.sortable !== false && Boolean(col.sortValue ?? col.filterValue);
                                    const colFilter = columnFilters[col.key];
                                    const isFiltered = Boolean(
                                        colFilter && (colFilter.selectedValues !== undefined || colFilter.searchText?.trim()),
                                    );
                                    const colSort = sortState?.key === col.key ? sortState.direction : null;

                                    return (
                                        <th
                                            key={col.key}
                                            scope="col"
                                            className={`${headPad} ${alignMap[align]} text-xs font-semibold text-gray-700 uppercase tracking-wider select-none ${col.width ?? ''} ${col.headerClassName ?? ''}`}
                                        >
                                            <div className={`inline-flex items-center gap-1.5 ${justifyMap[align]} w-full`}>
                                                <span>{col.header}</span>
                                                {(isFilterable || isSortable) && (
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
                            {processedRows.map((row, idx) => {
                                const key = rowKey(row, idx);
                                const expanded = Boolean(isRowExpanded?.(row) && renderExpandedRow);
                                return (
                                    <React.Fragment key={key}>
                                        <tr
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
                                                <td key={col.key} className={`${cellPad} ${alignMap[col.align ?? 'left']} ${col.cellClassName ?? ''}`}>
                                                    {col.render(row, idx)}
                                                </td>
                                            ))}
                                        </tr>
                                        {expanded && renderExpandedRow && (
                                            <tr className="bg-cyan-50/35">
                                                <td colSpan={columns.length} className="px-4 py-3 border-t border-cyan-100">
                                                    {renderExpandedRow(row)}
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {openColKey && activeColumn && (
                <ColumnFilterPopover
                    popoverRef={popoverRef}
                    position={popoverPos}
                    activeColumn={activeColumn}
                    sortState={sortState}
                    draftSearch={draftSearch}
                    onChangeDraftSearch={setDraftSearch}
                    draftSelected={draftSelected}
                    onChangeDraftSelected={setDraftSelected}
                    uniqueValues={uniqueValuesForOpenCol}
                    filteredUniqueValues={filteredUniqueValues}
                    onToggleSort={toggleSortDirection}
                    onApply={handleApplyPopover}
                    onClear={handleClearColumnFilter}
                    onClose={() => setOpenColKey(null)}
                />
            )}
        </div>
    );
}

export default DataTable;
