import React, { useEffect, useState, useCallback } from 'react';
import { Clock, ChevronDown, ChevronRight, RefreshCw, ShieldAlert, Info } from 'lucide-react';
import { ActivityLogEntry, getEntityActivityTimeline } from '../../services/api';
import { ActivityDiffTable, ActivityMetadataGrid } from './ActivityDiffTable';

interface ActivityTimelineProps {
    entityType: string;
    entityId: string | number;
    pageSize?: number;
}

const SEVERITY_BADGE: Record<string, string> = {
    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
    SENSITIVE: 'bg-amber-50 text-amber-700 border-amber-200',
    INFO: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
    entityType,
    entityId,
    pageSize = 20,
}) => {
    const [items, setItems] = useState<ActivityLogEntry[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

    const loadTimeline = useCallback(
        async (targetPage: number, append: boolean) => {
            if (!entityType || entityId === undefined || entityId === null || entityId === '') return;
            setLoading(true);
            setError(null);
            try {
                const res = await getEntityActivityTimeline(entityType, entityId, targetPage, pageSize);
                setItems((prev) => (append ? [...prev, ...(res.content || [])] : res.content || []));
                setPage(res.number ?? targetPage);
                setTotalPages(res.totalPages ?? 1);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load activity timeline.');
            } finally {
                setLoading(false);
            }
        },
        [entityType, entityId, pageSize]
    );

    useEffect(() => {
        setExpandedIds({});
        loadTimeline(0, false);
    }, [loadTimeline]);

    const toggleExpand = (id: number) => {
        setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Activity History</span>
                </div>
                <button
                    type="button"
                    onClick={() => loadTimeline(0, false)}
                    disabled={loading}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                >
                    <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {error}
                </div>
            )}

            {!loading && !error && items.length === 0 && (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                    No activity recorded yet for this record.
                </div>
            )}

            <div className="relative pl-4 border-l-2 border-slate-200 space-y-3">
                {items.map((item) => {
                    const hasChanges = Boolean(item.changes && Object.keys(item.changes).length > 0);
                    const hasMeta = Boolean(item.metadata && Object.keys(item.metadata).length > 0);
                    const isExpandable = hasChanges || hasMeta;
                    const isExpanded = Boolean(expandedIds[item.id]);
                    const badgeClass = SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.INFO;

                    return (
                        <div key={item.id} className="relative bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs">
                            <span className="absolute -left-[21px] top-4 w-2.5 h-2.5 rounded-full bg-cyan-600 ring-4 ring-white" />

                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-slate-900">{item.summary}</p>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                        <span className="font-medium text-slate-700">{item.actorUsername}</span>
                                        {item.actorRole && (
                                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium text-[10px]">
                                                {item.actorRole}
                                            </span>
                                        )}
                                        <span>•</span>
                                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                                    </div>
                                </div>

                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeClass}`}>
                                    {item.severity === 'CRITICAL' ? (
                                        <ShieldAlert className="w-2.5 h-2.5" />
                                    ) : (
                                        <Info className="w-2.5 h-2.5" />
                                    )}
                                    {item.actionCode}
                                </span>
                            </div>

                            {isExpandable && (
                                <div className="mt-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleExpand(item.id)}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 hover:text-cyan-800 cursor-pointer"
                                    >
                                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                        {isExpanded ? 'Hide details' : 'View details'}
                                    </button>
                                    {isExpanded && (
                                        <div className="mt-1.5 space-y-2">
                                            <ActivityDiffTable changes={item.changes} />
                                            <ActivityMetadataGrid metadata={item.metadata} />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {page + 1 < totalPages && (
                <div className="pt-1 text-center">
                    <button
                        type="button"
                        onClick={() => loadTimeline(page + 1, true)}
                        disabled={loading}
                        className="px-3 py-1.5 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg transition-colors cursor-pointer"
                    >
                        {loading ? 'Loading...' : 'Load older activity'}
                    </button>
                </div>
            )}
        </div>
    );
};
