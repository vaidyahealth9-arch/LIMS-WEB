import React, { useState } from 'react';
import type { OrganizationTest, MasterTest, Analyte, SpecimenType } from '../../types';
import {
    bulkUpdateOrganizationTestPrices,
    createCustomTest,
    createOrUpdateOrganizationTest,
    setAnalytesForOrganizationTest,
    updateCustomTest,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import TestFormModal from '../TestFormModal';
import DataTable, { DataTableColumn } from '../common/DataTable';
import {
    FlaskConical,
    Search,
    Edit2,
    Save,
    Plus,
    Globe,
    Building2,
    CheckCircle2,
} from 'lucide-react';

interface CatalogSettingsTabProps {
    orgTests: OrganizationTest[];
    masterTests: MasterTest[];
    analytes: Analyte[];
    specimenTypes: SpecimenType[];
    organizationId: number;
    onRefresh: () => void;
}

export const CatalogSettingsTab: React.FC<CatalogSettingsTabProps> = ({
    orgTests,
    masterTests,
    analytes,
    specimenTypes,
    organizationId,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [catalogScope, setCatalogScope] = useState<'global' | 'custom'>('global');
    const [priceEdits, setPriceEdits] = useState<Record<number, number>>({});
    const [isSavingPrices, setIsSavingPrices] = useState(false);
    const [isBulkEnabling, setIsBulkEnabling] = useState(false);
    const [isTestModalOpen, setIsTestModalOpen] = useState(false);
    const [editingTest, setEditingTest] = useState<OrganizationTest | null>(null);

    const getTestId = (ot: OrganizationTest) => ot.test?.id || ot.testId || 0;
    const getTestName = (ot: OrganizationTest) =>
        ot.test?.testName || (ot as any).testName || 'Unnamed Investigation';
    const getTestCode = (ot: OrganizationTest) =>
        ot.test?.testCode || (ot.test as any)?.localCode || (ot as any).testLocalCode || 'N/A';
    const getDepartment = (ot: OrganizationTest) =>
        (ot.test as any)?.department || ot.test?.category || (ot as any).department || 'General';
    const getSpecimenName = (ot: OrganizationTest) =>
        ot.specimenType?.name || ot.test?.specimenType?.name || (ot as any).specimenTypeName || 'Not Set';
    const getAnalyteCount = (ot: OrganizationTest) => {
        if (Array.isArray(ot.analyteIds) && ot.analyteIds.length > 0) {
            return ot.analyteIds.length;
        }
        const tid = getTestId(ot);
        const tName = getTestName(ot);
        return analytes.filter((a) => a.testId === tid || a.associatedTest === tName).length;
    };

    const orgTestByTestId = new Map<number, OrganizationTest>();
    orgTests.forEach((ot) => {
        const tid = getTestId(ot);
        if (tid) orgTestByTestId.set(tid, ot);
    });

    const globalMasterTests = masterTests.filter((mt: any) => !mt.organizationId);
    const globalMasterIds = new Set(globalMasterTests.map((mt) => mt.id));

    const globalRows: OrganizationTest[] = globalMasterTests.map((mt: any) => {
        const existing = orgTestByTestId.get(mt.id);
        if (existing) return existing;
        return {
            testId: mt.id,
            organizationId,
            isEnabled: false,
            price: mt.defaultPrice ?? 0,
            testName: mt.testName,
            testLocalCode: mt.localCode,
            department: mt.department,
            defaultPrice: mt.defaultPrice ?? 0,
            isGlobalMaster: true,
        } as any;
    });

    const customRows: OrganizationTest[] = orgTests.filter((ot) => {
        const tid = getTestId(ot);
        const flag = (ot as any).isGlobalMaster;
        return flag === false || (flag === undefined && !globalMasterIds.has(tid));
    });

    const activeRows = catalogScope === 'global' ? globalRows : customRows;

    const categories = Array.from(new Set(activeRows.map((t) => getDepartment(t)))).filter(Boolean).sort();

    const filteredTests = activeRows
        .filter((ot) => {
            const query = searchQuery.toLowerCase();
            const testName = getTestName(ot).toLowerCase();
            const testCode = getTestCode(ot).toLowerCase();
            const dept = getDepartment(ot);

            const matchesSearch = testName.includes(query) || testCode.includes(query);
            const matchesCategory = filterCategory === 'all' || dept === filterCategory;

            return matchesSearch && matchesCategory;
        })
        .sort((a, b) => getTestName(a).localeCompare(getTestName(b), undefined, { sensitivity: 'base' }));

    const handlePriceChange = (testId: number, newPrice: number) => {
        setPriceEdits((prev) => ({
            ...prev,
            [testId]: newPrice,
        }));
    };

    const handleToggleEnableTest = async (ot: OrganizationTest) => {
        try {
            const testId = getTestId(ot);
            await createOrUpdateOrganizationTest(String(organizationId), {
                testId,
                isEnabled: !ot.isEnabled,
                price: ot.price ?? (ot as any).defaultPrice ?? 0,
            });
            addNotification({
                type: 'success',
                title: 'Test Status Updated',
                message: `${getTestName(ot)} is now ${!ot.isEnabled ? 'Enabled' : 'Disabled'}.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Update Failed',
                message: err.message || 'Failed to update test status.',
            });
        }
    };

    const handleEnableAllGlobalTests = async () => {
        const toEnable = globalRows.filter((ot) => !ot.isEnabled);
        if (toEnable.length === 0) return;
        setIsBulkEnabling(true);
        try {
            await Promise.all(
                toEnable.map((ot) =>
                    createOrUpdateOrganizationTest(String(organizationId), {
                        testId: getTestId(ot),
                        isEnabled: true,
                        price: ot.price ?? (ot as any).defaultPrice ?? 0,
                    })
                )
            );
            addNotification({
                type: 'success',
                title: 'Global Tests Enabled',
                message: `Enabled ${toEnable.length} global master tests with default Indian tariffs.`,
            });
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Bulk Enable Failed',
                message: err?.message || 'Failed to enable all global tests.',
            });
        } finally {
            setIsBulkEnabling(false);
        }
    };

    const handleSaveDirtyPrices = async () => {
        const editedEntries = Object.entries(priceEdits);
        if (editedEntries.length === 0) return;

        setIsSavingPrices(true);
        try {
            const updates = editedEntries.map(([testId, price]) => ({
                testId: Number(testId),
                price,
            }));

            await bulkUpdateOrganizationTestPrices(String(organizationId), updates);
            addNotification({
                type: 'success',
                title: 'Tariffs Updated',
                message: `Successfully updated pricing for ${updates.length} diagnostic tests.`,
            });
            setPriceEdits({});
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Tariff Update Failed',
                message: err.message || 'Failed to save updated prices.',
            });
        } finally {
            setIsSavingPrices(false);
        }
    };

    const hasDirtyPrices = Object.keys(priceEdits).length > 0;

    const handleOpenAddTest = () => {
        setEditingTest(null);
        setIsTestModalOpen(true);
    };

    const handleOpenEditTest = (ot: OrganizationTest) => {
        const tid = getTestId(ot);
        setEditingTest({
            ...ot,
            isGlobalMaster: globalMasterIds.has(tid),
        } as any);
        setIsTestModalOpen(true);
    };

    const handleSaveTest = async (testData: any, analyteIds?: number[]) => {
        try {
            let resolvedTestId = testData.testId;
            const shouldCreateNewCustomTest = !resolvedTestId || globalMasterIds.has(resolvedTestId);

            if (shouldCreateNewCustomTest) {
                const created = await createCustomTest({
                    testName: testData.testName,
                    department: testData.department,
                    organizationId,
                });
                resolvedTestId = created.id;
            } else {
                await updateCustomTest(resolvedTestId, {
                    testName: testData.testName,
                    department: testData.department,
                });
            }

            await createOrUpdateOrganizationTest(String(organizationId), {
                testId: resolvedTestId,
                price: testData.price,
                isEnabled: testData.isEnabled,
                specimenTypeId: testData.specimenTypeId,
                defaultNumberOfSpecimens: testData.defaultNumberOfSpecimens,
            });

            if (analyteIds && resolvedTestId) {
                await setAnalytesForOrganizationTest(
                    String(organizationId),
                    String(resolvedTestId),
                    analyteIds.map(String)
                );
            }

            addNotification({
                type: 'success',
                title: shouldCreateNewCustomTest ? 'Custom Test Created' : 'Test Updated',
                message: shouldCreateNewCustomTest
                    ? `"${testData.testName}" saved in Lab Custom Tests with auto-generated code.`
                    : 'Organization test configuration and analytes updated.',
            });
            setIsTestModalOpen(false);
            setEditingTest(null);
            if (shouldCreateNewCustomTest) {
                setCatalogScope('custom');
            }
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Save Test',
                message: err?.message || 'Unable to save test configuration.',
            });
        }
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Diagnostic Test Catalog & Lab Tariffs</h3>
                            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {orgTests.length} Total Tests
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Add lab tests, configure specimen tubes & linked analytes, customize pricing, and enable/disable tests.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {catalogScope === 'global' && globalRows.some((r) => !r.isEnabled) && (
                            <button
                                type="button"
                                onClick={handleEnableAllGlobalTests}
                                disabled={isBulkEnabling}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-xl hover:bg-emerald-100 disabled:opacity-50 transition-all cursor-pointer"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                {isBulkEnabling ? 'Enabling...' : 'Enable All Global'}
                            </button>
                        )}
                        {hasDirtyPrices && (
                            <button
                                type="button"
                                onClick={handleSaveDirtyPrices}
                                disabled={isSavingPrices}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 shadow-md shadow-emerald-600/20 transition-all animate-pulse cursor-pointer"
                            >
                                <Save className="w-4 h-4" />
                                {isSavingPrices ? 'Saving Tariffs...' : `Save ${Object.keys(priceEdits).length} Price Changes`}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleOpenAddTest}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            Add Custom Test
                        </button>
                    </div>
                </div>

                {/* Global Master vs Lab Custom Switcher */}
                <div className="flex flex-wrap items-center gap-2 mt-4">
                    <button
                        type="button"
                        onClick={() => { setCatalogScope('global'); setFilterCategory('all'); }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            catalogScope === 'global'
                                ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                    >
                        <Globe className="w-3.5 h-3.5" />
                        Global Master Catalog ({globalRows.filter((r) => r.isEnabled).length}/{globalRows.length} Enabled)
                    </button>
                    <button
                        type="button"
                        onClick={() => { setCatalogScope('custom'); setFilterCategory('all'); }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            catalogScope === 'custom'
                                ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                    >
                        <Building2 className="w-3.5 h-3.5" />
                        Lab Custom Tests ({customRows.length})
                    </button>
                </div>

                {/* Search & Filter */}
                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Search tests by name (e.g. Complete Blood Count) or LOINC / test code..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none transition-colors"
                        />
                    </div>

                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-cyan-500 outline-none"
                    >
                        <option value="all">All Departments / Categories</option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Test Tariffs Table */}
            <DataTable
                className="rounded-2xl border-slate-200/80 shadow-xs"
                columns={[
                    {
                        key: 'testName',
                        header: 'Investigation / Test Name',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (ot) => getTestName(ot),
                        sortValue: (ot) => getTestName(ot),
                        render: (ot) => (
                            <div className="font-semibold text-slate-900 text-xs">
                                {getTestName(ot)}
                            </div>
                        ),
                    },
                    {
                        key: 'testCode',
                        header: 'Code / LOINC',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-mono text-xs text-slate-600',
                        filterValue: (ot) => getTestCode(ot),
                        render: (ot) => getTestCode(ot),
                    },
                    {
                        key: 'department',
                        header: 'Department',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (ot) => getDepartment(ot),
                        render: (ot) => (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-cyan-50 text-cyan-800 border border-cyan-100">
                                {getDepartment(ot)}
                            </span>
                        ),
                    },
                    {
                        key: 'specimenTube',
                        header: 'Specimen Tube',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-xs text-slate-600',
                        filterValue: (ot) => getSpecimenName(ot),
                        render: (ot) => getSpecimenName(ot),
                    },
                    {
                        key: 'analytes',
                        header: 'Analytes',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (ot) => `${getAnalyteCount(ot)}`,
                        sortValue: (ot) => getAnalyteCount(ot),
                        render: (ot) => {
                            const count = getAnalyteCount(ot);
                            return (
                                <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                        count > 0
                                            ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                                            : 'bg-slate-100 text-slate-500 border-slate-200'
                                    }`}
                                >
                                    {count} {count === 1 ? 'Analyte' : 'Analytes'}
                                </span>
                            );
                        },
                    },
                    {
                        key: 'tariff',
                        header: 'Your Lab Tariff (₹)',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (ot) => {
                            const testId = ot.test?.id || ot.testId || 0;
                            return priceEdits[testId] !== undefined ? priceEdits[testId] : ot.price;
                        },
                        sortValue: (ot) => {
                            const testId = ot.test?.id || ot.testId || 0;
                            return priceEdits[testId] !== undefined ? priceEdits[testId] : ot.price;
                        },
                        render: (ot) => {
                            const testId = ot.test?.id || ot.testId || 0;
                            const currentPrice = priceEdits[testId] !== undefined ? priceEdits[testId] : ot.price;
                            const isEdited = priceEdits[testId] !== undefined;
                            return (
                                <div className="flex items-center gap-1.5 w-32">
                                    <span className="text-slate-400 font-semibold text-xs">₹</span>
                                    <input
                                        type="number"
                                        min="0"
                                        value={currentPrice}
                                        onChange={(e) => handlePriceChange(testId, Number(e.target.value))}
                                        className={`w-full px-2.5 py-1 text-xs font-bold rounded-lg border outline-none transition-colors ${
                                            isEdited
                                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900 focus:ring-1 focus:ring-emerald-500'
                                                : 'border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:border-cyan-500'
                                        }`}
                                    />
                                </div>
                            );
                        },
                    },
                    {
                        key: 'offerStatus',
                        header: 'Offer Status',
                        align: 'right',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterValue: (ot) => (ot.isEnabled ? 'Enabled' : 'Disabled'),
                        render: (ot) => (
                            <div className="inline-flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleOpenEditTest(ot)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-cyan-50 hover:text-cyan-800 hover:border-cyan-200 transition-colors cursor-pointer"
                                    title="Edit test, specimen type & linked analytes"
                                >
                                    <Edit2 className="w-3 h-3" />
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleToggleEnableTest(ot)}
                                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                                        ot.isEnabled
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                                    }`}
                                >
                                    {ot.isEnabled ? 'Enabled' : 'Disabled'}
                                </button>
                            </div>
                        ),
                    },
                ] as DataTableColumn<OrganizationTest>[]}
                rows={filteredTests}
                rowKey={(ot) => String(ot.id || ot.test?.id || ot.testId || 0)}
                emptyState={
                    <div className="text-center py-12 text-slate-400 text-xs">
                        <FlaskConical className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        No tests match your filter criteria.
                    </div>
                }
            />

            <TestFormModal
                isOpen={isTestModalOpen}
                onClose={() => {
                    setIsTestModalOpen(false);
                    setEditingTest(null);
                }}
                onSave={handleSaveTest}
                test={editingTest}
                availableTests={masterTests}
                specimenTypes={specimenTypes}
                allAnalytes={analytes}
            />
        </div>
    );
};

export default CatalogSettingsTab;
