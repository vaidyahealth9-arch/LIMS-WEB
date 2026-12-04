import React from 'react';

interface ActivityDiffTableProps {
    changes?: Record<string, { before?: unknown; after?: unknown }> | null;
}

interface ActivityMetadataGridProps {
    metadata?: Record<string, unknown> | null;
}

const formatCellValue = (val: unknown): string => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
};

const formatFieldLabel = (key: string): string => {
    return key
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

export const ActivityDiffTable: React.FC<ActivityDiffTableProps> = ({ changes }) => {
    if (!changes || Object.keys(changes).length === 0) return null;

    return (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 overflow-hidden">
            <table className="w-full text-[11px] text-left">
                <thead className="bg-slate-100/90 text-slate-600 font-semibold">
                    <tr>
                        <th className="px-2.5 py-1.5 w-1/3">Field</th>
                        <th className="px-2.5 py-1.5 w-1/3">Before</th>
                        <th className="px-2.5 py-1.5 w-1/3">After</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                    {Object.entries(changes).map(([field, pair]) => (
                        <tr key={field} className="bg-white/80">
                            <td className="px-2.5 py-1.5 font-medium text-slate-700">{formatFieldLabel(field)}</td>
                            <td className="px-2.5 py-1.5 text-rose-700 break-all">
                                {formatCellValue(pair?.before)}
                            </td>
                            <td className="px-2.5 py-1.5 text-emerald-700 font-medium break-all">
                                {formatCellValue(pair?.after)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export const ActivityMetadataGrid: React.FC<ActivityMetadataGridProps> = ({ metadata }) => {
    if (!metadata || Object.keys(metadata).length === 0) return null;

    const entries = Object.entries(metadata).filter(([, v]) => v !== undefined && v !== null && v !== '');
    if (entries.length === 0) return null;

    return (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 overflow-hidden">
            <table className="w-full text-[11px] text-left">
                <thead className="bg-slate-100/90 text-slate-600 font-semibold">
                    <tr>
                        <th className="px-2.5 py-1.5 w-1/3">Detail</th>
                        <th className="px-2.5 py-1.5 w-2/3">Value</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                    {entries.map(([key, val]) => (
                        <tr key={key} className="bg-white/80">
                            <td className="px-2.5 py-1.5 font-medium text-slate-700">{formatFieldLabel(key)}</td>
                            <td className="px-2.5 py-1.5 text-slate-800 break-all">{formatCellValue(val)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
