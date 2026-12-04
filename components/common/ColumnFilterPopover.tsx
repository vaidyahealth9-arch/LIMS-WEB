import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, Check, Search, X } from 'lucide-react';
import {
    BLANK_LABEL,
    BLANK_VALUE_TOKEN,
    type ColumnSortState,
    type DataTableColumn,
    type SortDirection,
} from './dataTableUtils';

interface ColumnFilterPopoverProps<T> {
    popoverRef: React.RefObject<HTMLDivElement | null>;
    position: { top: number; left: number };
    activeColumn: DataTableColumn<T>;
    sortState: ColumnSortState | null;
    draftSearch: string;
    onChangeDraftSearch: (val: string) => void;
    draftSelected: Set<string>;
    onChangeDraftSelected: (next: Set<string>) => void;
    uniqueValues: string[];
    filteredUniqueValues: string[];
    onToggleSort: (colKey: string, dir: Exclude<SortDirection, null>) => void;
    onApply: () => void;
    onClear: (colKey: string) => void;
    onClose: () => void;
}

export function ColumnFilterPopover<T>({
    popoverRef,
    position,
    activeColumn,
    sortState,
    draftSearch,
    onChangeDraftSearch,
    draftSelected,
    onChangeDraftSelected,
    uniqueValues,
    filteredUniqueValues,
    onToggleSort,
    onApply,
    onClear,
    onClose,
}: ColumnFilterPopoverProps<T>) {
    if (typeof document === 'undefined') return null;

    return createPortal(
        <div
            ref={popoverRef}
            style={{ top: position.top, left: position.left }}
            className="fixed z-50 w-72 bg-white border border-gray-200 rounded-xl shadow-xl p-3 text-xs text-gray-700"
        >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                <span className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                    {activeColumn.header}
                </span>
                <button
                    type="button"
                    onClick={onClose}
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
                            onClick={() => onToggleSort(activeColumn.key, 'asc')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
                                sortState?.key === activeColumn.key && sortState.direction === 'asc'
                                    ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                            }`}
                        >
                            <ArrowUp className="w-3 h-3" />
                            Sort A → Z
                        </button>
                        <button
                            type="button"
                            onClick={() => onToggleSort(activeColumn.key, 'desc')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
                                sortState?.key === activeColumn.key && sortState.direction === 'desc'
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
                            onChange={(e) => onChangeDraftSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onApply();
                                }
                            }}
                            placeholder="Search in column..."
                            autoFocus
                            className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500 focus:bg-white"
                        />
                        {draftSearch && (
                            <button
                                type="button"
                                onClick={() => onChangeDraftSearch('')}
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
                                    onChangeDraftSelected(next);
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
                                    onChangeDraftSelected(next);
                                }}
                                className="text-gray-500 hover:text-gray-800 font-semibold cursor-pointer"
                            >
                                Deselect All
                            </button>
                        </div>
                        <span className="text-gray-400">
                            {draftSelected.size}/{uniqueValues.length}
                        </span>
                    </div>

                    <div className="max-h-44 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50 mb-2.5">
                        {filteredUniqueValues.length === 0 ? (
                            <div className="py-4 text-center text-gray-400">No matching values</div>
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
                                                onChangeDraftSelected(next);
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
                    onClick={() => onClear(activeColumn.key)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium cursor-pointer"
                >
                    Clear Filter
                </button>
                <button
                    type="button"
                    onClick={onApply}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white hover:bg-cyan-700 font-semibold cursor-pointer"
                >
                    Apply
                </button>
            </div>
        </div>,
        document.body,
    );
}
