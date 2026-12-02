import React from 'react';
import { Search, X } from 'lucide-react';

export interface BillFiltersBarProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    startDate: string;
    onStartDateChange: (value: string) => void;
    endDate: string;
    onEndDateChange: (value: string) => void;
    onDatePreset: (preset: '7d' | '1m' | '3m') => void;
    sortBy: string;
    sortDir: string;
    onSortChange: (sortBy: string, sortDir: string) => void;
}

export const BillFiltersBar: React.FC<BillFiltersBarProps> = ({
    searchQuery,
    onSearchChange,
    startDate,
    onStartDateChange,
    endDate,
    onEndDateChange,
    onDatePreset,
    sortBy,
    sortDir,
    onSortChange,
}) => {
    return (
        <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-cyan-100">
            <div className="flex items-center gap-3 flex-wrap">
                {/* Search */}
                <div className="flex-1 min-w-[240px] relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search by name, MRN, invoice..."
                        className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            title="Clear search"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                {/* Date Range */}
                <div className="flex items-center gap-2">
                    <input
                        type="date"
                        className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        value={startDate}
                        onChange={(e) => onStartDateChange(e.target.value)}
                    />
                    <span className="text-slate-400 font-semibold text-sm">→</span>
                    <input
                        type="date"
                        className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        value={endDate}
                        onChange={(e) => onEndDateChange(e.target.value)}
                    />
                </div>

                {/* Date Presets */}
                <div className="flex items-center gap-1.5">
                    {(['7d', '1m', '3m'] as const).map((preset) => (
                        <button
                            key={preset}
                            type="button"
                            onClick={() => onDatePreset(preset)}
                            className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 rounded-lg hover:bg-cyan-100 hover:text-cyan-900 border border-cyan-200 font-semibold transition-colors cursor-pointer"
                        >
                            {preset}
                        </button>
                    ))}
                </div>

                {/* Sort By */}
                <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-500 font-semibold whitespace-nowrap">Sort:</span>
                    <select
                        value={`${sortBy}:${sortDir}`}
                        onChange={(e) => {
                            const [by, dir] = e.target.value.split(':');
                            onSortChange(by, dir);
                        }}
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 font-semibold text-slate-700 bg-white cursor-pointer transition-all"
                    >
                        <option value="date:DESC">Latest First</option>
                        <option value="date:ASC">Oldest First</option>
                        <option value="name:ASC">Name A-Z</option>
                        <option value="name:DESC">Name Z-A</option>
                        <option value="amount:DESC">Amount (High to Low)</option>
                        <option value="amount:ASC">Amount (Low to High)</option>
                        <option value="status:ASC">Status</option>
                    </select>
                </div>
            </div>
        </div>
    );
};
