import React, { useEffect, useState } from 'react';
import { X, Building2, KeyRound, Receipt, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
    getOrganizationPayments,
    PlatformOrganizationSummary,
    resetAdminPassword,
    SubscriptionPaymentRecord,
    updateOrganization,
    updateOrganizationStatus,
} from '../../services/platformAdminApi';

interface OrganizationDetailsModalProps {
    organization: PlatformOrganizationSummary | null;
    onClose: () => void;
    onUpdated: (updated: PlatformOrganizationSummary) => void;
}

type TabKey = 'profile' | 'admin' | 'payments';

const formatDate = (iso?: string): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const OrganizationDetailsModal: React.FC<OrganizationDetailsModalProps> = ({
    organization,
    onClose,
    onUpdated,
}) => {
    const [tab, setTab] = useState<TabKey>('profile');
    const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
    const [loadingPayments, setLoadingPayments] = useState(false);

    const [orgName, setOrgName] = useState('');
    const [orgType, setOrgType] = useState('laboratory');
    const [contactPhone, setContactPhone] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [gstin, setGstin] = useState('');

    const [newPassword, setNewPassword] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        if (!organization) return;
        setTab('profile');
        setOrgName(organization.organizationName || '');
        setOrgType(organization.orgType || 'laboratory');
        setContactPhone(organization.contactPhone || '');
        setContactEmail(organization.contactEmail || '');
        setCity(organization.city || '');
        setState(organization.state || '');
        setGstin(organization.gstin || '');
        setNewPassword('');
        setMessage(null);
    }, [organization]);

    useEffect(() => {
        if (!organization || tab !== 'payments') return;
        setLoadingPayments(true);
        getOrganizationPayments(organization.id)
            .then(setPayments)
            .catch(() => setPayments([]))
            .finally(() => setLoadingPayments(false));
    }, [organization, tab]);

    if (!organization) return null;

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            const updated = await updateOrganization(organization.id, {
                organizationName: orgName,
                orgType,
                contactPhone: contactPhone || undefined,
                contactEmail: contactEmail || undefined,
                city: city || undefined,
                state: state || undefined,
                gstin: gstin || undefined,
            });
            onUpdated(updated);
            setMessage({ type: 'ok', text: 'Organization details updated.' });
        } catch (err) {
            setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Update failed' });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async () => {
        setSaving(true);
        setMessage(null);
        try {
            const updated = await updateOrganizationStatus(organization.id, !organization.isActive);
            onUpdated(updated);
            setMessage({
                type: 'ok',
                text: updated.isActive ? 'Organization reactivated.' : 'Organization suspended.',
            });
        } catch (err) {
            setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Status update failed' });
        } finally {
            setSaving(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            await resetAdminPassword(organization.id, newPassword, organization.adminUserId);
            setNewPassword('');
            setMessage({ type: 'ok', text: 'Admin password reset successfully.' });
        } catch (err) {
            setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Password reset failed' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">{organization.organizationName}</h3>
                        <p className="text-xs text-slate-500 font-mono">{organization.localIdentifierValue}</p>
                    </div>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 px-6 gap-4 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => { setTab('profile'); setMessage(null); }}
                        className={`py-3 border-b-2 flex items-center gap-1.5 ${tab === 'profile' ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500'}`}
                    >
                        <Building2 className="w-3.5 h-3.5" />
                        Profile &amp; Status
                    </button>
                    <button
                        type="button"
                        onClick={() => { setTab('admin'); setMessage(null); }}
                        className={`py-3 border-b-2 flex items-center gap-1.5 ${tab === 'admin' ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500'}`}
                    >
                        <KeyRound className="w-3.5 h-3.5" />
                        Admin Account
                    </button>
                    <button
                        type="button"
                        onClick={() => { setTab('payments'); setMessage(null); }}
                        className={`py-3 border-b-2 flex items-center gap-1.5 ${tab === 'payments' ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500'}`}
                    >
                        <Receipt className="w-3.5 h-3.5" />
                        Payment History
                    </button>
                </div>

                <div className="p-6 text-sm max-h-[70vh] overflow-y-auto">
                    {message && (
                        <div className={`mb-4 p-3 rounded-lg text-xs border ${
                            message.type === 'ok'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-rose-50 border-rose-200 text-rose-700'
                        }`}>
                            {message.text}
                        </div>
                    )}

                    {tab === 'profile' && (
                        <div className="space-y-5">
                            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={orgName}
                                        onChange={(e) => setOrgName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                                    <select
                                        value={orgType}
                                        onChange={(e) => setOrgType(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        <option value="laboratory">Laboratory</option>
                                        <option value="hospital">Hospital</option>
                                        <option value="referring_clinic">Referring Clinic</option>
                                        <option value="government_agency">Government Agency</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                                    <input
                                        type="text"
                                        value={contactPhone}
                                        onChange={(e) => setContactPhone(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={contactEmail}
                                        onChange={(e) => setContactEmail(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                                    <input
                                        type="text"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN</label>
                                    <input
                                        type="text"
                                        value={gstin}
                                        onChange={(e) => setGstin(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                                    />
                                </div>
                                <div className="sm:col-span-2 flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60"
                                    >
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>

                            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                                <div>
                                    <div className="text-xs font-bold text-slate-800">Account Access</div>
                                    <div className="text-xs text-slate-500">
                                        {organization.isActive
                                            ? 'Organization users can log in normally.'
                                            : 'Organization is suspended; users cannot log in.'}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleToggleActive}
                                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold ${
                                        organization.isActive
                                            ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    }`}
                                >
                                    {organization.isActive ? (
                                        <>
                                            <ShieldAlert className="w-4 h-4" />
                                            Suspend Organization
                                        </>
                                    ) : (
                                        <>
                                            <ShieldCheck className="w-4 h-4" />
                                            Reactivate Organization
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {tab === 'admin' && (
                        <form onSubmit={handleResetPassword} className="space-y-4">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <span className="text-slate-500">Primary Admin Username: </span>
                                <span className="font-bold text-slate-900">{organization.adminUsername || 'Not found'}</span>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (min 6 chars)</label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password for org admin"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={saving || !organization.adminUsername}
                                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60"
                                >
                                    {saving ? 'Resetting...' : 'Reset Admin Password'}
                                </button>
                            </div>
                        </form>
                    )}

                    {tab === 'payments' && (
                        <div>
                            {loadingPayments ? (
                                <div className="text-xs text-slate-500 py-6 text-center">Loading payment history...</div>
                            ) : payments.length === 0 ? (
                                <div className="text-xs text-slate-500 py-6 text-center">No subscription payments recorded yet.</div>
                            ) : (
                                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                    <table className="min-w-full divide-y divide-slate-200 text-xs">
                                        <thead className="bg-slate-50 font-semibold text-slate-600">
                                            <tr>
                                                <th className="px-3 py-2 text-left">Date</th>
                                                <th className="px-3 py-2 text-left">Mode / Ref</th>
                                                <th className="px-3 py-2 text-left">Validity Cycle</th>
                                                <th className="px-3 py-2 text-right">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {payments.map((p) => (
                                                <tr key={p.id}>
                                                    <td className="px-3 py-2">{formatDate(p.paymentDate || p.createdAt)}</td>
                                                    <td className="px-3 py-2">
                                                        <div className="font-semibold text-slate-800">{p.paymentMethod || 'RAZORPAY'}</div>
                                                        <div className="text-[11px] text-slate-500 font-mono">
                                                            {p.referenceNumber || p.razorpayPaymentId || '—'}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatDate(p.cycleStart)} → {formatDate(p.cycleEnd)}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-semibold text-slate-900">
                                                        ₹{p.amount}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
