import React from 'react';
import type { Bill } from '../../types';

export interface BillStatusBadgeProps {
    status: Bill['status'] | 'UNPAID' | string;
    size?: 'sm' | 'md';
}

const STATUS_STYLES: Record<string, { classes: string; label: string }> = {
    PAID: {
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Paid',
    },
    PARTIALLY_PAID: {
        classes: 'bg-cyan-50 text-cyan-800 border-cyan-200',
        label: 'Partially Paid',
    },
    DUE: {
        classes: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'Due',
    },
    UNPAID: {
        classes: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'Unpaid',
    },
    CANCELLED: {
        classes: 'bg-slate-100 text-slate-600 border-slate-200',
        label: 'Cancelled',
    },
};

export const BillStatusBadge: React.FC<BillStatusBadgeProps> = ({ status, size = 'sm' }) => {
    const normalized = String(status || 'DUE').toUpperCase();
    const config = STATUS_STYLES[normalized] ?? {
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
        label: normalized.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase()),
    };

    const sizeClasses =
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

    return (
        <span
            className={`inline-flex items-center font-semibold rounded-full border leading-tight whitespace-nowrap ${sizeClasses} ${config.classes}`}
        >
            {config.label}
        </span>
    );
};
