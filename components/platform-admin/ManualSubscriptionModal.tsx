import React, { useEffect, useState } from 'react';
import { X, Calendar, CreditCard } from 'lucide-react';
import {
    assignManualSubscription,
    PlatformOrganizationSummary,
    SubscriptionPlanOption,
} from '../../services/platformAdminApi';

interface ManualSubscriptionModalProps {
    organization: PlatformOrganizationSummary | null;
    plans: SubscriptionPlanOption[];
    onClose: () => void;
    onSuccess: (updated: PlatformOrganizationSummary) => void;
}

const toDateInput = (d: Date): string => d.toISOString().split('T')[0];

const addMonthsToDate = (startIso: string, months: number): string => {
    const base = new Date(`${startIso}T00:00:00`);
    if (Number.isNaN(base.getTime())) return startIso;
    base.setMonth(base.getMonth() + Math.max(1, months));
    return toDateInput(base);
};

export const ManualSubscriptionModal: React.FC<ManualSubscriptionModalProps> = ({
    organization,
    plans,
    onClose,
    onSuccess,
}) => {
    const todayStr = toDateInput(new Date());
    const [planId, setPlanId] = useState<number>(plans[0]?.id || 0);
    const [status, setStatus] = useState<'ACTIVE' | 'TRIAL'>('ACTIVE');
    const [startDate, setStartDate] = useState<string>(todayStr);
    const [endDate, setEndDate] = useState<string>(addMonthsToDate(todayStr, 1));
    const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
    const [amountPaid, setAmountPaid] = useState<string>('0');
    const [referenceNumber, setReferenceNumber] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!organization) return;
        const defaultPlan = plans.find((p) => p.id === organization.planId) || plans[0];
        const initialStart =
            organization.currentCycleEnd && new Date(organization.currentCycleEnd) > new Date()
                ? organization.currentCycleEnd.split('T')[0]
                : todayStr;
        setStartDate(initialStart);
        if (defaultPlan) {
            setPlanId(defaultPlan.id);
            setEndDate(addMonthsToDate(initialStart, defaultPlan.billingMonths || 1));
            setAmountPaid(String(defaultPlan.discountedPrice ?? defaultPlan.price ?? 0));
        }
        setError(null);
    }, [organization, plans]);

    if (!organization) return null;

    const handlePlanChange = (nextPlanId: number) => {
        setPlanId(nextPlanId);
        const selected = plans.find((p) => p.id === nextPlanId);
        if (selected) {
            setEndDate(addMonthsToDate(startDate, selected.billingMonths || 1));
            if (status === 'ACTIVE') {
                setAmountPaid(String(selected.discountedPrice ?? selected.price ?? 0));
            }
        }
    };

    const handleStatusChange = (nextStatus: 'ACTIVE' | 'TRIAL') => {
        setStatus(nextStatus);
        if (nextStatus === 'TRIAL') {
            setPaymentMethod('COMPLIMENTARY');
            setAmountPaid('0');
            const selected = plans.find((p) => p.id === planId);
            const trialDays = selected?.trialDays || 14;
            const d = new Date(`${startDate}T00:00:00`);
            d.setDate(d.getDate() + trialDays);
            setEndDate(toDateInput(d));
        } else {
            setPaymentMethod('UPI');
            const selected = plans.find((p) => p.id === planId);
            if (selected) {
                setEndDate(addMonthsToDate(startDate, selected.billingMonths || 1));
                setAmountPaid(String(selected.discountedPrice ?? selected.price ?? 0));
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!planId) {
            setError('Please select a subscription plan.');
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            const updated = await assignManualSubscription(organization.id, {
                planId,
                status,
                startDate,
                endDate,
                paymentMethod,
                amountPaid: Number(amountPaid) || 0,
                referenceNumber: referenceNumber.trim() || undefined,
                notes: notes.trim() || undefined,
                extendExisting: !!organization.subscriptionId,
            });
            onSuccess(updated);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save manual subscription');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-cyan-600" />
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                {organization.subscriptionId ? 'Renew / Extend Subscription' : 'Assign Manual Subscription'}
                            </h3>
                            <p className="text-xs text-slate-500">{organization.organizationName}</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
                    {error && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Plan</label>
                            <select
                                value={planId}
                                onChange={(e) => handlePlanChange(Number(e.target.value))}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            >
                                {plans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.planName} ({p.billingCycle || `${p.billingMonths}m`}) - ₹{p.discountedPrice ?? p.price}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                            <select
                                value={status}
                                onChange={(e) => handleStatusChange(e.target.value as 'ACTIVE' | 'TRIAL')}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            >
                                <option value="ACTIVE">ACTIVE (Paid)</option>
                                <option value="TRIAL">TRIAL</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                <Calendar className="w-3.5 h-3.5 inline mr-1" />
                                Start Date
                            </label>
                            <input
                                type="date"
                                required
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                <Calendar className="w-3.5 h-3.5 inline mr-1" />
                                Valid Till (End Date)
                            </label>
                            <input
                                type="date"
                                required
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            >
                                <option value="UPI">UPI</option>
                                <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                                <option value="CASH">Cash</option>
                                <option value="CHEQUE">Cheque</option>
                                <option value="COMPLIMENTARY">Complimentary / Free</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Paid (INR)</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={amountPaid}
                                onChange={(e) => setAmountPaid(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Reference / UTR / Receipt No.</label>
                        <input
                            type="text"
                            placeholder="e.g., UTR123456789 or Receipt #042"
                            value={referenceNumber}
                            onChange={(e) => setReferenceNumber(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                        <textarea
                            rows={2}
                            placeholder="Optional remarks for audit trail..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60"
                        >
                            {submitting ? 'Saving...' : 'Save Subscription'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
