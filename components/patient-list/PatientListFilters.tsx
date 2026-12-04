import React from 'react';
import { ChevronDown, ChevronUp, Filter, RotateCcw } from 'lucide-react';
import { DateRangePicker } from '../common';

export type EncounterStatusFilter = 'ALL' | 'ACTIVE' | 'VERIFICATION' | 'APPROVED' | 'COMPLETED';

interface PatientListFiltersProps {
    searchQuery: string;
    onSearchChange: (val: string) => void;
    statusFilter: EncounterStatusFilter;
    onStatusFilterChange: (val: EncounterStatusFilter) => void;
    startDate: string;
    endDate: string;
    onStartDateChange: (val: string) => void;
    onEndDateChange: (val: string) => void;
    onDatePreset: (preset: '7d' | '1m' | '3m' | 'all') => void;
    sortBy: string;
    sortDir: string;
    onSortChange: (sortBy: string, sortDir: string) => void;
    isExpanded: boolean;
    onToggleExpanded: () => void;
    filteredCount: number;
    onResetAll: () => void;
}

const STATUS_OPTIONS: Array<{ key: EncounterStatusFilter; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'VERIFICATION', label: 'Verification Pending' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'COMPLETED', label: 'Completed' },
];

export const PatientListFilters: React.FC<PatientListFiltersProps> = ({
    searchQuery,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    startDate,
    endDate,
    onStartDateChange,
    onEndDateChange,
    onDatePreset,
    sortBy,
    sortDir,
    onSortChange,
    isExpanded,
    onToggleExpanded,
    filteredCount,
    onResetAll,
}) => {
    const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== 'ALL' || startDate || endDate);
    const activeFilterCount =
        (searchQuery.trim() ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0) + (startDate || endDate ? 1 : 0);

    return (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all">
            <div className="p-3 flex items-center gap-2.5 flex-wrap bg-white">
                <div className="flex-1 min-w-[240px] relative">
                    <input
                        type="text"
                        placeholder="Search by name, phone, UHID, ABHA..."
                        className="w-full pl-8 pr-7 py-2 text-sm border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                    <svg className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 text-xs font-bold"
                        >
                            ✕
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onToggleExpanded}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                        isExpanded || hasActiveFilters
                            ? 'bg-cyan-50 text-cyan-800 border-cyan-300'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                >
                    <Filter className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                        <span className="px-1.5 py-0.2 bg-cyan-600 text-white text-[10px] font-bold rounded-full">
                            {activeFilterCount}
                        </span>
                    )}
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-gray-500" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-500" />}
                </button>

                {!isExpanded && statusFilter !== 'ALL' && (
                    <span className="inline-flex items-center gap-1 bg-cyan-100 text-cyan-800 px-2.5 py-1 rounded-full text-xs font-medium border border-cyan-200">
                        {statusFilter.replace('_', ' ')}
                        <button type="button" onClick={() => onStatusFilterChange('ALL')} className="hover:text-black font-bold">
                            ✕
                        </button>
                    </span>
                )}

                {!isExpanded && (startDate || endDate) && (
                    <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-mono font-medium border border-slate-200">
                        {startDate || '...'} → {endDate || '...'}
                        <button
                            type="button"
                            onClick={() => {
                                onStartDateChange('');
                                onEndDateChange('');
                            }}
                            className="hover:text-black font-bold"
                        >
                            ✕
                        </button>
                    </span>
                )}

                <div className="flex items-center bg-gradient-to-r from-cyan-50 to-teal-50 px-3 py-1.5 rounded-lg border border-cyan-200 whitespace-nowrap ml-auto">
                    <span className="text-xs text-gray-600">Total:</span>
                    <span className="ml-1.5 text-sm font-bold text-cyan-700 font-mono tabular-nums">{filteredCount}</span>
                    <span className="ml-1 text-xs text-gray-600">filtered</span>
                </div>
            </div>

            {isExpanded && (
                <div className="px-4 pb-3.5 pt-2 border-t border-gray-100 bg-slate-50/70 space-y-3">
                    <div className="flex items-center gap-3 flex-wrap">
                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onStartDateChange={onStartDateChange}
                            onEndDateChange={onEndDateChange}
                            onPresetSelect={(preset) => onDatePreset(preset === '30d' ? '1m' : preset)}
                        />

                        <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Sort:</span>
                            <select
                                value={`${sortBy}:${sortDir}`}
                                onChange={(e) => {
                                    const [by, dir] = e.target.value.split(':');
                                    onSortChange(by, dir);
                                }}
                                className="px-2.5 py-1.5 text-xs border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 font-semibold text-gray-600 bg-white cursor-pointer"
                            >
                                <option value="date:DESC">Latest First</option>
                                <option value="date:ASC">Oldest First</option>
                                <option value="name:ASC">Name A-Z</option>
                                <option value="name:DESC">Name Z-A</option>
                                <option value="status:ASC">Status A-Z</option>
                            </select>
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={onResetAll}
                                className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg font-medium transition-colors"
                                title="Reset all filters"
                            >
                                <RotateCcw className="w-3 h-3" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>

                    <div className="pt-2 border-t border-gray-200 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-500 font-semibold mr-1">Status:</span>
                        {STATUS_OPTIONS.map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => onStatusFilterChange(option.key)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                    statusFilter === option.key
                                        ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                                        : 'bg-white border-gray-300 text-gray-600 hover:border-cyan-300 hover:text-cyan-700'
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
