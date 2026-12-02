import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { Encounter } from '../../types';
import { ReportActionDropdown } from '../actions';
import { BillingWorkflowStepper } from './BillingWorkflowStepper';

export interface EncounterActionCardsProps {
    encounter: Encounter;
    onBill: (encounter: Encounter) => void;
    onStartProgress: (encounter: Encounter) => void;
    onCompleteEncounter: (encounter: Encounter) => void;
    canCompleteEncounter: boolean;
    isReportReady?: boolean;
    isReceptionDeskRole?: boolean;
    isDoctorRole?: boolean;
    hasBill?: boolean;
    hasPayment?: boolean;
    isBillSettled?: boolean;
    onViewBarcodes?: (encounter: Encounter) => void;
    onViewBill?: (encounter: Encounter) => void;
    onRecordPayment?: (encounter: Encounter) => void;
    onApprove?: (encounter: Encounter) => void;
}

const ACTION_BTN_BASE =
    'w-full rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all duration-150 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const EncounterActionCards: React.FC<EncounterActionCardsProps> = ({
    encounter,
    onBill,
    onStartProgress,
    onCompleteEncounter,
    onApprove,
    canCompleteEncounter,
    isReportReady = false,
    isReceptionDeskRole = false,
    isDoctorRole = false,
    hasBill = false,
    hasPayment = false,
    isBillSettled = false,
    onViewBarcodes,
    onViewBill,
    onRecordPayment,
}) => {
    const navigate = useNavigate();
    const { status, tests } = encounter;

    const hasTests = Boolean(tests && tests.length > 0);
    const canAddTests = status !== 'CANCELLED' && status !== 'COMPLETED';
    const canStartProgress = status === 'ARRIVED' && hasTests;
    const canApprove = (status === 'PENDING_VERIFICATION' || status === 'IN_PROGRESS') && isDoctorRole;
    const showBarcodes = hasTests && status !== 'CANCELLED';
    const canViewReport =
        status === 'COMPLETED' || status === 'APPROVED' || canCompleteEncounter || isReportReady;

    return (
        <div className="space-y-4">
            {/* Role & Context Status Pills */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-white border border-cyan-200 px-3 py-1 text-[11px] font-semibold text-cyan-800 shadow-2xs">
                    {isReceptionDeskRole ? 'Front Desk Actions Enabled' : 'Lab Actions Focused'}
                </span>
                {hasTests ? (
                    <span className="inline-flex items-center rounded-full bg-white border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs">
                        {tests.length} test{tests.length > 1 ? 's' : ''} added
                    </span>
                ) : (
                    <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs">
                        No tests added yet
                    </span>
                )}
                {!hasBill && (
                    <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-amber-800 shadow-2xs">
                        Bill not created yet
                    </span>
                )}
            </div>

            {/* Equal-Height Clinical & Billing Workflow Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                <div className="h-full flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h4 className="text-sm font-bold text-slate-800 mb-3">Clinical Workflow</h4>
                    <div className="space-y-2.5 flex-1">
                        {canAddTests && (
                            <button
                                type="button"
                                onClick={() => navigate('/create-tests', { state: { encounter } })}
                                className={`${ACTION_BTN_BASE} border-slate-300 bg-slate-50/50 text-slate-800 hover:bg-slate-100`}
                            >
                                Add / Update Tests
                            </button>
                        )}

                        {showBarcodes && (
                            <button
                                type="button"
                                onClick={() => onViewBarcodes?.(encounter)}
                                className={`${ACTION_BTN_BASE} border-teal-300 bg-teal-50/40 text-teal-800 hover:bg-teal-50`}
                            >
                                View / Print Barcodes
                            </button>
                        )}

                        {canStartProgress && (
                            <button
                                type="button"
                                onClick={() => onStartProgress(encounter)}
                                className={`${ACTION_BTN_BASE} border-blue-300 bg-blue-50/50 text-blue-800 hover:bg-blue-100/70`}
                            >
                                Start Progress
                            </button>
                        )}

                        {canApprove && (
                            <button
                                type="button"
                                onClick={() => onApprove?.(encounter)}
                                className={`${ACTION_BTN_BASE} border-purple-300 bg-purple-50/50 text-purple-800 hover:bg-purple-100/70`}
                            >
                                Finalize & Approve
                            </button>
                        )}

                        {status !== 'COMPLETED' && (status === 'APPROVED' || isReportReady) && (
                            <button
                                type="button"
                                onClick={
                                    isBillSettled
                                        ? () => onCompleteEncounter(encounter)
                                        : () => onRecordPayment?.(encounter)
                                }
                                className={`${ACTION_BTN_BASE} ${
                                    isBillSettled
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70'
                                        : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100/70'
                                }`}
                            >
                                {isBillSettled ? 'Complete Encounter' : 'Pay Due to Complete'}
                            </button>
                        )}

                        {canViewReport && (
                            <ReportActionDropdown encounter={encounter} className="w-full" />
                        )}
                    </div>
                </div>

                <div className="h-full flex flex-col rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 to-sky-50/60 p-4 shadow-sm">
                    <h4 className="text-sm font-bold text-cyan-900 mb-3">Billing Workflow</h4>
                    <BillingWorkflowStepper
                        hasBill={hasBill}
                        hasPayment={hasPayment}
                        isSettled={isBillSettled}
                        onCreateOrEditBill={() => onBill(encounter)}
                        onRecordPayment={onRecordPayment ? () => onRecordPayment(encounter) : undefined}
                        onViewBill={onViewBill ? () => onViewBill(encounter) : undefined}
                    />
                </div>
            </div>
        </div>
    );
};
