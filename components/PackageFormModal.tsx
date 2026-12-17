import React, { useState, useEffect, useMemo } from 'react';
import type { TestPackage, OrganizationTest } from '../types';
import { X, Search, Check, Layers, AlertCircle, Clock, Utensils } from 'lucide-react';
import PackageColorPicker from './PackageColorPicker';
import { DEFAULT_PACKAGE_COLOR, normalizeHexColor } from '../utils/packageColors';

interface PackageFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (pkgData: {
        packageName: string;
        packageCode: string;
        description: string;
        price: number;
        fastingRequired: boolean;
        tatHours: number;
        isActive: boolean;
        highlightColor: string;
        testIds: number[];
    }) => Promise<void>;
    existingPackage?: TestPackage | null;
    availableTests: OrganizationTest[];
}

const PackageFormModal: React.FC<PackageFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    existingPackage,
    availableTests = [],
}) => {
    const [packageName, setPackageName] = useState('');
    const [packageCode, setPackageCode] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState<number>(0);
    const [fastingRequired, setFastingRequired] = useState(false);
    const [tatHours, setTatHours] = useState(24);
    const [isActive, setIsActive] = useState(true);
    const [highlightColor, setHighlightColor] = useState(DEFAULT_PACKAGE_COLOR);
    const [selectedTestIds, setSelectedTestIds] = useState<number[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (existingPackage) {
            setPackageName(existingPackage.packageName || '');
            setPackageCode(existingPackage.packageCode || '');
            setDescription(existingPackage.description || '');
            setPrice(existingPackage.price || 0);
            setFastingRequired(Boolean(existingPackage.fastingRequired));
            setTatHours(existingPackage.tatHours || 24);
            setIsActive(existingPackage.isActive ?? true);
            setHighlightColor(normalizeHexColor(existingPackage.highlightColor) || DEFAULT_PACKAGE_COLOR);
            setSelectedTestIds(existingPackage.tests ? existingPackage.tests.map(t => t.testId) : []);
        } else {
            setPackageName('');
            setPackageCode('');
            setDescription('');
            setPrice(0);
            setFastingRequired(false);
            setTatHours(24);
            setIsActive(true);
            setHighlightColor(DEFAULT_PACKAGE_COLOR);
            setSelectedTestIds([]);
        }
        setError(null);
    }, [existingPackage, isOpen]);

    // Calculate individual test prices sum to compute savings
    const individualTotal = useMemo(() => {
        return selectedTestIds.reduce((sum, tid) => {
            const orgTest = availableTests.find(t => t.testId === tid);
            return sum + (orgTest?.price || 0);
        }, 0);
    }, [selectedTestIds, availableTests]);

    const savingsAmount = Math.max(0, individualTotal - price);
    const savingsPercent = individualTotal > 0 ? Math.round((savingsAmount / individualTotal) * 100) : 0;

    const selectedTests = useMemo(() => {
        const selectedSet = new Set(selectedTestIds);
        return availableTests
            .filter(t => selectedSet.has(t.testId))
            .sort((a, b) =>
                (a.testName || '').localeCompare(b.testName || '', undefined, { sensitivity: 'base' })
            );
    }, [availableTests, selectedTestIds]);

    const filteredTests = useMemo(() => {
        const selectedSet = new Set(selectedTestIds);
        const sorted = [...availableTests].sort((a, b) => {
            const aSelected = selectedSet.has(a.testId) ? 0 : 1;
            const bSelected = selectedSet.has(b.testId) ? 0 : 1;
            if (aSelected !== bSelected) return aSelected - bSelected;
            return (a.testName || '').localeCompare(b.testName || '', undefined, { sensitivity: 'base' });
        });
        if (!searchTerm.trim()) return sorted;
        const q = searchTerm.toLowerCase();
        return sorted.filter(t =>
            (t.testName || '').toLowerCase().includes(q) ||
            (t.testLocalCode || t.testCode || '').toLowerCase().includes(q) ||
            (t.department && t.department.toLowerCase().includes(q))
        );
    }, [availableTests, searchTerm, selectedTestIds]);

    const toggleTest = (testId: number) => {
        setSelectedTestIds(prev =>
            prev.includes(testId) ? prev.filter(id => id !== testId) : [...prev, testId]
        );
    };

    const handleSelectAllFiltered = () => {
        const filteredIds = filteredTests.map(t => t.testId);
        const allSelected = filteredIds.every(id => selectedTestIds.includes(id));
        if (allSelected) {
            setSelectedTestIds(prev => prev.filter(id => !filteredIds.includes(id)));
        } else {
            setSelectedTestIds(prev => Array.from(new Set([...prev, ...filteredIds])));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!packageName.trim()) {
            setError('Package name is required.');
            return;
        }
        if (selectedTestIds.length === 0) {
            setError('Please select at least one test to include in this package.');
            return;
        }

        try {
            setIsSubmitting(true);
            setError(null);
            await onSave({
                packageName: packageName.trim(),
                packageCode: existingPackage ? packageCode : '',
                description: description.trim(),
                price: Number(price) || 0,
                fastingRequired,
                tatHours: Number(tatHours) || 24,
                isActive,
                highlightColor: normalizeHexColor(highlightColor) || DEFAULT_PACKAGE_COLOR,
                testIds: selectedTestIds,
            });
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to save package');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
                {/* Header */}
                <div className="shrink-0 px-6 py-4 bg-gradient-to-r from-teal-600 to-cyan-700 text-white flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/10 rounded-lg">
                            <Layers className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold">
                                {existingPackage ? 'Edit Package / Bundle' : 'Create New Test Package'}
                            </h2>
                            <p className="text-xs text-teal-100">
                                Group multiple tests into a discounted bundle with consolidated reporting
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {error && (
                    <div className="shrink-0 mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700 text-xs">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
                    <div className="flex-1 overflow-y-auto p-6 space-y-5">
                    {/* Basic details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Package Name <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={packageName}
                                onChange={e => setPackageName(e.target.value)}
                                placeholder="e.g., Executive Health Checkup"
                                className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Package Code (System Generated)
                            </label>
                            <input
                                type="text"
                                readOnly
                                disabled
                                value={existingPackage ? packageCode : 'Auto-generated (e.g. PKG-XXXX-001)'}
                                className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Package Bundle Price (₹) <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={price}
                                onChange={e => setPrice(Number(e.target.value))}
                                className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                Turnaround Time (TAT Hours)
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={tatHours}
                                onChange={e => setTatHours(Number(e.target.value))}
                                className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                            />
                        </div>
                    </div>

                    {/* Checkboxes & Description */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Patient Notes</label>
                            <textarea
                                rows={2}
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                placeholder="Includes CBC, Lipid Profile, Liver Function..."
                                className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                            />
                        </div>

                        <div className="flex flex-col justify-center gap-3 pt-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={fastingRequired}
                                    onChange={e => setFastingRequired(e.target.checked)}
                                    className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                                />
                                <span className="flex items-center gap-1">
                                    <Utensils className="w-3.5 h-3.5 text-amber-500" />
                                    10-12 Hours Fasting Required
                                </span>
                            </label>

                            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isActive}
                                    onChange={e => setIsActive(e.target.checked)}
                                    className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                                />
                                <span>Active (Available for registration & billing)</span>
                            </label>
                        </div>
                    </div>

                    {/* Highlight Colour Picker */}
                    <PackageColorPicker
                        value={highlightColor}
                        packageName={packageName}
                        onChange={setHighlightColor}
                    />

                    {/* Pricing comparison summary */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between text-xs gap-3">
                        <div>
                            <span className="text-slate-500">Selected Tests ({selectedTestIds.length}):</span>{' '}
                            <span className="font-semibold text-slate-700">₹{individualTotal.toFixed(2)}</span>
                        </div>
                        <div>
                            <span className="text-slate-500">Package Offer:</span>{' '}
                            <span className="font-bold text-teal-700 text-sm">₹{price.toFixed(2)}</span>
                        </div>
                        {savingsAmount > 0 && (
                            <div className="bg-teal-100 text-teal-800 font-semibold px-2.5 py-1 rounded-md text-[11px]">
                                Patient Saves: ₹{savingsAmount.toFixed(2)} ({savingsPercent}% OFF)
                            </div>
                        )}
                    </div>

                    {/* Selected Tests Summary Chips */}
                    {selectedTests.length > 0 && (
                        <div className="bg-teal-50/60 border border-teal-200/80 rounded-xl p-3">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[11px] font-semibold text-teal-800 uppercase tracking-wide">
                                    Selected Tests ({selectedTests.length})
                                </span>
                                {selectedTests.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedTestIds([])}
                                        className="text-[11px] font-medium text-rose-600 hover:text-rose-700 transition-colors"
                                    >
                                        Clear all
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                                {selectedTests.map(t => (
                                    <span
                                        key={t.testId}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white text-teal-900 border border-teal-200"
                                    >
                                        <span className="truncate max-w-[200px]" title={t.testName}>
                                            {t.testName}
                                        </span>
                                        <span className="text-[10px] text-teal-600 font-normal">
                                            ₹{(t.price || 0).toFixed(0)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => toggleTest(t.testId)}
                                            aria-label={`Remove ${t.testName}`}
                                            className="p-0.5 rounded-full text-teal-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Test Selection Table */}
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-semibold text-slate-700">
                                Select Included Tests ({selectedTestIds.length} chosen)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleSelectAllFiltered}
                                    className="text-[11px] text-teal-600 hover:text-teal-800 font-medium"
                                >
                                    Select / Deselect Visible
                                </button>
                                <div className="relative">
                                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                                    <input
                                        type="text"
                                        placeholder="Search tests..."
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="pl-7 pr-2 h-7 text-xs border border-slate-200 rounded-md w-44 focus:outline-hidden focus:border-teal-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="border border-slate-200 rounded-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                            {filteredTests.length === 0 ? (
                                <div className="p-4 text-center text-xs text-slate-400">No tests match your filter</div>
                            ) : (
                                filteredTests.map(t => {
                                    const isSelected = selectedTestIds.includes(t.testId);
                                    const code = t.testLocalCode || t.testCode;
                                    return (
                                        <div
                                            key={t.testId}
                                            onClick={() => toggleTest(t.testId)}
                                            className={`p-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                                                isSelected ? 'bg-teal-50/70 hover:bg-teal-100/50' : 'hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                                                    isSelected ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-300'
                                                }`}>
                                                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-slate-800">{t.testName}</span>
                                                    {code && (
                                                        <span className="text-slate-400 text-[10px] ml-2">({code})</span>
                                                    )}
                                                    {t.department && (
                                                        <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
                                                            {t.department}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="font-medium text-slate-600">
                                                ₹{t.price ? t.price.toFixed(2) : '0.00'}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="shrink-0 px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
                        >
                            {isSubmitting ? 'Saving...' : existingPackage ? 'Update Package' : 'Create Package'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PackageFormModal;
