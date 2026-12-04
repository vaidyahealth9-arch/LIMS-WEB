import React from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, Printer } from 'lucide-react';
import type { Encounter, ServiceRequest } from '../../types';
import { formatINR } from './billingUtils';

export interface BillCreatedSuccessViewProps {
    encounter: Encounter;
    encounterNumber?: string;
    fullServiceRequests: ServiceRequest[];
    netPayable: number;
    paidAmount: number;
    remainingBalance: number;
    paymentMethod: string;
    onClose: () => void;
    onPrintInvoice: () => void;
}

export const BillCreatedSuccessView: React.FC<BillCreatedSuccessViewProps> = ({
    encounter,
    encounterNumber,
    fullServiceRequests,
    netPayable,
    paidAmount,
    remainingBalance,
    paymentMethod,
    onClose,
    onPrintInvoice,
}) => {
    const tests = fullServiceRequests.flatMap((sr) => sr.requestedTests || []);
    const resolvedEncounterNo =
        encounterNumber ||
        encounter.localEncounterValue ||
        `ENC-${encounter.id.toString().padStart(6, '0')}`;

    return createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs overflow-y-auto h-full w-full z-[9000] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
                <div className="px-6 py-4 bg-gradient-to-r from-cyan-600 to-teal-600 text-white flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold">Bill Created Successfully</h3>
                        <p className="text-xs text-cyan-100 font-mono mt-0.5">
                            Encounter #{resolvedEncounterNo} • {encounter.patientName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded-lg text-cyan-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-5 text-center">
                    <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5 text-left">
                        <div className="flex justify-between text-slate-600">
                            <span>Net Payable:</span>
                            <span className="font-mono font-bold text-slate-900">{formatINR(netPayable)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Paid ({paymentMethod}):</span>
                            <span className="font-mono font-bold text-emerald-700">{formatINR(paidAmount)}</span>
                        </div>
                        <div className="flex justify-between text-slate-800 font-bold border-t border-slate-200 pt-1.5">
                            <span>Balance Due:</span>
                            <span className={`font-mono ${remainingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                {formatINR(remainingBalance)}
                            </span>
                        </div>
                    </div>

                    {tests.length > 0 && (
                        <div className="bg-cyan-50/50 p-4 rounded-xl border border-cyan-100 text-left">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-800 mb-2">
                                Tests ({tests.length})
                            </h4>
                            <ol className="space-y-1.5 max-h-40 overflow-y-auto">
                                {tests.map((test, idx) => (
                                    <li key={test.testId ?? idx} className="flex items-start gap-2 text-xs">
                                        <span className="font-mono font-semibold text-cyan-700 w-5 shrink-0">
                                            {idx + 1}.
                                        </span>
                                        <span className="font-medium text-slate-700">{test.testName}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    <div className="flex items-center justify-center gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Done
                        </button>
                        <button
                            type="button"
                            onClick={onPrintInvoice}
                            className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
                        >
                            <Printer className="w-4 h-4" />
                            <span>View &amp; Print Invoice</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
