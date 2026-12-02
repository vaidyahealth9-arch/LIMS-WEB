import React, { useState } from 'react';
import type { Organization } from '../../types';
import { addOrganization as createOrganization } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import {
    Building2,
    Plus,
    Phone,
    Mail,
    MapPin,
    CheckCircle2,
    ShieldCheck,
    Truck,
    Layers,
    Tag,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface BranchesSettingsTabProps {
    currentLab: Organization | null;
    branches: Organization[];
    onRefresh: () => void;
}

export const BranchesSettingsTab: React.FC<BranchesSettingsTabProps> = ({
    currentLab,
    branches,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const navigate = useNavigate();
    const [isAddingBranch, setIsAddingBranch] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [branchForm, setBranchForm] = useState({
        organizationName: '',
        contactPhone: '',
        contactEmail: '',
        addressLine1: '',
        city: '',
        state: '',
        postalCode: '',
        b2bDiscountPercent: 20,
    });

    const handleCreateBranch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!branchForm.organizationName.trim()) {
            addNotification({
                type: 'error',
                title: 'Validation Error',
                message: 'Collection Centre branch name is required',
            });
            return;
        }

        setIsSubmitting(true);
        try {
            await createOrganization({
                organizationName: branchForm.organizationName.trim(),
                contactPhone: branchForm.contactPhone.trim() || undefined,
                contactEmail: branchForm.contactEmail.trim() || undefined,
                addressLine1: branchForm.addressLine1.trim() || undefined,
                city: branchForm.city.trim() || undefined,
                state: branchForm.state.trim() || undefined,
                postalCode: branchForm.postalCode.trim() || undefined,
                orgType: 'COLLECTION_CENTRE',
                parentLabId: currentLab?.id,
            });

            addNotification({
                type: 'success',
                title: 'Branch Created',
                message: `Collection Centre "${branchForm.organizationName}" registered successfully!`,
            });
            setIsAddingBranch(false);
            setBranchForm({
                organizationName: '',
                contactPhone: '',
                contactEmail: '',
                addressLine1: '',
                city: '',
                state: '',
                postalCode: '',
                b2bDiscountPercent: 20,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Creation Failed',
                message: err.message || 'Failed to create collection centre branch',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Main Central Lab Profile Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
                            <Building2 className="w-7 h-7" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-bold text-slate-900">
                                    {currentLab?.organizationName || 'Central Processing Laboratory'}
                                </h3>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    Central Hub (NABL/NABH)
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                                Primary diagnostic laboratory processing specimens from satellite collection branches.
                            </p>
                        </div>
                    </div>
                    {/* Collection Centre / Transit Manifests feature deferred from this release
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigate('/transit-manifests')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-cyan-700 bg-cyan-50 border border-cyan-200 rounded-xl hover:bg-cyan-100 transition-colors"
                        >
                            <Truck className="w-4 h-4" />
                            Transit Manifests
                        </button>
                    </div>
                    */}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Contact Phone</span>
                        <div className="flex items-center gap-2 mt-1 text-xs font-semibold text-slate-800">
                            <Phone className="w-3.5 h-3.5 text-cyan-600" />
                            {currentLab?.contactPhone || 'Not specified'}
                        </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Official Email</span>
                        <div className="flex items-center gap-2 mt-1 text-xs font-semibold text-slate-800 truncate">
                            <Mail className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                            <span className="truncate">{currentLab?.contactEmail || 'Not specified'}</span>
                        </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">Lab Location</span>
                        <div className="flex items-center gap-2 mt-1 text-xs font-semibold text-slate-800">
                            <MapPin className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                            <span className="truncate">{[currentLab?.city, currentLab?.state].filter(Boolean).join(', ') || 'Headquarters'}</span>
                        </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">GSTIN / Tax ID</span>
                        <div className="flex items-center gap-2 mt-1 text-xs font-semibold text-slate-800 font-mono">
                            <Tag className="w-3.5 h-3.5 text-cyan-600" />
                            {currentLab?.gstNumber || 'GST-UNREGISTERED'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Satellite Collection Centres Directory — deferred from this release
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h4 className="text-base font-bold text-slate-900">Satellite Collection Centres</h4>
                            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {branches.length} Registered
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Collection centres register patients, collect specimens, and dispatch batch transit manifests to this central lab hub.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsAddingBranch(!isAddingBranch)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        {isAddingBranch ? 'Cancel Registration' : 'Add Collection Centre'}
                    </button>
                </div>

                // Add Branch Inline Form
                {isAddingBranch && (
                    <form onSubmit={handleCreateBranch} className="p-5 rounded-2xl bg-cyan-50/50 border border-cyan-100 space-y-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-cyan-900 uppercase tracking-wider">
                            <Building2 className="w-4 h-4 text-cyan-700" />
                            Register New Satellite Collection Centre
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Branch / Centre Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Vaidya Collection Centre - Indiranagar"
                                    value={branchForm.organizationName}
                                    onChange={(e) => setBranchForm({ ...branchForm, organizationName: e.target.value })}
                                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                                <input
                                    type="text"
                                    placeholder="+91 98765 43210"
                                    value={branchForm.contactPhone}
                                    onChange={(e) => setBranchForm({ ...branchForm, contactPhone: e.target.value })}
                                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                                <input
                                    type="email"
                                    placeholder="branch@vaidyalabs.com"
                                    value={branchForm.contactEmail}
                                    onChange={(e) => setBranchForm({ ...branchForm, contactEmail: e.target.value })}
                                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                                <input
                                    type="text"
                                    placeholder="Door No, Street Name"
                                    value={branchForm.addressLine1}
                                    onChange={(e) => setBranchForm({ ...branchForm, addressLine1: e.target.value })}
                                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">City & State</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        placeholder="City"
                                        value={branchForm.city}
                                        onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                    />
                                    <input
                                        type="text"
                                        placeholder="State"
                                        value={branchForm.state}
                                        onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
                                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">B2B Referral Margin (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="20"
                                    value={branchForm.b2bDiscountPercent}
                                    onChange={(e) => setBranchForm({ ...branchForm, b2bDiscountPercent: Number(e.target.value) })}
                                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsAddingBranch(false)}
                                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-5 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-xl hover:bg-cyan-700 disabled:opacity-50 transition-colors shadow-sm"
                            >
                                {isSubmitting ? 'Registering...' : 'Save Collection Centre'}
                            </button>
                        </div>
                    </form>
                )}

                // Branches List
                {branches.length === 0 ? (
                    <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 rounded-2xl">
                        <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <h5 className="text-sm font-semibold text-slate-700">No Satellite Collection Centres Added</h5>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            Add satellite branches to enable specimen accessioning, barcode label printing, and batch transit dispatch manifests.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {branches.map((b) => (
                            <div key={b.id} className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-cyan-300 transition-all hover:shadow-xs space-y-3">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-700 font-bold text-xs">
                                            {b.organizationName.substring(0, 2).toUpperCase()}
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-bold text-slate-900">{b.organizationName}</h5>
                                            <span className="text-[11px] text-cyan-600 font-medium">Branch ID: #{b.id}</span>
                                        </div>
                                    </div>
                                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                                        Active
                                    </span>
                                </div>

                                <div className="space-y-1.5 text-xs text-slate-600">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                        <span className="truncate">{[b.addressLine1, b.city].filter(Boolean).join(', ') || 'Location unconfigured'}</span>
                                    </div>
                                    {b.contactPhone && (
                                        <div className="flex items-center gap-2">
                                            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                            <span>{b.contactPhone}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                    <span className="text-[11px]">Type: Collection Centre</span>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/transit-manifests')}
                                        className="text-[11px] font-semibold text-cyan-600 hover:text-cyan-800"
                                    >
                                        View Manifests →
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            */}
        </div>
    );
};

export default BranchesSettingsTab;
