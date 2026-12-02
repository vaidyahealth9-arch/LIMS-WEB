import React from 'react';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const normalizedStatus = String(status || '')
        .toUpperCase()
        .replace(/-/g, '_')
        .replace(/\s+/g, '_');

    const statusClasses: Record<string, string> = {
        PLANNED: 'bg-gray-100 text-gray-800',
        ARRIVED: 'bg-blue-100 text-blue-800',
        IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
        PENDING_VERIFICATION: 'bg-amber-100 text-amber-800 border border-amber-200',
        APPROVED: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
        FINISHED: 'bg-green-100 text-green-800',
        COMPLETED: 'bg-gray-200 text-gray-700 font-bold',
        CANCELLED: 'bg-red-100 text-red-800',
    };

    const formattedStatus = normalizedStatus
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (l) => l.toUpperCase());

    return (
        <span
            className={`px-2.5 py-0.5 inline-flex text-[11px] leading-5 font-bold rounded-full whitespace-nowrap ${
                statusClasses[normalizedStatus] || 'bg-gray-100 text-gray-800'
            }`}
        >
            {formattedStatus}
        </span>
    );
};
