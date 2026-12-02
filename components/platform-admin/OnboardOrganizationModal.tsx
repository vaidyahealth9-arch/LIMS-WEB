import React, { useState } from 'react';
import { X, Building2, UserPlus, CreditCard } from 'lucide-react';
import {
    onboardOrganization,
    PlatformOrganizationSummary,
    SubscriptionPlanOption,
} from '../../services/platformAdminApi';

interface OnboardOrganizationModalProps {
    isOpen: boolean;
    plans: SubscriptionPlanOption[];
    onClose: () => void;
    onSuccess: (created: PlatformOrganizationSummary) => void;
}

const toDateInput = (d: Date): string => d.toISOString().split('T')[0];

const addDays = (startIso: string, days: number): string => {
    const base = new Date(`${startIso}T00:00:00`);
    base.setDate(base.getDate() + days);
    return toDateInput(base);
};

export const OnboardOrganizationModal: React.FC<OnboardOrganizationModalProps> = ({
    isOpen,
    plans,
    onClose,
    onSuccess,
}) => {
    const todayStr = toDateInput(new Date());

    const [organizationName, setOrganizationName] = useState('');
    const [orgType, setOrgType] = useState('laboratory');
    const [localIdentifierValue, setLocalIdentifierValue] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [gstin, setGstin] = useState('');

    const [adminUsername, setAdminUsername] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [adminFirstName, setAdminFirstName] = useState('');
    const [adminLastName, setAdminLastName] = useState('');

    const [assignSubscription, setAssignSubscription] = useState(true);
    const [planId, setPlanId] = useState<number>(plans[0]?.id || 0);
    const [subscriptionStatus, setSubscriptionStatus] = useState<'TRIAL' | 'ACTIVE'>('TRIAL');
    const [startDate, setStartDate] = useState(todayStr);
    const [endDate, setEndDate] = useState(addDays(todayStr, 14));
    const [paymentMethod, setPaymentMethod] = useState('COMPLIMENTARY');
    const [amountPaid, setAmountPaid] = useState('0');
    const [referenceNumber, setReferenceNumber] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const selectedPlan = plans.find((p) => p.id === (planId || plans[0]?.id));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            const res = await onboardOrganization({
                organizationName,
                orgType,
                localIdentifierValue,
                contactPhone: contactPhone || undefined,
                contactEmail: contactEmail || undefined,
                city: city || undefined,
                state: state || undefined,
                gstin: gstin || undefined,
                adminUsername,
                adminPassword,
                adminFirstName,
                adminLastName: adminLastName || undefined,
                assignSubscription,
                planId: assignSubscription ? (planId || plans[0]?.id) : undefined,
                subscriptionStatus: assignSubscription ? subscriptionStatus : undefined,
                startDate: assignSubscription ? startDate : undefined,
                endDate: assignSubscription ? endDate : undefined,
                paymentMethod: assignSubscription ? paymentMethod : undefined,
                amountPaid: assignSubscription ? Number(amountPaid) || 0 : undefined,
                referenceNumber: assignSubscription && referenceNumber ? referenceNumber : undefined,
            });
            onSuccess(res.organization);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to onboard organization');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-8 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-cyan-600" />
                        <h3 className="text-base font-bold text-slate-900">Onboard New Organization</h3>
                    </div>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm max-h-[80vh] overflow-y-auto">
                    {error && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                            {error}
                        </div>
                    )}

                    {/* Section 1: Organization */}
                    <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-cyan-600" />
                            1. Organization Details
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={organizationName}
                                    onChange={(e) => setOrganizationName(e.target.value)}
                                    placeholder="e.g., Apollo Diagnostics"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Lab Code (Unique) *</label>
                                <input
                                    type="text"
                                    required
                                    value={localIdentifierValue}
                                    onChange={(e) => setLocalIdentifierValue(e.target.value)}
                                    placeholder="e.g., APOLLO-BLR-01"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Type *</label>
                                <select
                                    value={orgType}
                                    onChange={(e) => setOrgType(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                >
                                    <option value="laboratory">Laboratory</option>
                                    <option value="hospital">Hospital</option>
                                    <option value="referring_clinic">Referring Clinic</option>
                                    <option value="government_agency">Government Agency</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                                <input
                                    type="text"
                                    value={contactPhone}
                                    onChange={(e) => setContactPhone(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                                <input
                                    type="email"
                                    value={contactEmail}
                                    onChange={(e) => setContactEmail(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                                    <input
                                        type="text"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                                    <input
                                        type="text"
                                        value={state}
                                        onChange={(e) => setState(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Initial Lab Admin */}
                    <div className="pt-3 border-t border-slate-100">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                            <UserPlus className="w-3.5 h-3.5 text-teal-600" />
                            2. Initial Lab Admin Account
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin First Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={adminFirstName}
                                    onChange={(e) => setAdminFirstName(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Last Name</label>
                                <input
                                    type="text"
                                    value={adminLastName}
                                    onChange={(e) => setAdminLastName(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Username *</label>
                                <input
                                    type="text"
                                    required
                                    minLength={3}
                                    value={adminUsername}
                                    onChange={(e) => setAdminUsername(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password *</label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={adminPassword}
                                    onChange={(e) => setAdminPassword(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 3: Optional Initial Subscription */}
                    <div className="pt-3 border-t border-slate-100">
                        <label className="flex items-center gap-2 cursor-pointer mb-3">
                            <input
                                type="checkbox"
                                checked={assignSubscription}
                                onChange={(e) => setAssignSubscription(e.target.checked)}
                                className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                            />
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                <CreditCard className="w-3.5 h-3.5 text-cyan-600" />
                                3. Assign Initial Subscription / Trial
                            </span>
                        </label>

                        {assignSubscription && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Plan</label>
                                    <select
                                        value={planId || plans[0]?.id || ''}
                                        onChange={(e) => {
                                            const nextId = Number(e.target.value);
                                            setPlanId(nextId);
                                            const p = plans.find((x) => x.id === nextId);
                                            if (p && subscriptionStatus === 'ACTIVE') {
                                                setAmountPaid(String(p.discountedPrice ?? p.price ?? 0));
                                            }
                                        }}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    >
                                        {plans.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.planName} (₹{p.discountedPrice ?? p.price})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                                    <select
                                        value={subscriptionStatus}
                                        onChange={(e) => {
                                            const next = e.target.value as 'TRIAL' | 'ACTIVE';
                                            setSubscriptionStatus(next);
                                            if (next === 'TRIAL') {
                                                setPaymentMethod('COMPLIMENTARY');
                                                setAmountPaid('0');
                                                setEndDate(addDays(startDate, selectedPlan?.trialDays || 14));
                                            } else {
                                                setPaymentMethod('UPI');
                                                setAmountPaid(String(selectedPlan?.discountedPrice ?? selectedPlan?.price ?? 0));
                                                setEndDate(addDays(startDate, (selectedPlan?.billingMonths || 1) * 30));
                                            }
                                        }}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    >
                                        <option value="TRIAL">TRIAL</option>
                                        <option value="ACTIVE">ACTIVE (Paid)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Till</label>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                                    <select
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    >
                                        <option value="COMPLIMENTARY">Complimentary / Trial</option>
                                        <option value="UPI">UPI</option>
                                        <option value="BANK_TRANSFER">Bank Transfer</option>
                                        <option value="CASH">Cash</option>
                                        <option value="CHEQUE">Cheque</option>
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
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Reference / UTR (Optional)</label>
                                    <input
                                        type="text"
                                        value={referenceNumber}
                                        onChange={(e) => setReferenceNumber(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
                            className="px-5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60"
                        >
                            {submitting ? 'Onboarding...' : 'Onboard Organization'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
