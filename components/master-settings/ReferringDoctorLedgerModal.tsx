import React, { useEffect, useState, useCallback } from 'react';
import type { ReferringDoctor, ReferralLedgerResponse } from '../../types';
import { getReferringDoctorLedger, recordReferringDoctorPayout } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { X, Download, Receipt, IndianRupee, CheckCircle2, Calendar, PlusCircle } from 'lucide-react';

interface ReferringDoctorLedgerModalProps {
    doctor: ReferringDoctor;
    organizationId: number;
    fromDate?: string;
    toDate?: string;
    onClose: () => void;
    onPayoutRecorded: () => void;
}

const formatINR = (value?: number) =>
    `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (iso?: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const ReferringDoctorLedgerModal: React.FC<ReferringDoctorLedgerModalProps> = ({
    doctor,
    organizationId,
    fromDate,
    toDate,
    onClose,
    onPayoutRecorded,
}) => {
    const { addNotification } = useNotifications();
    const [ledger, setLedger] = useState<ReferralLedgerResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'invoices' | 'payouts'>('invoices');
    const [showPayoutForm, setShowPayoutForm] = useState(false);
    const [submittingPayout, setSubmittingPayout] = useState(false);

    const [payoutForm, setPayoutForm] = useState({
        amountPaid: '',
        paymentMethod: 'BANK_TRANSFER',
        referenceNo: '',
        periodFrom: fromDate || '',
        periodTo: toDate || '',
        notes: '',
    });

    const loadLedger = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getReferringDoctorLedger(organizationId, doctor.id, fromDate, toDate);
            setLedger(data);
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Ledger Load Failed',
                message: err.message || 'Could not load referral ledger.',
            });
        } finally {
            setLoading(false);
        }
    }, [organizationId, doctor.id, fromDate, toDate, addNotification]);

    useEffect(() => {
        loadLedger();
    }, [loadLedger]);

    const handleOpenPayoutForm = () => {
        const pending = ledger?.doctor?.pendingCommission ?? doctor.pendingCommission ?? 0;
        setPayoutForm({
            amountPaid: pending > 0 ? String(pending) : '',
            paymentMethod: 'BANK_TRANSFER',
            referenceNo: '',
            periodFrom: fromDate || '',
            periodTo: toDate || '',
            notes: '',
        });
        setActiveTab('payouts');
        setShowPayoutForm(true);
    };

    const handleRecordPayout = async (e: React.FormEvent) => {
        e.preventDefault();
        const amount = Number(payoutForm.amountPaid);
        if (!amount || amount <= 0) {
            addNotification({ type: 'error', title: 'Invalid Amount', message: 'Enter a payout amount greater than 0.' });
            return;
        }
        setSubmittingPayout(true);
        try {
            await recordReferringDoctorPayout(organizationId, doctor.id, {
                amountPaid: amount,
                paymentMethod: payoutForm.paymentMethod,
                referenceNo: payoutForm.referenceNo.trim() || undefined,
                periodFrom: payoutForm.periodFrom || undefined,
                periodTo: payoutForm.periodTo || undefined,
                notes: payoutForm.notes.trim() || undefined,
            });
            addNotification({
                type: 'success',
                title: 'Payout Recorded',
                message: `Recorded ${formatINR(amount)} settlement for Dr. ${doctor.doctorName}.`,
            });
            setShowPayoutForm(false);
            await loadLedger();
            onPayoutRecorded();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Payout Failed', message: err.message || 'Failed to record payout.' });
        } finally {
            setSubmittingPayout(false);
        }
    };

    const handleExportCsv = () => {
        if (!ledger) return;
        const headers = ['Invoice Number', 'Date', 'Patient Name', 'Encounter', 'Net Billed', 'Status', 'Commission'];
        const rows = ledger.invoices.map((inv) => [
            inv.invoiceNumber,
            formatDate(inv.invoiceDate),
            `"${(inv.patientName || '').replace(/"/g, '""')}"`,
            inv.encounterCode || '',
            inv.netAmount,
            inv.status,
            inv.commissionAmount,
        ]);
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `referral-ledger-${doctor.doctorName.replace(/\s+/g, '-').toLowerCase()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const summary = ledger?.doctor || doctor;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                    <div>
                        <h4 className="text-base font-bold text-slate-900">
                            Referral Ledger — Dr. {summary.doctorName}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {summary.clinicName || 'Private Practice'} • Commission Rate: <span className="font-semibold text-emerald-700">{summary.commissionPercent || 0}%</span>
                            {(fromDate || toDate) && (
                                <span className="ml-2 inline-flex items-center gap-1 text-cyan-700 font-medium">
                                    <Calendar className="w-3 h-3" /> {fromDate || 'Start'} to {toDate || 'Today'}
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            disabled={!ledger || ledger.invoices.length === 0}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40"
                        >
                            <Download className="w-3.5 h-3.5" /> Export CSV
                        </button>
                        <button
                            type="button"
                            onClick={handleOpenPayoutForm}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 shadow-xs"
                        >
                            <PlusCircle className="w-3.5 h-3.5" /> Record Payout
                        </button>
                        <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-4 bg-slate-50/40 border-b border-slate-100">
                    <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">Amount Billed</span>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">{formatINR(summary.amountBilled)}</div>
                        <span className="text-[11px] text-slate-500">{summary.referralCount || 0} bills</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">Commission Earned</span>
                        <div className="text-sm font-bold text-cyan-700 mt-0.5">{formatINR(summary.commissionEarned)}</div>
                        <span className="text-[11px] text-slate-500">Selected period</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">Total Settled</span>
                        <div className="text-sm font-bold text-emerald-700 mt-0.5">{formatINR(summary.totalSettled)}</div>
                        <span className="text-[11px] text-slate-500">All-time payouts</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-amber-200/80 bg-amber-50/30">
                        <span className="text-[10px] font-semibold text-amber-700 uppercase">Pending Payable</span>
                        <div className="text-sm font-bold text-amber-800 mt-0.5">{formatINR(summary.pendingCommission)}</div>
                        <span className="text-[11px] text-amber-700/80">Outstanding balance</span>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-100">
                    <button
                        type="button"
                        onClick={() => setActiveTab('invoices')}
                        className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
                            activeTab === 'invoices' ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Receipt className="w-3.5 h-3.5 inline mr-1.5" />
                        Referred Invoices ({ledger?.invoices.length ?? 0})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('payouts')}
                        className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
                            activeTab === 'payouts' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <IndianRupee className="w-3.5 h-3.5 inline mr-1.5" />
                        Payout History ({ledger?.payouts.length ?? 0})
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="py-12 text-center text-xs text-slate-400">Loading referral ledger...</div>
                    ) : activeTab === 'invoices' ? (
                        ledger && ledger.invoices.length > 0 ? (
                            <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                                        <tr>
                                            <th className="px-4 py-2.5">Invoice #</th>
                                            <th className="px-4 py-2.5">Date</th>
                                            <th className="px-4 py-2.5">Patient</th>
                                            <th className="px-4 py-2.5 text-right">Net Billed</th>
                                            <th className="px-4 py-2.5">Status</th>
                                            <th className="px-4 py-2.5 text-right">Commission</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {ledger.invoices.map((inv) => (
                                            <tr key={inv.billId} className="hover:bg-slate-50/60">
                                                <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">{inv.invoiceNumber}</td>
                                                <td className="px-4 py-2.5 text-slate-600">{formatDate(inv.invoiceDate)}</td>
                                                <td className="px-4 py-2.5 text-slate-800 font-medium">{inv.patientName}</td>
                                                <td className="px-4 py-2.5 text-right font-semibold text-slate-900">{formatINR(inv.netAmount)}</td>
                                                <td className="px-4 py-2.5">
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                                                        {inv.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatINR(inv.commissionAmount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="py-12 text-center text-xs text-slate-400">No billed referrals found for this period.</div>
                        )
                    ) : (
                        <div className="space-y-4">
                            {showPayoutForm && (
                                <form onSubmit={handleRecordPayout} className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Record Commission Settlement
                                        </span>
                                        <button type="button" onClick={() => setShowPayoutForm(false)} className="text-xs text-slate-500 hover:text-slate-700">
                                            Cancel
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Amount Paid (₹) *</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                required
                                                value={payoutForm.amountPaid}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, amountPaid: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Payment Method</label>
                                            <select
                                                value={payoutForm.paymentMethod}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, paymentMethod: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            >
                                                <option value="BANK_TRANSFER">Bank Transfer / NEFT / IMPS</option>
                                                <option value="UPI">UPI</option>
                                                <option value="CASH">Cash</option>
                                                <option value="CHEQUE">Cheque</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Reference / UTR #</label>
                                            <input
                                                type="text"
                                                placeholder="UTR / Txn ID"
                                                value={payoutForm.referenceNo}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, referenceNo: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Period From</label>
                                            <input
                                                type="date"
                                                value={payoutForm.periodFrom}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, periodFrom: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Period To</label>
                                            <input
                                                type="date"
                                                value={payoutForm.periodTo}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, periodTo: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Notes</label>
                                            <input
                                                type="text"
                                                placeholder="Optional remarks"
                                                value={payoutForm.notes}
                                                onChange={(e) => setPayoutForm({ ...payoutForm, notes: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={submittingPayout}
                                            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            {submittingPayout ? 'Saving...' : 'Save Settlement'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {ledger && ledger.payouts.length > 0 ? (
                                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                                            <tr>
                                                <th className="px-4 py-2.5">Paid Date</th>
                                                <th className="px-4 py-2.5">Method</th>
                                                <th className="px-4 py-2.5">Reference #</th>
                                                <th className="px-4 py-2.5">Period</th>
                                                <th className="px-4 py-2.5">Notes</th>
                                                <th className="px-4 py-2.5 text-right">Amount Paid</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {ledger.payouts.map((p) => (
                                                <tr key={p.id} className="hover:bg-slate-50/60">
                                                    <td className="px-4 py-2.5 text-slate-700">{formatDate(p.paidAt)}</td>
                                                    <td className="px-4 py-2.5 font-semibold text-slate-700">{p.paymentMethod}</td>
                                                    <td className="px-4 py-2.5 font-mono text-slate-600">{p.referenceNo || '—'}</td>
                                                    <td className="px-4 py-2.5 text-slate-500">
                                                        {p.periodFrom || p.periodTo ? `${p.periodFrom || '...'} → ${p.periodTo || '...'}` : '—'}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-slate-500">{p.notes || '—'}</td>
                                                    <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatINR(p.amountPaid)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="py-10 text-center text-xs text-slate-400">
                                    No payouts recorded yet. Click "Record Payout" to settle commission.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReferringDoctorLedgerModal;
