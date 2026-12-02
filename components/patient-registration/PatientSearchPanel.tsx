import React, { KeyboardEvent } from 'react';
import type { PatientRegistrationResponse } from '../../types';
import type { SearchFilter, SearchHistory } from './constants';

interface PatientSearchPanelProps {
    searchQuery: string;
    searchFilter: SearchFilter;
    searchResults: PatientRegistrationResponse[];
    isSearching: boolean;
    searchHistory: SearchHistory[];
    selectedResultIndex: number;
    searchError: string | null;
    currentPage: number;
    totalPages: number;
    onSearchChange: (value: string) => void;
    onClearSearch: () => void;
    onFilterChange: (filter: SearchFilter) => void;
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
    onSelectPatient: (patient: PatientRegistrationResponse) => void;
    onHoverResult: (index: number) => void;
    onHistoryClick: (history: SearchHistory) => void;
    onClearHistory: () => void;
    onPreviousPage: () => void;
    onNextPage: () => void;
}

const FILTER_OPTIONS: { value: SearchFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'name', label: 'Name' },
    { value: 'phone', label: 'Phone' },
    { value: 'uhid', label: 'UHID' },
    { value: 'aadhaar', label: 'Aadhaar' },
];

export const PatientSearchPanel: React.FC<PatientSearchPanelProps> = ({
    searchQuery,
    searchFilter,
    searchResults,
    isSearching,
    searchHistory,
    selectedResultIndex,
    searchError,
    currentPage,
    totalPages,
    onSearchChange,
    onClearSearch,
    onFilterChange,
    onKeyDown,
    onSelectPatient,
    onHoverResult,
    onHistoryClick,
    onClearHistory,
    onPreviousPage,
    onNextPage,
}) => {
    return (
        <div className="h-full bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between relative">
            <div>
                <div className="flex items-center justify-between mb-3">
                    <label
                        htmlFor="search-patient"
                        className="text-sm font-bold text-gray-800 flex items-center gap-2"
                    >
                        <svg className="w-4 h-4 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        Search Existing Patient
                    </label>
                    <span className="text-[11px] text-gray-500">Min 2 chars</span>
                </div>

                <div className="relative">
                    <input
                        type="text"
                        id="search-patient"
                        placeholder="Search by name, phone, UHID, or Aadhaar..."
                        className="w-full px-3.5 py-2 pr-9 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        onKeyDown={onKeyDown}
                    />
                    {isSearching && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}
                    {searchQuery && !isSearching && (
                        <button
                            type="button"
                            onClick={onClearSearch}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                    <span className="text-xs text-gray-500 mr-1">Filter:</span>
                    {FILTER_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => onFilterChange(option.value)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                searchFilter === option.value
                                    ? 'bg-cyan-600 text-white shadow-xs'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>

                {searchError && (
                    <div className="mt-2.5 px-3 py-2 bg-red-50 rounded-lg border border-red-200 text-xs text-red-700">
                        <span className="font-semibold">{searchError}</span>
                    </div>
                )}

                {searchHistory.length > 0 && !searchResults.length && searchQuery.length < 2 && !isSearching && (
                    <div className="mt-3 pt-2.5 border-t border-gray-100">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-semibold text-gray-600">Recent Searches</span>
                            <button
                                type="button"
                                onClick={onClearHistory}
                                className="text-[11px] font-medium text-cyan-700 hover:underline cursor-pointer"
                            >
                                Clear
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {searchHistory.slice(0, 5).map((history, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => onHistoryClick(history)}
                                    className="px-2.5 py-1 text-xs bg-gray-50 border border-gray-200 text-gray-700 rounded-md hover:border-cyan-400 hover:bg-cyan-50 transition-colors cursor-pointer"
                                >
                                    {history.query} <span className="text-gray-400">({history.filter})</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-cyan-200 rounded-xl shadow-xl overflow-hidden">
                    <ul className="max-h-60 overflow-y-auto divide-y divide-gray-100">
                        {searchResults.map((patient, index) => (
                            <li
                                key={patient.id}
                                className={`px-4 py-2.5 cursor-pointer transition-colors ${
                                    index === selectedResultIndex
                                        ? 'bg-cyan-50 border-l-4 border-cyan-600'
                                        : 'hover:bg-cyan-50/50'
                                }`}
                                onClick={() => onSelectPatient(patient)}
                                onMouseEnter={() => onHoverResult(index)}
                            >
                                <p className="text-sm font-semibold text-gray-800">
                                    {patient.firstName} {patient.lastName}
                                    {patient.isDependent && patient.relationship && (
                                        <span className="ml-2 text-[10px] bg-cyan-100 text-cyan-700 px-2 py-0.5 rounded-full uppercase">
                                            {patient.relationship}
                                        </span>
                                    )}
                                </p>
                                <p className="text-xs text-gray-600 mt-0.5 flex flex-wrap gap-x-3">
                                    <span>MRN: {patient.localMrnValue}</span>
                                    {patient.contactPhone && <span>Phone: {patient.contactPhone}</span>}
                                    {patient.contactEmail && <span>{patient.contactEmail}</span>}
                                </p>
                            </li>
                        ))}
                    </ul>
                    {totalPages > 1 && (
                        <div className="flex justify-between items-center px-3 py-2 border-t border-gray-100 bg-gray-50 text-xs">
                            <button
                                type="button"
                                onClick={onPreviousPage}
                                disabled={currentPage === 1}
                                className="px-3 py-1 font-semibold text-cyan-700 bg-white border border-cyan-200 rounded-md hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Previous
                            </button>
                            <span className="text-gray-600 font-medium">
                                Page {currentPage} of {totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={onNextPage}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1 font-semibold text-cyan-700 bg-white border border-cyan-200 rounded-md hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
