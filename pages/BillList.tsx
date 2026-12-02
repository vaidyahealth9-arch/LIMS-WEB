import React, { useState, useEffect } from 'react';
import type { Bill, Paginated } from '../types';
import { searchBills, syncBill } from '../services/api';
import { useNotifications } from '../services/NotificationContext';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { UnifiedPrintModal, PaymentRecordModal } from '../components/actions';
import { BillFiltersBar, BillStatusBadge, formatINR } from '../components/billing';
import { Printer, RefreshCw, CreditCard, FileText } from 'lucide-react';
import DataTable, { DataTableColumn } from '../components/common/DataTable';

export const BillList: React.FC = () => {
    const [bills, setBills] = useState<Bill[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 2);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [sortBy, setSortBy] = useState('date');
    const [sortDir, setSortDir] = useState('DESC');
    const [billForPayment, setBillForPayment] = useState<Bill | null>(null);
    const [billForPrint, setBillForPrint] = useState<Bill | null>(null);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    const { addNotification } = useNotifications();
    const pageSize = 10;

    const handleOpenPrintModal = (bill: Bill) => {
        setBillForPrint(bill);
        setIsPrintModalOpen(true);
    };

    const fetchBills = async (
        query: string,
        start: string,
        end: string,
        page: number,
        sortByValue = sortBy,
        sortDirValue = sortDir
    ) => {
        setIsLoading(true);
        try {
            const orgId = localStorage.getItem('organizationId');
            if (!orgId) {
                throw new Error('Organization ID not found');
            }
            const response: Paginated<Bill> = await searchBills(
                orgId,
                start,
                end,
                query,
                page - 1,
                pageSize,
                sortByValue,
                sortDirValue
            );
            setBills(response.content);
            setTotalPages(response.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Failed to fetch bills:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBills(searchQuery, startDate, endDate, 1, sortBy, sortDir);
    }, [searchQuery, startDate, endDate, sortBy, sortDir]);

    useEffect(() => {
        fetchBills(searchQuery, startDate, endDate, currentPage, sortBy, sortDir);
    }, [currentPage]);

    const handleDatePreset = (preset: '7d' | '1m' | '3m') => {
        const today = new Date();
        const pastDate = new Date();
        if (preset === '7d') pastDate.setDate(today.getDate() - 7);
        if (preset === '1m') pastDate.setMonth(today.getMonth() - 1);
        if (preset === '3m') pastDate.setMonth(today.getMonth() - 3);
        setStartDate(pastDate.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
    };

    const handleSyncBill = async (encounterId: number) => {
        setIsLoading(true);
        try {
            await syncBill(encounterId);
            addNotification({
                type: 'success',
                title: 'Bill Updated',
                message: 'Bill synchronized with current encounter tests successfully.',
                persist: false,
            });
            fetchBills(searchQuery, startDate, endDate, currentPage);
        } catch (error) {
            console.error('Failed to sync bill:', error);
            addNotification({
                type: 'error',
                title: 'Sync Failed',
                message: error instanceof Error ? error.message : 'Failed to synchronize bill.',
                persist: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const columns: DataTableColumn<Bill>[] = [
        {
            key: 'invoiceNumber',
            header: 'Invoice',
            cellClassName: 'whitespace-nowrap text-sm font-medium text-slate-900 font-mono',
            filterValue: (bill) => bill.invoiceNumber,
            render: (bill) => bill.invoiceNumber,
        },
        {
            key: 'invoiceDate',
            header: 'Date',
            cellClassName: 'whitespace-nowrap text-sm text-slate-600',
            filterValue: (bill) => new Date(bill.invoiceDate).toLocaleDateString(),
            sortValue: (bill) => new Date(bill.invoiceDate).getTime(),
            render: (bill) => new Date(bill.invoiceDate).toLocaleDateString(),
        },
        {
            key: 'patientName',
            header: 'Patient',
            cellClassName: 'whitespace-nowrap text-sm text-slate-800 font-medium',
            filterValue: (bill) => bill.patientName,
            render: (bill) => bill.patientName,
        },
        {
            key: 'patientMrn',
            header: 'MRN',
            cellClassName: 'whitespace-nowrap text-sm text-slate-600 font-mono',
            filterValue: (bill) => bill.patientMrn,
            render: (bill) => bill.patientMrn,
        },
        {
            key: 'encounter',
            header: 'Encounter',
            cellClassName: 'whitespace-nowrap text-sm text-slate-600 font-mono',
            filterValue: (bill) => bill.localEncounterId,
            render: (bill) => bill.localEncounterId,
        },
        {
            key: 'tests',
            header: 'Tests',
            cellClassName: 'text-sm text-slate-600 max-w-xs truncate',
            filterValue: (bill) => bill.tests,
            sortValue: (bill) => bill.tests.join(', '),
            render: (bill) => bill.tests.join(', '),
        },
        {
            key: 'netAmount',
            header: 'Amount',
            align: 'right',
            cellClassName: 'whitespace-nowrap text-sm text-slate-900 font-semibold font-mono',
            filterValue: (bill) => formatINR(bill.netAmount),
            sortValue: (bill) => bill.netAmount,
            render: (bill) => formatINR(bill.netAmount),
        },
        {
            key: 'paidAmount',
            header: 'Paid',
            align: 'right',
            cellClassName: 'whitespace-nowrap text-sm text-slate-600 font-mono',
            filterValue: (bill) => formatINR(bill.paidAmount),
            sortValue: (bill) => bill.paidAmount,
            render: (bill) => formatINR(bill.paidAmount),
        },
        {
            key: 'progress',
            header: 'Progress',
            cellClassName: 'min-w-[180px]',
            filterable: false,
            sortable: false,
            render: (bill) => (
                <WorkflowStepper
                    status={bill.encounterStatus || (bill.status === 'PAID' ? 'IN_PROGRESS' : 'ARRIVED')}
                    hasTests={true}
                    billStatus={bill.status}
                    variant="compact"
                />
            ),
        },
        {
            key: 'status',
            header: 'Status',
            cellClassName: 'whitespace-nowrap',
            filterValue: (bill) => bill.status,
            render: (bill) => <BillStatusBadge status={bill.status} />,
        },
        {
            key: 'actions',
            header: 'Actions',
            cellClassName: 'whitespace-nowrap text-sm font-medium',
            filterable: false,
            sortable: false,
            render: (bill) => (
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => handleOpenPrintModal(bill)}
                        className="text-cyan-800 hover:text-cyan-950 font-bold text-xs px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                        title="View and Print Tax Invoice (A4 / Thermal)"
                    >
                        <Printer className="w-3.5 h-3.5 text-cyan-700" />
                        <span>Invoice / Print</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSyncBill(bill.encounterId)}
                        className="text-cyan-700 hover:text-cyan-900 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-cyan-50 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Sync bill with encounter tests"
                    >
                        <RefreshCw className="w-3 h-3" />
                        <span>Update</span>
                    </button>
                    {(bill.status === 'DUE' || bill.status === 'PARTIALLY_PAID') && (
                        <button
                            type="button"
                            onClick={() => setBillForPayment(bill)}
                            className="text-emerald-700 hover:text-emerald-900 font-bold text-xs px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Pay</span>
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="bg-gradient-to-br from-white to-cyan-50 p-6 rounded-xl shadow-lg border border-cyan-100">
            <div className="mb-6">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mb-1">
                    Bills
                </h2>
                <p className="text-sm text-slate-600">View and manage billing records</p>
            </div>

            <BillFiltersBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                startDate={startDate}
                onStartDateChange={setStartDate}
                endDate={endDate}
                onEndDateChange={setEndDate}
                onDatePreset={handleDatePreset}
                sortBy={sortBy}
                sortDir={sortDir}
                onSortChange={(by, dir) => {
                    setSortBy(by);
                    setSortDir(dir);
                }}
            />

            <DataTable
                columns={columns}
                rows={bills}
                rowKey={(bill) => String(bill.billId)}
                isLoading={isLoading}
                loadingText="Loading bills..."
                emptyState={
                    <div className="text-center py-12 text-slate-500">
                        <FileText className="mx-auto h-12 w-12 text-slate-300" />
                        <p className="mt-2 text-sm font-medium">No bills found</p>
                    </div>
                }
            />

            {totalPages > 1 && (
                <div className="flex justify-between items-center mt-6 px-2">
                    <button
                        type="button"
                        onClick={() => currentPage > 1 && setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1 || isLoading}
                        className="px-4 py-2 text-xs font-semibold text-cyan-700 bg-white border border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                        ← Previous
                    </button>
                    <span className="text-xs font-semibold text-slate-600">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        type="button"
                        onClick={() => currentPage < totalPages && setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages || isLoading}
                        className="px-4 py-2 text-xs font-semibold text-cyan-700 bg-white border border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                        Next →
                    </button>
                </div>
            )}

            {billForPayment && (
                <PaymentRecordModal
                    isOpen={Boolean(billForPayment)}
                    onClose={() => setBillForPayment(null)}
                    bill={billForPayment}
                    onSuccess={() => fetchBills(searchQuery, startDate, endDate, currentPage)}
                    onPrintReceipt={(updatedBill) => handleOpenPrintModal(updatedBill)}
                />
            )}

            {billForPrint && (
                <UnifiedPrintModal
                    isOpen={isPrintModalOpen}
                    onClose={() => {
                        setIsPrintModalOpen(false);
                        setBillForPrint(null);
                    }}
                    printType="bill"
                    bill={billForPrint}
                />
            )}
        </div>
    );
};
