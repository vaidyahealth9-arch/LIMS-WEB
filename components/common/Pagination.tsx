import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (newPage: number) => void;
    totalItems?: number;
    pageSize?: number;
    className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
    currentPage,
    totalPages,
    onPageChange,
    totalItems,
    pageSize = 10,
    className = '',
}) => {
    if (totalPages <= 1) return null;

    const canPrev = currentPage > 1;
    const canNext = currentPage < totalPages;

    return (
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 py-3 px-4 bg-white border-t border-slate-200 text-xs text-slate-500 ${className}`}>
            <div>
                {totalItems !== undefined ? (
                    <span>
                        Showing <strong className="text-slate-800">{(currentPage - 1) * pageSize + 1}</strong> to{' '}
                        <strong className="text-slate-800">{Math.min(currentPage * pageSize, totalItems)}</strong> of{' '}
                        <strong className="text-slate-800">{totalItems}</strong> entries
                    </span>
                ) : (
                    <span>
                        Page <strong className="text-slate-800">{currentPage}</strong> of{' '}
                        <strong className="text-slate-800">{totalPages}</strong>
                    </span>
                )}
            </div>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={!canPrev}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                </button>

                <div className="flex items-center gap-1 px-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum = i + 1;
                        if (totalPages > 5 && currentPage > 3) {
                            pageNum = currentPage - 3 + i;
                            if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                        }
                        const isCurrent = pageNum === currentPage;

                        return (
                            <button
                                key={pageNum}
                                type="button"
                                onClick={() => onPageChange(pageNum)}
                                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                                    isCurrent
                                        ? 'bg-cyan-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {pageNum}
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    disabled={!canNext}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
};

export default Pagination;
