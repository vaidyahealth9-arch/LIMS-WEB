import React, { useState } from 'react';
import type { TestPackage, OrganizationTest } from '../../types';
import { createPackage, deletePackage, updatePackage } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import PackageFormModal from '../PackageFormModal';
import { getPackageAccent } from '../../utils/packageColors';
import {
    Layers,
    Plus,
    Search,
    Edit2,
    Trash2,
    CheckCircle2,
    Utensils,
    Clock,
    Tag,
    AlertCircle,
} from 'lucide-react';

interface PackagesSettingsTabProps {
    packages: TestPackage[];
    orgTests: OrganizationTest[];
    organizationId: number;
    onRefresh: () => void;
}

export const PackagesSettingsTab: React.FC<PackagesSettingsTabProps> = ({
    packages,
    orgTests,
    organizationId,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const [searchQuery, setSearchQuery] = useState('');
    const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState<TestPackage | null>(null);

    const filteredPackages = packages.filter((pkg) => {
        const query = searchQuery.toLowerCase();
        return (
            pkg.packageName.toLowerCase().includes(query) ||
            pkg.packageCode.toLowerCase().includes(query) ||
            (pkg.description || '').toLowerCase().includes(query)
        );
    });

    const handleOpenCreateModal = () => {
        setEditingPackage(null);
        setIsPackageModalOpen(true);
    };

    const handleOpenEditModal = (pkg: TestPackage) => {
        setEditingPackage(pkg);
        setIsPackageModalOpen(true);
    };

    const handleDeletePackage = async (pkg: TestPackage) => {
        if (!window.confirm(`Are you sure you want to delete test package "${pkg.packageName}"?`)) {
            return;
        }

        try {
            await deletePackage(pkg.id);
            addNotification({
                type: 'success',
                title: 'Package Deleted',
                message: `Package "${pkg.packageName}" removed successfully.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Delete Failed',
                message: err.message || 'Failed to delete package.',
            });
        }
    };

    const handleToggleActive = async (pkg: TestPackage) => {
        try {
            await updatePackage(pkg.id, { isActive: !pkg.isActive });
            addNotification({
                type: 'success',
                title: 'Status Updated',
                message: `Package "${pkg.packageName}" is now ${!pkg.isActive ? 'Active' : 'Inactive'}.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Update Failed',
                message: err.message || 'Failed to update package status.',
            });
        }
    };

    const handleSavePackage = async (pkgData: {
        packageName: string;
        packageCode: string;
        description: string;
        price: number;
        fastingRequired: boolean;
        tatHours: number;
        isActive: boolean;
        highlightColor: string;
        testIds: number[];
    }) => {
        if (editingPackage) {
            await updatePackage(editingPackage.id, pkgData);
            addNotification({
                type: 'success',
                title: 'Package Updated',
                message: `Package "${pkgData.packageName}" updated successfully.`,
            });
        } else {
            await createPackage(organizationId, pkgData);
            addNotification({
                type: 'success',
                title: 'Package Created',
                message: `Package "${pkgData.packageName}" created successfully.`,
            });
        }
        onRefresh();
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Health Checkup Packages & Test Bundles</h3>
                            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {packages.length} Configured Packages
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Group multiple individual laboratory tests into discounted wellness profiles (e.g., Executive Health, Comprehensive Diabetic, Senior Citizen).
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Create New Package
                    </button>
                </div>

                {/* Search Bar */}
                <div className="mt-6 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Search packages by name, code, or category..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none transition-colors"
                    />
                </div>
            </div>

            {/* Packages Grid */}
            {filteredPackages.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                    <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h5 className="text-sm font-semibold text-slate-700">No Test Packages Found</h5>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        Create bundles to offer multi-test health checkup profiles with consolidated billing and reporting.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredPackages.map((pkg) => {
                        const individualTotal = (pkg.tests || []).reduce((sum, item) => {
                            const orgTest = orgTests.find((t) => t.testId === item.testId);
                            return sum + (orgTest?.price || 0);
                        }, 0);
                        const savingsPercent =
                            individualTotal > pkg.price
                                ? Math.round(((individualTotal - pkg.price) / individualTotal) * 100)
                                : 0;
                        const accent = getPackageAccent(pkg.highlightColor);

                        return (
                            <div
                                key={pkg.id}
                                className={`rounded-2xl border p-5 transition-all bg-white hover:shadow-md flex flex-col justify-between relative overflow-hidden ${
                                    pkg.isActive ? 'border-slate-200/90' : 'border-slate-200 bg-slate-50/50 opacity-75'
                                }`}
                                style={pkg.isActive ? { borderTopWidth: '4px', borderTopColor: accent.hex } : undefined}
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span
                                                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border"
                                                style={{
                                                    backgroundColor: accent.softBg,
                                                    color: accent.hex,
                                                    borderColor: accent.softBorder,
                                                }}
                                            >
                                                <span
                                                    className="w-1.5 h-1.5 rounded-full"
                                                    style={{ backgroundColor: accent.hex }}
                                                />
                                                GENERAL HEALTH
                                            </span>
                                            <h4 className="text-sm font-bold text-slate-900 mt-1.5">{pkg.packageName}</h4>
                                            <span className="text-xs font-mono text-slate-500">{pkg.packageCode}</span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleActive(pkg)}
                                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border transition-colors ${
                                                pkg.isActive
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                                            }`}
                                        >
                                            {pkg.isActive ? 'Active' : 'Disabled'}
                                        </button>
                                    </div>

                                    {pkg.description && (
                                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                                            {pkg.description}
                                        </p>
                                    )}

                                    {/* Pricing Breakdown */}
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Bundle Tariff</span>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-base font-extrabold text-slate-900">₹{pkg.price}</span>
                                                {individualTotal > pkg.price && (
                                                    <span className="text-xs text-slate-400 line-through">₹{individualTotal}</span>
                                                )}
                                            </div>
                                        </div>

                                        {savingsPercent > 0 && (
                                            <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                Save {savingsPercent}%
                                            </span>
                                        )}
                                    </div>

                                    {/* Specimen & Tests Badges */}
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 font-medium">
                                            <Layers className="w-3 h-3 text-cyan-600" />
                                            {pkg.tests?.length || 0} Tests Included
                                        </span>
                                        {pkg.fastingRequired && (
                                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-700 font-medium border border-amber-200">
                                                <Utensils className="w-3 h-3 text-amber-600" />
                                                Fasting 10-12h
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-[11px] text-slate-400">
                                        TAT: {pkg.tatHours ? `${pkg.tatHours} hours` : 'Same day'}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenEditModal(pkg)}
                                            className="p-1.5 text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                                            title="Edit Package"
                                        >
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeletePackage(pkg)}
                                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                            title="Delete Package"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Package Form Modal */}
            <PackageFormModal
                isOpen={isPackageModalOpen}
                existingPackage={editingPackage}
                availableTests={orgTests || []}
                onClose={() => setIsPackageModalOpen(false)}
                onSave={handleSavePackage}
            />
        </div>
    );
};

export default PackagesSettingsTab;
