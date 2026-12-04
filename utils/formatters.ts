/**
 * Shared formatting utilities for currency, dates, and CSV export across LIMS web.
 */

export const formatINR = (amount: number | string | null | undefined): string => {
    const numeric = Number(amount ?? 0);
    const safe = Number.isFinite(numeric) ? numeric : 0;
    return `₹${safe.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

export const formatDate = (
    value: string | Date | null | undefined,
    fallback = '—'
): string => {
    if (!value) return fallback;
    const parsed = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(parsed.getTime())) return fallback;
    return parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

export const formatDateTime = (
    value: string | Date | null | undefined,
    fallback = '—'
): string => {
    if (!value) return fallback;
    const parsed = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(parsed.getTime())) return fallback;
    return parsed.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const escapeCsv = (value: unknown): string => {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
};
