import React, { useEffect, useState } from 'react';
import { CreditCard, Receipt } from 'lucide-react';
import {
    getOrganizationPayments,
    PlatformOrganizationSummary,
    SubscriptionPaymentRecord,
} from '../../services/platformAdminApi';

interface OrgPaymentsTabProps {
    organization: PlatformOrganizationSummary;
    onOpenSubscriptionModal: () => void;
}

const formatDate = (iso?: string): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const OrgPaymentsTab: React.FC<OrgPaymentsTabProps> = ({
    organization,
    onOpenSubscriptionModal,
}) => {
    const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getOrganizationPayments(organization.id)
            .then(setPayments)
            .catch(() => setPayments([]))
            .finally(() => setLoading(false));
    }, [organization.id, organization.subscriptionId, organization.currentCycleEnd]);

    const validityEnd = organization.subscriptionStatus === 'TRIAL'
        ? organization.trialEndDate || organization.currentCycleEnd
        : organization.currentCycleEnd;

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Current Subscription
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="text-base font-bold text-slate-900">
                            {organization.planName || 'No Plan Assigned'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200">
                            {organization.subscriptionStatus}
                        </span>
                    </div>
                    <div className="text-xs text-slate-600">
                        Valid: <span className="font-medium text-slate-800">{formatDate(organization.currentCycleStart)}</span>
                        {' → '}
                        <span className="font-semibold text-slate-900">{formatDate(validityEnd)}</span>
                        {organization.paymentMethod ? ` • Paid via ${organization.paymentMethod}` : ''}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onOpenSubscriptionModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700"
                >
                    <CreditCard className="w-4 h-4" />
                    {organization.subscriptionId ? 'Renew / Extend Subscription' : 'Assign Manual Subscription'}
                </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-slate-500" />
                    <h3 className="text-sm font-bold text-slate-900">Payment History</h3>
                </div>
                {loading ? (
                    <div className="p-8 text-center text-xs text-slate-500">Loading payment history...</div>
                ) : payments.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">No subscription payments recorded yet.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                            <thead className="bg-slate-50 font-semibold text-slate-600 uppercase tracking-wider">
                                <tr>
                                    <th className="px-4 py-3 text-left">Payment Date</th>
                                    <th className="px-4 py-3 text-left">Mode / Reference</th>
                                    <th className="px-4 py-3 text-left">Validity Cycle</th>
                                    <th className="px-4 py-3 text-left">Notes</th>
                                    <th className="px-4 py-3 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {payments.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-3 text-slate-800">{formatDate(p.paymentDate || p.createdAt)}</td>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-800">{p.paymentMethod || 'RAZORPAY'}</div>
                                            <div className="text-[11px] text-slate-500 font-mono">
                                                {p.referenceNumber || p.razorpayPaymentId || '—'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">
                                            {formatDate(p.cycleStart)} → {formatDate(p.cycleEnd)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">{p.notes || '—'}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-slate-900">₹{p.amount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};
