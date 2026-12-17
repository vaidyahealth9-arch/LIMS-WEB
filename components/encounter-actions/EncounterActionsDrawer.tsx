import React from 'react';
import { createPortal } from 'react-dom';
import Barcode from 'react-barcode';
import { Printer } from 'lucide-react';
import type { Bill, Encounter } from '../../types';
import { StatusBadge } from './StatusBadge';
import { EncounterActionCards } from './EncounterActionCards';
import { EncounterDetailsTab } from './EncounterDetailsTab';
import { ActivityTimeline } from '../activity';
import { getBarcodeImageDataUri } from '../../utils/barcodeUtils';

export type DrawerTab = 'actions' | 'details' | 'barcodes' | 'bill' | 'activity';

interface EncounterActionsDrawerProps {
    encounter: Encounter;
    activeTab: DrawerTab;
    effectiveStatus: string;
    isReceptionDeskRole: boolean;
    isDoctorRole: boolean;
    canCompleteEncounter: boolean;
    isReportReady: boolean;
    hasBill: boolean;
    hasPayment: boolean;
    isBillSettled: boolean;
    isLoadingBarcodes: boolean;
    barcodesData: any[];
    billDetailsData: Bill | null;
    isLoadingPaymentContext: boolean;
    onClose: () => void;
    onTabChange: (tab: DrawerTab) => void;
    onApprove: (encounter: Encounter) => Promise<void> | void;
    onBill: (encounter: Encounter) => void;
    onStartProgress: (encounter: Encounter) => Promise<void>;
    onCompleteEncounter: (encounter: Encounter) => Promise<void>;
    onViewBarcodes: (encounter: Encounter) => Promise<void>;
    onViewBill: (encounter: Encounter) => Promise<void>;
    onRecordPayment: (encounter: Encounter) => Promise<void>;
    onPrintBarcodes: () => void;
    onPrintSingleBarcode?: (barcodeItem: any) => void;
    onPrintBill: (bill: Bill) => void;
    onUpdateBill: (encounter: Encounter) => Promise<void>;
    onDetailsSaved?: () => Promise<void> | void;
    formatCurrency: (amount: number) => string;
    getDueAmount: (bill: Bill) => number;
    isBillSettledForUpdates: (bill: Bill) => boolean;
}

export const EncounterActionsDrawer: React.FC<EncounterActionsDrawerProps> = ({
    encounter,
    activeTab,
    effectiveStatus,
    isReceptionDeskRole,
    isDoctorRole,
    canCompleteEncounter,
    isReportReady,
    hasBill,
    hasPayment,
    isBillSettled,
    isLoadingBarcodes,
    barcodesData,
    billDetailsData,
    isLoadingPaymentContext,
    onClose,
    onTabChange,
    onApprove,
    onBill,
    onStartProgress,
    onCompleteEncounter,
    onViewBarcodes,
    onViewBill,
    onRecordPayment,
    onPrintBarcodes,
    onPrintSingleBarcode,
    onPrintBill,
    onUpdateBill,
    onDetailsSaved,
    formatCurrency,
    getDueAmount,
    isBillSettledForUpdates,
}) => {
    return createPortal(
        <div className="fixed inset-0 z-50" onClick={onClose}>
            <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
            <div
                className="absolute top-0 right-0 h-full w-full max-w-3xl bg-white border-l border-cyan-100 shadow-2xl flex flex-col overflow-hidden rounded-l-2xl"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="Encounter actions panel"
            >
                {/* Sticky Flex Header */}
                <div className="shrink-0 px-6 py-5 bg-gradient-to-r from-cyan-700 via-sky-600 to-teal-600 text-white border-b border-cyan-500/70 shadow-md">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-100/90 font-semibold">
                                Encounter Workspace
                            </p>
                            <h3 className="text-2xl font-bold mt-1">Encounter Actions</h3>
                            <p className="text-cyan-100 mt-1 text-sm font-medium">
                                {encounter.localEncounterValue || `ENC-${encounter.id.toString().padStart(6, '0')}`} |{' '}
                                {encounter.patientName}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-white/50 bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20 transition-colors cursor-pointer"
                        >
                            Close
                        </button>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-white/10 p-1 w-fit">
                        {(['actions', 'details', 'barcodes', 'bill', 'activity'] as DrawerTab[]).map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => onTabChange(tab)}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                                    activeTab === tab
                                        ? 'bg-white text-cyan-700 shadow-sm'
                                        : 'text-white hover:bg-white/20'
                                }`}
                            >
                                {tab === 'actions'
                                    ? 'Actions'
                                    : tab === 'details'
                                      ? 'Details'
                                      : tab === 'barcodes'
                                        ? 'Barcodes'
                                        : tab === 'bill'
                                          ? 'Bill'
                                          : 'Activity'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-gradient-to-b from-white via-slate-50/40 to-cyan-50/30">
                    {activeTab === 'actions' && (
                        <>
                            {/* Weighted Metadata Cards so Patient ID never wraps */}
                            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3">
                                <div className="col-span-2 sm:col-span-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs flex flex-col justify-between">
                                    <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                                        Patient ID
                                    </p>
                                    <p className="text-sm font-bold font-mono text-gray-900 whitespace-nowrap mt-1">
                                        {encounter.mrnId || '-'}
                                    </p>
                                </div>
                                <div className="col-span-1 sm:col-span-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs flex flex-col justify-between">
                                    <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                                        Date
                                    </p>
                                    <p className="text-sm font-bold text-gray-900 whitespace-nowrap mt-1">
                                        {new Date(encounter.date).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="col-span-1 sm:col-span-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs flex flex-col justify-between">
                                    <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                                        Ref. Doctor
                                    </p>
                                    <p
                                        className="text-sm font-bold text-gray-900 truncate mt-1"
                                        title={encounter.referenceDoctor || '-'}
                                    >
                                        {encounter.referenceDoctor || '-'}
                                    </p>
                                </div>
                                <div className="col-span-2 sm:col-span-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs flex flex-col justify-between">
                                    <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">
                                        Status
                                    </p>
                                    <div className="mt-1">
                                        <StatusBadge status={effectiveStatus} />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 to-white p-4 shadow-sm">
                                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cyan-700 mb-3">
                                    Choose an action
                                </p>
                                <EncounterActionCards
                                    encounter={encounter}
                                    isReceptionDeskRole={isReceptionDeskRole}
                                    isDoctorRole={isDoctorRole}
                                    onApprove={onApprove}
                                    onBill={onBill}
                                    onStartProgress={onStartProgress}
                                    onCompleteEncounter={onCompleteEncounter}
                                    canCompleteEncounter={canCompleteEncounter}
                                    isReportReady={isReportReady}
                                    hasBill={hasBill}
                                    hasPayment={hasPayment}
                                    isBillSettled={isBillSettled}
                                    onViewBarcodes={onViewBarcodes}
                                    onViewBill={onViewBill}
                                    onRecordPayment={onRecordPayment}
                                />
                            </div>
                        </>
                    )}

                    {activeTab === 'barcodes' && (
                        <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/40 p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="text-lg font-bold text-blue-800">Specimen Barcodes</h4>
                                <button
                                    type="button"
                                    onClick={() => onTabChange('actions')}
                                    className="px-3 py-1.5 rounded-md border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-50 cursor-pointer"
                                >
                                    Back to Actions
                                </button>
                            </div>
                            {isLoadingBarcodes ? (
                                <div className="text-center py-10 text-gray-600">Loading barcodes...</div>
                            ) : barcodesData.length > 0 ? (
                                <>
                                    <div className="mb-4">
                                        <button
                                            type="button"
                                            onClick={onPrintBarcodes}
                                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-all cursor-pointer"
                                        >
                                            <Printer className="w-4 h-4" />
                                            <span>Print All Barcodes</span>
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {barcodesData.map((test, idx) => (
                                            <div
                                                key={idx}
                                                className="p-4 bg-white border border-blue-100 rounded-2xl shadow-sm border-l-4 border-l-blue-500"
                                            >
                                                <div className="flex flex-col items-center">
                                                    <p className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-3 w-full text-center truncate px-2">
                                                        {test.testName}
                                                    </p>
                                                    <div className="bg-slate-50/50 rounded-xl border border-slate-100 p-3 flex flex-col items-center w-full">
                                                        {(() => {
                                                            const barcodeImageSrc = getBarcodeImageDataUri(test.barcode);
                                                            return barcodeImageSrc ? (
                                                                <img
                                                                    src={barcodeImageSrc}
                                                                    alt={`Barcode for ${test.testName}`}
                                                                    className="max-h-48 mb-2"
                                                                />
                                                            ) : (
                                                                <Barcode
                                                                    value={String(test.barcode)}
                                                                    height={40}
                                                                    displayValue={false}
                                                                    width={1.2}
                                                                />
                                                            );
                                                        })()}
                                                        <span className="text-[10px] font-mono text-slate-500 mt-1">
                                                            SID: {test.specimenLabel || test.localSpecimenValue || test.id || 'N/A'}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 w-full border-t border-slate-100 pt-2 text-center">
                                                        <p className="text-[11px] font-bold text-slate-700 truncate">
                                                            {test.patientName}
                                                        </p>
                                                        <p className="text-[10px] text-slate-500">MRN: {test.mrn}</p>
                                                    </div>
                                                    {onPrintSingleBarcode && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onPrintSingleBarcode(test)}
                                                            className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Reprint Label</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <p className="text-gray-600">No barcodes available.</p>
                            )}
                        </div>
                    )}

                    {activeTab === 'bill' && (
                        <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50/40 p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="text-lg font-bold text-cyan-800">Bill Details</h4>
                                <button
                                    type="button"
                                    onClick={() => onTabChange('actions')}
                                    className="px-3 py-1.5 rounded-md border border-cyan-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-50 cursor-pointer"
                                >
                                    Back to Actions
                                </button>
                            </div>
                            {billDetailsData ? (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="border border-slate-200 rounded-xl p-3 bg-white">
                                            <p className="text-xs font-semibold text-gray-600">TOTAL</p>
                                            <p className="text-lg font-bold text-gray-900">
                                                {formatCurrency(billDetailsData.totalAmount)}
                                            </p>
                                        </div>
                                        <div className="border rounded-xl p-3 border-green-300 bg-green-50">
                                            <p className="text-xs font-semibold text-gray-600">PAID</p>
                                            <p className="text-lg font-bold text-green-700">
                                                {formatCurrency(billDetailsData.paidAmount)}
                                            </p>
                                        </div>
                                        <div className="border rounded-xl p-3 border-red-300 bg-red-50">
                                            <p className="text-xs font-semibold text-gray-600">DUE</p>
                                            <p className="text-lg font-bold text-red-700">
                                                {formatCurrency(getDueAmount(billDetailsData))}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onRecordPayment(encounter)}
                                            className="px-3.5 py-2 border border-green-500 text-green-700 text-xs font-semibold rounded-lg hover:bg-green-50 cursor-pointer"
                                        >
                                            Record Payment
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onPrintBill(billDetailsData)}
                                            className="px-4 py-2 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                                            title="View & Print Tax Invoice (A4 / 80mm Thermal)"
                                        >
                                            <Printer className="w-3.5 h-3.5" />
                                            <span>View & Print Invoice</span>
                                        </button>
                                        {effectiveStatus !== 'COMPLETED' &&
                                            !isBillSettledForUpdates(billDetailsData) && (
                                                <button
                                                    type="button"
                                                    onClick={() => onUpdateBill(encounter)}
                                                    disabled={isLoadingPaymentContext}
                                                    title="Recalculate bill if tests or packages were added or removed on this encounter"
                                                    className="px-4 py-2 border border-cyan-500 bg-white hover:bg-cyan-50 text-cyan-700 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                                                >
                                                    {isLoadingPaymentContext ? 'Recalculating...' : 'Recalculate Bill'}
                                                </button>
                                            )}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-gray-600">No bill found for this encounter.</p>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onBill(encounter)}
                                            className="px-3.5 py-2 bg-cyan-600 text-white text-xs font-semibold rounded-lg hover:bg-cyan-700 cursor-pointer"
                                        >
                                            Create New Bill
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onViewBill(encounter)}
                                            className="px-3.5 py-2 border border-slate-300 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                                        >
                                            Refresh
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'details' && (
                        <EncounterDetailsTab
                            encounter={encounter}
                            canEdit={isReceptionDeskRole}
                            onDetailsSaved={onDetailsSaved ?? (() => {})}
                        />
                    )}

                    {activeTab === 'activity' && (
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                            <ActivityTimeline entityType="Encounter" entityId={encounter.id} />
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};
