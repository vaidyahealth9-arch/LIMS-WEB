import React, { useEffect, useState } from 'react';
import type { Encounter } from '../types';
import { CreateBillModal } from '../components/billing';
import { EncounterActionsDrawer } from '../components/encounter-actions';
import { UnifiedPrintModal, PaymentRecordModal } from '../components/actions';
import DataTable from '../components/common/DataTable';
import { Pagination } from '../components/common';
import {
    PatientListFilters,
    buildPatientListColumns,
    usePatientListWorklist,
    getDueAmount,
    formatCurrency,
    isBillSettledForUpdates,
} from '../components/patient-list';

export const PatientList: React.FC = () => {
    const w = usePatientListWorklist();
    const [singleBarcodeOverride, setSingleBarcodeOverride] = useState<any[] | null>(null);

    const openActionsModal = (encounter: Encounter) => {
        w.setSelectedEncounterForActions(encounter);
        w.setActionsDrawerTab('actions');
        w.setBillDetailsData(null);
        w.setBarcodesData([]);
    };

    const closeActionsModal = () => {
        w.setSelectedEncounterForActions(null);
        w.setActionsDrawerTab('actions');
    };

    useEffect(() => {
        if (!w.selectedEncounterForActions) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeActionsModal();
        };
        window.addEventListener('keydown', handleEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleEscape);
        };
    }, [w.selectedEncounterForActions]);

    useEffect(() => {
        if (!w.selectedEncounterForActions) return;
        const fresh = w.encounters.find((e) => e.id === w.selectedEncounterForActions?.id);
        if (
            fresh &&
            (fresh.status !== w.selectedEncounterForActions.status ||
                fresh.patientName !== w.selectedEncounterForActions.patientName ||
                fresh.referenceDoctor !== w.selectedEncounterForActions.referenceDoctor ||
                JSON.stringify(fresh.tests) !== JSON.stringify(w.selectedEncounterForActions.tests))
        ) {
            w.setSelectedEncounterForActions(fresh);
        }
    }, [w.encounters, w.selectedEncounterForActions]);

    useEffect(() => {
        if (w.selectedEncounterForActions) w.setBillDetailsData(null);
    }, [w.selectedEncounterForActions?.id]);

    useEffect(() => {
        if (!w.selectedEncounterForActions || w.actionsDrawerTab !== 'barcodes') return;
        if (w.isLoadingBarcodes || w.barcodesData.length > 0) return;
        void w.loadBarcodesForEncounter(w.selectedEncounterForActions, false);
    }, [w.actionsDrawerTab, w.barcodesData.length, w.isLoadingBarcodes, w.selectedEncounterForActions]);

    useEffect(() => {
        if (!w.selectedEncounterForActions || w.actionsDrawerTab !== 'bill' || w.billDetailsData) return;
        void w.handleViewBill(w.selectedEncounterForActions);
    }, [w.actionsDrawerTab, w.billDetailsData, w.selectedEncounterForActions]);

    return (
        <div className="w-full max-w-full bg-gradient-to-br from-white to-cyan-50 p-6 rounded-xl shadow-lg border border-cyan-100">
            <div className="mb-6">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mb-2">
                    Patient Encounters
                </h2>
                <p className="text-sm text-gray-600">Manage patient visits and consultations</p>
            </div>

            <PatientListFilters
                searchQuery={w.searchQuery}
                onSearchChange={w.setSearchQuery}
                statusFilter={w.statusFilter}
                onStatusFilterChange={w.setStatusFilter}
                startDate={w.startDate}
                endDate={w.endDate}
                onStartDateChange={w.setStartDate}
                onEndDateChange={w.setEndDate}
                onDatePreset={w.handleDatePreset}
                sortBy={w.sortBy}
                sortDir={w.sortDir}
                onSortChange={(by, dir) => {
                    w.setSortBy(by);
                    w.setSortDir(dir);
                }}
                isExpanded={w.isFilterExpanded}
                onToggleExpanded={() => w.setIsFilterExpanded(!w.isFilterExpanded)}
                filteredCount={w.filteredEncounters.length}
                onResetAll={() => {
                    w.setSearchQuery('');
                    w.setStatusFilter('ALL');
                    w.setStartDate('');
                    w.setEndDate('');
                    w.setSortBy('date');
                    w.setSortDir('DESC');
                }}
            />

            <DataTable
                columns={buildPatientListColumns({
                    getEffectiveEncounterStatus: (e) => e.status,
                    encounterBillSettled: w.encounterBillSettled,
                    encounterBillHasPayment: w.encounterBillHasPayment,
                    encounterBillPresence: w.encounterBillPresence,
                })}
                rows={w.filteredEncounters}
                rowKey={(encounter) => String(encounter.id)}
                isLoading={w.isLoading}
                loadingText="Loading encounters..."
                onRowClick={openActionsModal}
                onRowKeyDown={(e, encounter) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openActionsModal(encounter);
                    }
                }}
                rowRole="button"
                rowTabIndex={0}
                rowTitle={() => 'Click to open encounter actions'}
                emptyState={
                    <div className="text-center py-12 text-gray-500">
                        <p className="mt-2">No encounters match current filters</p>
                    </div>
                }
            />

            <Pagination
                currentPage={w.currentPage}
                totalPages={w.totalPages}
                onPageChange={(page) => void w.fetchEncounters(page)}
                className="mt-4 rounded-xl border border-slate-200"
            />

            {w.isBillingModalOpen && (
                <CreateBillModal
                    isOpen={w.isBillingModalOpen}
                    onClose={() => w.setIsBillingModalOpen(false)}
                    encounter={w.selectedEncounterForBilling}
                    onBillCreated={w.onEncounterUpdate}
                />
            )}

            {w.selectedEncounterForActions && (
                <EncounterActionsDrawer
                    encounter={w.selectedEncounterForActions}
                    activeTab={w.actionsDrawerTab}
                    effectiveStatus={w.selectedEncounterForActions.status}
                    isReceptionDeskRole={w.isReceptionDeskRole}
                    isDoctorRole={w.isDoctorRole}
                    canCompleteEncounter={Boolean(w.completableEncounterIds[w.selectedEncounterForActions.id])}
                    isReportReady={Boolean(w.reportReadyEncounterIds[w.selectedEncounterForActions.id])}
                    hasBill={Boolean(w.encounterBillPresence[w.selectedEncounterForActions.id])}
                    hasPayment={Boolean(w.encounterBillHasPayment[w.selectedEncounterForActions.id])}
                    isBillSettled={Boolean(w.encounterBillSettled[w.selectedEncounterForActions.id])}
                    isLoadingBarcodes={w.isLoadingBarcodes}
                    barcodesData={w.barcodesData}
                    billDetailsData={w.billDetailsData}
                    isLoadingPaymentContext={w.isLoadingPaymentContext}
                    onClose={closeActionsModal}
                    onTabChange={w.setActionsDrawerTab}
                    onApprove={w.handleApproveEncounter}
                    onBill={(enc) => {
                        w.setSelectedEncounterForBilling(enc);
                        w.setIsBillingModalOpen(true);
                    }}
                    onStartProgress={w.handleStartProgress}
                    onCompleteEncounter={w.handleCompleteEncounter}
                    onViewBarcodes={async (enc) => {
                        w.setActionsDrawerTab('barcodes');
                        await w.loadBarcodesForEncounter(enc, false);
                    }}
                    onViewBill={async (enc) => {
                        w.setActionsDrawerTab('bill');
                        await w.handleViewBill(enc);
                    }}
                    onRecordPayment={async (enc) => {
                        w.setActionsDrawerTab('bill');
                        await w.handleRecordPayment(enc);
                    }}
                    onPrintBarcodes={() => {
                        if (w.barcodesData.length === 0) return;
                        setSingleBarcodeOverride(null);
                        w.setPrintModalType('barcode');
                        w.setIsPrintModalOpen(true);
                    }}
                    onPrintSingleBarcode={(barcodeItem) => {
                        setSingleBarcodeOverride([barcodeItem]);
                        w.setPrintModalType('barcode');
                        w.setIsPrintModalOpen(true);
                    }}
                    onPrintBill={(bill) => {
                        w.setPrintBillData(bill);
                        w.setPrintModalType('bill');
                        w.setIsPrintModalOpen(true);
                    }}
                    onUpdateBill={async (enc) => {
                        await w.handleUpdateBill(enc);
                        await w.handleViewBill(enc);
                    }}
                    onDetailsSaved={w.onEncounterUpdate}
                    formatCurrency={formatCurrency}
                    getDueAmount={getDueAmount}
                    isBillSettledForUpdates={isBillSettledForUpdates}
                />
            )}

            {w.paymentModalOpen && w.billDetailsData && (
                <PaymentRecordModal
                    isOpen={w.paymentModalOpen}
                    onClose={() => w.setPaymentModalOpen(false)}
                    bill={w.billDetailsData}
                    onSuccess={w.onEncounterUpdate}
                    onPrintReceipt={(bill) => {
                        w.setPrintBillData(bill);
                        w.setPrintModalType('bill');
                        w.setIsPrintModalOpen(true);
                    }}
                />
            )}

            {w.isPrintModalOpen && (
                <UnifiedPrintModal
                    isOpen={w.isPrintModalOpen}
                    onClose={() => {
                        setSingleBarcodeOverride(null);
                        w.setIsPrintModalOpen(false);
                    }}
                    printType={w.printModalType}
                    bill={w.printBillData}
                    barcodes={singleBarcodeOverride || w.barcodesData}
                />
            )}

            {w.isWorkflowActionLoading && (
                <div className="fixed bottom-6 right-6 bg-slate-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg z-50">
                    Updating workflow status...
                </div>
            )}
        </div>
    );
};
