import React, { useState, useEffect, useCallback } from 'react';
import { Download, Search, RotateCcw, Users, FileSpreadsheet } from 'lucide-react';
import { exportPatientData, previewPatientData, type PatientExportRow } from '../services/api';
import { useNotifications } from '../services/NotificationContext';
import DataTable, { type DataTableColumn } from '../components/common/DataTable';
import { Pagination, DateRangePicker } from '../components/common';
import { formatINR } from '../utils/formatters';

const PAGE_SIZE = 10;
const formatCurrency = formatINR;

const PatientData: React.FC = () => {
    const { addNotification } = useNotifications();
    const [isExporting, setIsExporting] = useState(false);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [gender, setGender] = useState('ALL');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [rows, setRows] = useState<PatientExportRow[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(0);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const loadPreview = useCallback(async () => {
        setIsLoadingPreview(true);
        try {
            const response = await previewPatientData({
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                gender: gender === 'ALL' ? undefined : gender,
                search: debouncedSearch || undefined,
                page,
                size: PAGE_SIZE,
            });
            setRows(response.content || []);
            setTotalPages(response.totalPages || 0);
            setTotalElements(response.totalElements || 0);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to load patient preview';
            addNotification({
                type: 'error',
                title: 'Preview Load Failed',
                message,
                persist: false,
            });
        } finally {
            setIsLoadingPreview(false);
        }
    }, [startDate, endDate, gender, debouncedSearch, page, addNotification]);

    useEffect(() => {
        void loadPreview();
    }, [loadPreview]);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const blob = await exportPatientData({
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                gender: gender === 'ALL' ? undefined : gender,
                search: debouncedSearch || undefined,
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `patient_export_${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            addNotification({
                type: 'success',
                title: 'Export Successful',
                message: 'Filtered patient data has been exported.',
                persist: false,
            });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            addNotification({
                type: 'error',
                title: 'Export Failed',
                message: errorMessage,
                persist: true,
            });
        } finally {
            setIsExporting(false);
        }
    };

    const handleClearFilters = () => {
        setStartDate('');
        setEndDate('');
        setGender('ALL');
        setSearch('');
        setDebouncedSearch('');
        setPage(0);
    };

    const hasActiveFilters = Boolean(startDate || endDate || gender !== 'ALL' || search.trim());

    const columns: DataTableColumn<PatientExportRow>[] = [
        {
            key: 'mrn',
            header: 'MRN',
            cellClassName: 'whitespace-nowrap text-xs font-semibold text-cyan-700 font-mono',
            render: (row) => row.mrn || `#${row.id}`,
        },
        {
            key: 'patient',
            header: 'Patient',
            cellClassName: 'whitespace-nowrap text-sm text-slate-800',
            sortValue: (row) => `${row.firstName || ''} ${row.lastName || ''}`.trim(),
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-900">
                        {`${row.firstName || ''} ${row.lastName || ''}`.trim() || '—'}
                    </div>
                    <div className="text-xs text-slate-500">
                        {row.gender || '—'}
                        {row.dateOfBirth ? ` • DOB: ${row.dateOfBirth}` : ''}
                    </div>
                </div>
            ),
        },
        {
            key: 'contact',
            header: 'Contact',
            cellClassName: 'whitespace-nowrap text-xs text-slate-600',
            render: (row) => (
                <div>
                    <div className="font-medium text-slate-700">{row.contactPhone || '—'}</div>
                    {row.contactEmail && <div className="text-slate-400 truncate max-w-[160px]">{row.contactEmail}</div>}
                </div>
            ),
        },
        {
            key: 'testsDone',
            header: 'Tests Done',
            cellClassName: 'text-xs text-slate-600 max-w-[220px] truncate',
            render: (row) => (
                <span title={row.testsDone || 'No tests recorded'}>
                    {row.testsDone || <span className="text-slate-400 italic">None</span>}
                </span>
            ),
        },
        {
            key: 'invoices',
            header: 'Invoices / Status',
            cellClassName: 'text-xs text-slate-600 max-w-[180px]',
            render: (row) => (
                <div>
                    <div className="truncate font-mono text-slate-700" title={row.invoiceNumbers || ''}>
                        {row.invoiceNumbers || <span className="text-slate-400 italic">No invoices</span>}
                    </div>
                    {row.billStatuses && (
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {row.billStatuses}
                        </span>
                    )}
                </div>
            ),
        },
        {
            key: 'totalBilled',
            header: 'Billed',
            cellClassName: 'whitespace-nowrap text-xs font-semibold text-slate-800 font-mono',
            render: (row) => formatCurrency(row.totalBilled),
        },
        {
            key: 'totalPaid',
            header: 'Paid',
            cellClassName: 'whitespace-nowrap text-xs font-semibold text-emerald-700 font-mono',
            render: (row) => formatCurrency(row.totalPaid),
        },
        {
            key: 'totalDue',
            header: 'Due',
            cellClassName: 'whitespace-nowrap text-xs font-semibold font-mono',
            render: (row) => (
                <span className={Number(row.totalDue || 0) > 0 ? 'text-amber-700' : 'text-slate-500'}>
                    {formatCurrency(row.totalDue)}
                </span>
            ),
        },
    ];

    return (
        <div className="w-full max-w-full space-y-5">
            {/* Header & Export Action */}
            <div className="rounded-2xl bg-gradient-to-r from-cyan-600 via-teal-600 to-emerald-600 p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur-md border border-white/20">
                        <FileSpreadsheet className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-extrabold tracking-tight">Patient Data & Export</h2>
                        <p className="text-xs text-cyan-100 mt-0.5">
                            Preview filtered patient demographics, test history, and billing metrics before downloading Excel.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleExport}
                    disabled={isExporting || totalElements === 0}
                    className="px-5 py-2.5 bg-white text-emerald-700 font-bold text-sm rounded-xl shadow-md hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shrink-0 cursor-pointer"
                >
                    <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
                    {isExporting ? 'Exporting Excel...' : `Download Excel (${totalElements})`}
                </button>
            </div>

            {/* Filter Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-4">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Search Patient</label>
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Name, MRN, phone, ABHA..."
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-6">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Registered Date Range</label>
                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onStartDateChange={(val) => {
                                setStartDate(val);
                                setPage(0);
                            }}
                            onEndDateChange={(val) => {
                                setEndDate(val);
                                setPage(0);
                            }}
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Gender</label>
                        <select
                            value={gender}
                            onChange={(e) => {
                                setGender(e.target.value);
                                setPage(0);
                            }}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 cursor-pointer"
                        >
                            <option value="ALL">All Genders</option>
                            <option value="MALE">Male</option>
                            <option value="FEMALE">Female</option>
                            <option value="OTHER">Other</option>
                            <option value="UNKNOWN">Unknown</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                        <Users className="w-4 h-4 text-cyan-600" />
                        <span>
                            Showing <strong className="text-slate-900">{rows.length}</strong> of{' '}
                            <strong className="text-cyan-700">{totalElements}</strong> matching patients
                        </span>
                    </div>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={handleClearFilters}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Clear Filters
                        </button>
                    )}
                </div>
            </div>

            {/* Live Preview Table */}
            <DataTable
                columns={columns}
                rows={rows}
                rowKey={(row) => String(row.id)}
                isLoading={isLoadingPreview}
                loadingText="Loading patient records..."
                emptyState={
                    <div className="text-center py-12 text-slate-500 text-sm">
                        No patient records match the current filters.
                    </div>
                }
            />

            {/* Pagination */}
            <Pagination
                currentPage={page + 1}
                totalPages={totalPages}
                onPageChange={(newPage) => setPage(newPage - 1)}
                className="rounded-xl border border-slate-200"
            />
        </div>
    );
};

export default PatientData;
