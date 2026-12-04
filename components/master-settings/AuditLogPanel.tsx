import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { History, Search, RefreshCw, Download } from 'lucide-react';
import { ActivityLogEntry, searchAuditLogs } from '../../services/api';
import { ActivityDiffTable, ActivityMetadataGrid } from '../activity';
import DataTable, { DataTableColumn } from '../common/DataTable';
import { Pagination } from '../common';

const SEVERITY_STYLES: Record<string, string> = {
    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
    SENSITIVE: 'bg-amber-50 text-amber-700 border-amber-200',
    INFO: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const AuditLogPanel: React.FC = () => {
    const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [searchText, setSearchText] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [selectedLog, setSelectedLog] = useState<ActivityLogEntry | null>(null);

    const fetchLogs = useCallback(
        async (targetPage: number) => {
            setLoading(true);
            setError(null);
            try {
                const res = await searchAuditLogs({
                    search: searchText.trim() || undefined,
                    fromDate: fromDate ? `${fromDate}T00:00:00Z` : undefined,
                    toDate: toDate ? `${toDate}T23:59:59Z` : undefined,
                    page: Math.max(0, targetPage - 1),
                    size: 25,
                });
                setLogs(res.content || []);
                setPage((res.number ?? 0) + 1);
                setTotalPages(res.totalPages ?? 1);
                setTotalElements(res.totalElements ?? 0);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
            } finally {
                setLoading(false);
            }
        },
        [searchText, fromDate, toDate]
    );

    useEffect(() => {
        fetchLogs(1);
    }, [fetchLogs]);

    const handleExportCsv = () => {
        const headers = ['Timestamp', 'Actor', 'Role', 'Module', 'Action', 'Severity', 'Entity', 'Summary', 'IP'];
        const rows = logs.map((l) => [
            l.createdAt,
            l.actorUsername,
            l.actorRole || '',
            l.module,
            l.actionCode,
            l.severity,
            `${l.entityType}:${l.entityDisplay || l.entityId}`,
            `"${(l.summary || '').replace(/"/g, '""')}"`,
            l.ipAddress || '',
        ]);
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lims_audit_log_page_${page}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const columns = useMemo<DataTableColumn<ActivityLogEntry>[]>(
        () => [
            {
                key: 'createdAt',
                header: 'When',
                sortable: true,
                sortValue: (row) => new Date(row.createdAt),
                render: (row) => (
                    <span className="whitespace-nowrap text-xs text-slate-600">
                        {new Date(row.createdAt).toLocaleString()}
                    </span>
                ),
            },
            {
                key: 'actorUsername',
                header: 'Actor',
                filterable: true,
                sortable: true,
                filterValue: (row) => row.actorUsername,
                sortValue: (row) => row.actorUsername,
                render: (row) => (
                    <div>
                        <div className="font-semibold text-xs text-slate-800">{row.actorUsername}</div>
                        {row.actorRole && <div className="text-[10px] text-slate-500">{row.actorRole}</div>}
                    </div>
                ),
            },
            {
                key: 'module',
                header: 'Module',
                filterable: true,
                sortable: true,
                filterValue: (row) => row.module,
                sortValue: (row) => row.module,
                render: (row) => <span className="text-[11px] font-medium text-slate-600">{row.module}</span>,
            },
            {
                key: 'actionCode',
                header: 'Action',
                filterable: true,
                sortable: true,
                filterValue: (row) => row.actionCode,
                sortValue: (row) => row.actionCode,
                render: (row) => (
                    <span className="font-mono text-[11px] font-semibold text-slate-800">{row.actionCode}</span>
                ),
            },
            {
                key: 'summary',
                header: 'Summary',
                filterable: true,
                filterValue: (row) => row.summary,
                render: (row) => <span className="text-xs text-slate-800 line-clamp-2">{row.summary}</span>,
            },
            {
                key: 'severity',
                header: 'Severity',
                filterable: true,
                sortable: true,
                filterValue: (row) => row.severity,
                sortValue: (row) => row.severity,
                render: (row) => (
                    <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                            SEVERITY_STYLES[row.severity] || SEVERITY_STYLES.INFO
                        }`}
                    >
                        {row.severity}
                    </span>
                ),
            },
        ],
        []
    );

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                        <History className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900">Activity & NABL Audit Log</h3>
                        <p className="text-xs text-slate-500">
                            Click any column header to filter or sort, or click a row to inspect diffs ({totalElements} records)
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={logs.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer disabled:opacity-50"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                    </button>
                    <button
                        type="button"
                        onClick={() => fetchLogs(page)}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-700 rounded-xl cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative sm:col-span-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Search summary, user, order/invoice ID..."
                        className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="w-1/2 px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                        title="From date"
                    />
                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="w-1/2 px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                        title="To date"
                    />
                </div>
            </div>

            {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>
            )}

            <DataTable
                columns={columns}
                rows={logs}
                rowKey={(row) => String(row.id)}
                isLoading={loading}
                loadingText="Loading audit events..."
                emptyTitle="No audit events found"
                emptySubtitle="Try adjusting your date range or column filters."
                onRowClick={(row) => setSelectedLog((prev) => (prev?.id === row.id ? null : row))}
                isRowExpanded={(row) => selectedLog?.id === row.id}
                renderExpandedRow={(row) => (
                    <div className="space-y-2">
                        <div className="flex flex-wrap gap-4 text-[11px] text-slate-600">
                            <span><strong>Entity:</strong> {row.entityType} ({row.entityDisplay || row.entityId})</span>
                            {row.ipAddress && <span><strong>IP:</strong> {row.ipAddress}</span>}
                            {row.requestId && <span><strong>Request ID:</strong> <code className="text-[10px]">{row.requestId}</code></span>}
                        </div>
                        <ActivityDiffTable changes={row.changes} />
                        <ActivityMetadataGrid metadata={row.metadata} />
                    </div>
                )}
                rowTitle={() => 'Click to expand or collapse event details'}
                compact
            />

            <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => fetchLogs(p)}
                className="rounded-xl border border-slate-200"
            />
        </div>
    );
};

export default AuditLogPanel;
