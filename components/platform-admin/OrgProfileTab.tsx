import React, { useEffect, useState } from 'react';
import { GitBranch, Plus, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import {
    createSatelliteBranch,
    listSatelliteBranches,
    PlatformOrganizationSummary,
    updateOrganization,
    updateOrganizationStatus,
} from '../../services/platformAdminApi';

interface OrgProfileTabProps {
    organization: PlatformOrganizationSummary;
    onUpdated: (updated: PlatformOrganizationSummary) => void;
}

export const OrgProfileTab: React.FC<OrgProfileTabProps> = ({ organization, onUpdated }) => {
    const [orgName, setOrgName] = useState(organization.organizationName || '');
    const [orgType, setOrgType] = useState(organization.orgType || 'laboratory');
    const [contactPhone, setContactPhone] = useState(organization.contactPhone || '');
    const [contactEmail, setContactEmail] = useState(organization.contactEmail || '');
    const [city, setCity] = useState(organization.city || '');
    const [state, setState] = useState(organization.state || '');
    const [gstin, setGstin] = useState(organization.gstin || '');

    const [branches, setBranches] = useState<PlatformOrganizationSummary[]>([]);
    const [showAddBranch, setShowAddBranch] = useState(false);
    const [branchName, setBranchName] = useState('');
    const [branchCode, setBranchCode] = useState('');
    const [branchCity, setBranchCity] = useState('');
    const [isCollectionCentre, setIsCollectionCentre] = useState(true);

    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        setOrgName(organization.organizationName || '');
        setOrgType(organization.orgType || 'laboratory');
        setContactPhone(organization.contactPhone || '');
        setContactEmail(organization.contactEmail || '');
        setCity(organization.city || '');
        setState(organization.state || '');
        setGstin(organization.gstin || '');
        listSatelliteBranches(organization.id).then(setBranches).catch(() => setBranches([]));
    }, [organization]);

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
            setMessage({ type: 'ok', text: 'Organization profile updated.' });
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

    const handleCreateBranch = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            const created = await createSatelliteBranch(organization.id, {
                organizationName: branchName,
                orgType: 'laboratory',
                localIdentifierValue: branchCode,
                isCollectionCentre,
                city: branchCity || undefined,
            });
            setBranches((prev) => [...prev, created]);
            onUpdated({ ...organization, branchCount: (organization.branchCount || 0) + 1 });
            setShowAddBranch(false);
            setBranchName('');
            setBranchCode('');
            setBranchCity('');
            setMessage({ type: 'ok', text: `Satellite branch '${created.organizationName}' created.` });
        } catch (err) {
            setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to create branch' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-5">
            {message && (
                <div className={`p-3 rounded-xl text-xs border ${
                    message.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}>
                    {message.text}
                </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-4">Organization Profile</h3>
                <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name</label>
                        <input type="text" required value={orgName} onChange={(e) => setOrgName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                        <select value={orgType} onChange={(e) => setOrgType(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                            <option value="laboratory">Laboratory</option>
                            <option value="hospital">Hospital</option>
                            <option value="referring_clinic">Referring Clinic</option>
                            <option value="government_agency">Government Agency</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                        <input type="text" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                        <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                        <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                        <input type="text" value={state} onChange={(e) => setState(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN</label>
                        <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                    </div>
                    <div className="sm:col-span-2 flex justify-end pt-2">
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60">
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Satellite Branches — deferred from this release
            <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <GitBranch className="w-4 h-4 text-teal-600" />
                        <h3 className="text-sm font-bold text-slate-900">Satellite Branches ({branches.length})</h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowAddBranch(true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Add Satellite Branch
                    </button>
                </div>
                {branches.length === 0 ? (
                    <div className="text-xs text-slate-500">No satellite branches added yet.</div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {branches.map((b) => (
                            <div key={b.id} className="border border-slate-200 rounded-lg p-3 flex items-center justify-between text-xs">
                                <div>
                                    <div className="font-semibold text-slate-900">{b.organizationName}</div>
                                    <div className="text-slate-500 font-mono mt-0.5">{b.localIdentifierValue}{b.city ? ` • ${b.city}` : ''}</div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700">
                                    {b.isCollectionCentre ? 'Collection Centre' : 'Branch'}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            */}

            {/* Account Access */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
                <div>
                    <div className="text-sm font-bold text-slate-900">Organization Access</div>
                    <div className="text-xs text-slate-500 mt-0.5">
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

            {/* Add Satellite Branch Modal — deferred from this release
            {showAddBranch && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                            <h4 className="text-sm font-bold text-slate-900">Add Satellite Branch</h4>
                            <button type="button" onClick={() => setShowAddBranch(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateBranch} className="p-5 space-y-3 text-sm">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Branch Name *</label>
                                <input type="text" required value={branchName} onChange={(e) => setBranchName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Unique Branch Code *</label>
                                <input type="text" required value={branchCode} onChange={(e) => setBranchCode(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                                <input type="text" value={branchCity} onChange={(e) => setBranchCity(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                            </div>
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                <input type="checkbox" checked={isCollectionCentre} onChange={(e) => setIsCollectionCentre(e.target.checked)} />
                                Mark as Collection Centre
                            </label>
                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <button type="button" onClick={() => setShowAddBranch(false)} className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-60">
                                    {saving ? 'Creating...' : 'Create Branch'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            */}
        </div>
    );
};
