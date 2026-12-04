import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Stethoscope, ArrowRight } from 'lucide-react';
import { DataTable, type DataTableColumn } from '../common';
import type { DashboardTopReferrer, DashboardWorklistItem } from '../../types';
import { formatCurrency } from './dashboardUtils';

interface LabWorklistAndReferrersProps {
    worklist: DashboardWorklistItem[];
    topReferrers: DashboardTopReferrer[];
    isLoading: boolean;
    canAccessEntry: boolean;
}

const PRIORITY_STYLES: Record<string, string> = {
    stat: 'bg-rose-50 text-rose-700 border-rose-200',
    asap: 'bg-amber-50 text-amber-700 border-amber-200',
    urgent: 'bg-amber-50 text-amber-700 border-amber-200',
    routine: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const LabWorklistAndReferrers: React.FC<LabWorklistAndReferrersProps> = ({
    worklist,
    topReferrers,
    isLoading,
    canAccessEntry,
}) => {
    const navigate = useNavigate();

    const worklistColumns = useMemo<DataTableColumn<DashboardWorklistItem>[]>(() => [
        {
            key: 'patientName',
            header: 'Patient',
            sortValue: (row) => row.patientName,
            filterValue: (row) => row.patientName,
            render: (row) => (
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-cyan-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {row.patientName?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{row.patientName}</p>
                        {row.patientMrn && (
                            <p className="text-[11px] font-mono text-slate-400 truncate">{row.patientMrn}</p>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'orderCode',
            header: 'Order',
            sortValue: (row) => row.orderCode,
            filterValue: (row) => row.orderCode,
            render: (row) => (
                <span className="text-xs font-mono text-slate-700">#{row.orderCode}</span>
            ),
        },
        {
            key: 'testCount',
            header: 'Tests',
            align: 'center',
            sortValue: (row) => row.testCount,
            filterable: false,
            render: (row) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-700">
                    {row.testCount}
                </span>
            ),
        },
        {
            key: 'orderDate',
            header: 'Time',
            sortValue: (row) => (row.orderDate ? new Date(row.orderDate).getTime() : 0),
            filterable: false,
            render: (row) => (
                <span className="text-xs font-mono text-slate-500">
                    {row.orderDate
                        ? new Date(row.orderDate).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                          })
                        : '-'}
                </span>
            ),
        },
        {
            key: 'priority',
            header: 'Priority',
            align: 'right',
            sortValue: (row) => row.priority || 'routine',
            filterValue: (row) => (row.priority || 'routine').toUpperCase(),
            render: (row) => {
                const priorityKey = (row.priority || 'routine').toLowerCase();
                const badgeStyle = PRIORITY_STYLES[priorityKey] || PRIORITY_STYLES.routine;
                return (
                    <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide ${badgeStyle}`}
                    >
                        {priorityKey}
                    </span>
                );
            },
        },
    ], []);

    const referrerColumns = useMemo<DataTableColumn<DashboardTopReferrer>[]>(() => [
        {
            key: 'doctorName',
            header: 'Doctor / Clinic',
            sortValue: (row) => row.doctorName,
            filterValue: (row) => row.doctorName,
            render: (row) => (
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{row.doctorName}</p>
                    {row.clinicName && (
                        <p className="text-[11px] text-slate-500 truncate">{row.clinicName}</p>
                    )}
                </div>
            ),
        },
        {
            key: 'billCount',
            header: 'Bills',
            align: 'center',
            sortValue: (row) => row.billCount,
            filterable: false,
            render: (row) => (
                <span className="text-xs font-mono text-slate-600">{row.billCount}</span>
            ),
        },
        {
            key: 'totalRevenue',
            header: 'Revenue',
            align: 'right',
            sortValue: (row) => Number(row.totalRevenue || 0),
            filterable: false,
            render: (row) => (
                <span className="text-xs font-bold font-mono text-emerald-700">
                    {formatCurrency(row.totalRevenue)}
                </span>
            ),
        },
    ], []);

    return (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900">Active Lab Worklist</h3>
                        <p className="text-xs text-slate-500">
                            Pending orders prioritized by STAT / Urgent status
                        </p>
                    </div>
                    {canAccessEntry && (
                        <Link
                            to="/entry-verify"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                        >
                            Open Queue
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    )}
                </div>

                <DataTable
                    columns={worklistColumns}
                    rows={worklist}
                    rowKey={(row) => row.id}
                    isLoading={isLoading}
                    loadingText="Loading active lab worklist..."
                    emptyTitle="No active pending lab orders"
                    emptySubtitle="All current service requests have been completed."
                    compact
                    striped
                    onRowClick={canAccessEntry ? () => navigate('/entry-verify') : undefined}
                />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900">Top Referring Doctors</h3>
                        <p className="text-xs text-slate-500">By billed revenue in selected window</p>
                    </div>
                    <Stethoscope className="w-4 h-4 text-slate-400" />
                </div>

                <DataTable
                    columns={referrerColumns}
                    rows={topReferrers}
                    rowKey={(row, idx) => `${row.doctorName}-${idx}`}
                    isLoading={isLoading}
                    loadingText="Loading referring doctors..."
                    emptyTitle="No referral bills yet"
                    emptySubtitle="No referral-linked bills in this period."
                    compact
                    striped
                />
            </div>
        </div>
    );
};
