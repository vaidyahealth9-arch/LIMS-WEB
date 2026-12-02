import React, { useState, useEffect, useMemo } from 'react';
import type { MasterTest, OrganizationTest, SpecimenType, Analyte } from '../types';

interface TestFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (testData: any, analyteIds?: number[]) => void;
    test: OrganizationTest | null;
    availableTests?: MasterTest[];
    specimenTypes?: SpecimenType[];
    allAnalytes?: Analyte[];
}

const TestFormModal: React.FC<TestFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    test,
    availableTests = [],
    specimenTypes = [],
    allAnalytes = [],
}) => {
    const isEditMode = !!test;
    const isGlobalMaster = Boolean((test as any)?.isGlobalMaster);
    const [currentStep, setCurrentStep] = useState(1);

    // Step 1: Test Details State
    const [formState, setFormState] = useState({
        testId: '',
        testName: '',
        department: '',
        localCode: '',
        price: '',
        isEnabled: true,
        specimenTypeId: '',
        defaultNumberOfSpecimens: '1',
    });

    // Step 2 / Tab 2: Analyte Selection State
    const [selectedAnalyteIds, setSelectedAnalyteIds] = useState<Set<number>>(new Set());
    const [analyteSearchTerm, setAnalyteSearchTerm] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (test) {
                const resolvedName =
                    (test as any).test?.testName || test.testName || '';
                const resolvedDept =
                    (test as any).test?.department ||
                    (test as any).test?.category ||
                    test.department ||
                    '';
                const resolvedCode =
                    (test as any).test?.testCode ||
                    (test as any).test?.localCode ||
                    test.testLocalCode ||
                    test.testCode ||
                    '';

                setFormState({
                    testId: test.testId ? test.testId.toString() : '',
                    testName: resolvedName,
                    department: resolvedDept,
                    localCode: resolvedCode,
                    price: test.price != null ? test.price.toString() : '',
                    isEnabled: test.isEnabled,
                    specimenTypeId: test.specimenTypeId?.toString() || '',
                    defaultNumberOfSpecimens: test.defaultNumberOfSpecimens?.toString() || '1',
                });

                // Pre-populate analytes
                const preselectedFromTest = Array.isArray(test.analyteIds) ? test.analyteIds : [];
                const preselectedFromMappings = allAnalytes
                    .filter((a) => a.testId === test.testId || a.associatedTest === resolvedName)
                    .map((a) => Number(a.id));

                setSelectedAnalyteIds(
                    new Set(preselectedFromTest.length > 0 ? preselectedFromTest : preselectedFromMappings)
                );
            } else {
                setFormState({
                    testId: '',
                    testName: '',
                    department: '',
                    localCode: '',
                    price: '',
                    isEnabled: true,
                    specimenTypeId: '',
                    defaultNumberOfSpecimens: '1',
                });
                setSelectedAnalyteIds(new Set());
                setCurrentStep(1);
            }
            setAnalyteSearchTerm('');
        }
    }, [test, isOpen, allAnalytes]);

    const departmentSuggestions = useMemo(() => {
        const depts = new Set<string>();
        availableTests.forEach((mt: any) => {
            if (mt.department) depts.add(mt.department);
        });
        return Array.from(depts).sort();
    }, [availableTests]);

    // Analytes are completely independent of tests: always show all analytes,
    // with selected analytes pinned to the top for convenience.
    const filteredAnalytes = useMemo(() => {
        const q = analyteSearchTerm.trim().toLowerCase();
        const matching = q
            ? allAnalytes.filter((a) =>
                  `${a.name || ''} ${a.code || ''} ${a.bioReference || ''}`.toLowerCase().includes(q)
              )
            : [...allAnalytes];

        return matching.sort((a, b) => {
            const aSelected = selectedAnalyteIds.has(Number(a.id)) ? 0 : 1;
            const bSelected = selectedAnalyteIds.has(Number(b.id)) ? 0 : 1;
            if (aSelected !== bSelected) return aSelected - bSelected;
            return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
        });
    }, [allAnalytes, analyteSearchTerm, selectedAnalyteIds]);

    if (!isOpen) return null;

    // ----- Handlers for Step 1 -----
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;
        setFormState((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleAnalyteToggle = (analyteId: number) => {
        setSelectedAnalyteIds((prev) => {
            const next = new Set(prev);
            if (next.has(analyteId)) next.delete(analyteId);
            else next.add(analyteId);
            return next;
        });
    };

    // ----- Submission -----
    const handleNext = () => {
        if (!formState.testName.trim()) {
            alert('Please enter a test name first.');
            return;
        }
        setCurrentStep(2);
    };

    const handleSave = () => {
        if (!formState.testName.trim()) {
            alert('Please enter a test name first.');
            return;
        }

        const payload = {
            testId: formState.testId ? parseInt(formState.testId, 10) : undefined,
            testName: formState.testName.trim(),
            department: formState.department.trim() || 'General',
            price: formState.price ? parseFloat(formState.price) : 0,
            isEnabled: formState.isEnabled,
            specimenTypeId: formState.specimenTypeId ? parseInt(formState.specimenTypeId, 10) : null,
            defaultNumberOfSpecimens: parseInt(formState.defaultNumberOfSpecimens || '1', 10),
            isGlobalMaster,
        };

        onSave(payload, Array.from(selectedAnalyteIds));
    };

    // ----- UI Classes -----
    const inputClass =
        'mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm';
    const labelClass = 'block text-sm font-semibold text-gray-700';
    const buttonClass =
        'px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50';

    const canProceedStep2 = isEditMode || formState.testName.trim().length > 0;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-800">
                        {isEditMode
                            ? isGlobalMaster
                                ? 'Customize Global Test (Saves as Custom Test)'
                                : 'Edit Custom Test'
                            : 'Add New Custom Test'}
                    </h2>

                    {isEditMode && isGlobalMaster && (
                        <p className="mt-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-1.5">
                            Saving changes will clone this test into your <strong>Lab Custom Tests</strong> so global defaults remain unchanged across other organizations.
                        </p>
                    )}

                    {/* Tabs / Wizard Progress */}
                    <div className="flex border-b border-gray-200 mt-5">
                        <button
                            type="button"
                            className={`px-4 py-2 text-sm font-medium border-b-2 focus:outline-none ${
                                currentStep === 1
                                    ? 'border-cyan-500 text-cyan-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                            onClick={() => setCurrentStep(1)}
                        >
                            {isEditMode ? '1. Test Details' : 'Step 1: Test Details'}
                        </button>
                        <button
                            type="button"
                            className={`px-4 py-2 text-sm font-medium border-b-2 focus:outline-none ${
                                currentStep === 2
                                    ? 'border-cyan-500 text-cyan-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } ${canProceedStep2 ? '' : 'opacity-50 cursor-not-allowed'}`}
                            onClick={() => {
                                if (canProceedStep2) setCurrentStep(2);
                            }}
                            disabled={!canProceedStep2}
                        >
                            {isEditMode ? '2. Assign Analytes' : 'Step 2: Assign Analytes'}
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {currentStep === 1 && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Left Col */}
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="testName" className={labelClass}>
                                            Test Name <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="testName"
                                            id="testName"
                                            value={formState.testName}
                                            onChange={handleInputChange}
                                            placeholder="e.g., Complete Blood Count"
                                            className={inputClass}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="department" className={labelClass}>
                                            Department / Category
                                        </label>
                                        <input
                                            type="text"
                                            name="department"
                                            id="department"
                                            list="dept-options"
                                            value={formState.department}
                                            onChange={handleInputChange}
                                            placeholder="e.g., Biochemistry, Hematology"
                                            className={inputClass}
                                        />
                                        <datalist id="dept-options">
                                            {departmentSuggestions.map((d) => (
                                                <option key={d} value={d} />
                                            ))}
                                        </datalist>
                                    </div>

                                    <div>
                                        <label htmlFor="price" className={labelClass}>
                                            Organization Tariff (₹)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            name="price"
                                            id="price"
                                            value={formState.price}
                                            onChange={handleInputChange}
                                            className={inputClass}
                                            placeholder="e.g., 350.00"
                                        />
                                    </div>

                                    <div className="flex items-center pt-2">
                                        <input
                                            type="checkbox"
                                            name="isEnabled"
                                            id="isEnabled"
                                            checked={formState.isEnabled}
                                            onChange={handleInputChange}
                                            className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
                                        />
                                        <label htmlFor="isEnabled" className="ml-2 block text-sm font-semibold text-gray-900">
                                            Enable test in organization catalog
                                        </label>
                                    </div>
                                </div>

                                {/* Right Col */}
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="localCode" className={labelClass}>
                                            Test Code (System Generated)
                                        </label>
                                        <input
                                            type="text"
                                            id="localCode"
                                            value={
                                                isEditMode && !isGlobalMaster && formState.localCode
                                                    ? formState.localCode
                                                    : 'Auto-generated (e.g. TST-XXXX-001)'
                                            }
                                            readOnly
                                            disabled
                                            className={`${inputClass} bg-gray-100 text-gray-500 cursor-not-allowed`}
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="specimenTypeId" className={labelClass}>
                                            Default Specimen Type
                                        </label>
                                        <select
                                            name="specimenTypeId"
                                            id="specimenTypeId"
                                            value={formState.specimenTypeId}
                                            onChange={handleInputChange}
                                            className={inputClass}
                                        >
                                            <option value="">-- None Selected --</option>
                                            {specimenTypes.map((st) => (
                                                <option key={st.id} value={st.id}>
                                                    {st.name} ({st.snomedCode})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="defaultNumberOfSpecimens" className={labelClass}>
                                            Number of Specimens Required
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            name="defaultNumberOfSpecimens"
                                            id="defaultNumberOfSpecimens"
                                            value={formState.defaultNumberOfSpecimens}
                                            onChange={handleInputChange}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {currentStep === 2 && (
                        <div className="flex flex-col h-full">
                            <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-3 items-end shrink-0">
                                <div>
                                    <label htmlFor="analyte-search" className="block text-xs font-semibold text-gray-600 mb-1">
                                        Search all analytes ({allAnalytes.length} available)
                                    </label>
                                    <input
                                        id="analyte-search"
                                        type="text"
                                        placeholder="Search by name, code, or reference"
                                        value={analyteSearchTerm}
                                        onChange={(e) => setAnalyteSearchTerm(e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div className="flex md:justify-end gap-2 text-sm">
                                    <span className="px-2.5 py-2 rounded-md bg-cyan-50 text-cyan-700 font-semibold border border-cyan-100">
                                        Selected: {selectedAnalyteIds.size}
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto border border-gray-200 rounded-md max-h-80">
                                {filteredAnalytes.map((analyte) => (
                                    <div
                                        key={analyte.id}
                                        className="flex items-center justify-between p-3 border-b hover:bg-gray-50 transition-colors"
                                    >
                                        <label htmlFor={`analyte-${analyte.id}`} className="flex-1 cursor-pointer">
                                            <div className="font-medium text-sm text-gray-800">{analyte.name}</div>
                                            <div className="text-xs text-gray-500">
                                                Code: {analyte.code || 'N/A'}
                                                {analyte.bioReference ? ` · Ref: ${analyte.bioReference}` : ''}
                                            </div>
                                        </label>
                                        <input
                                            type="checkbox"
                                            id={`analyte-${analyte.id}`}
                                            checked={selectedAnalyteIds.has(Number(analyte.id))}
                                            onChange={() => handleAnalyteToggle(Number(analyte.id))}
                                            className="h-5 w-5 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                                        />
                                    </div>
                                ))}
                                {filteredAnalytes.length === 0 && (
                                    <div className="p-6 text-center text-sm text-gray-500">
                                        No analytes match your search.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-xl flex justify-between items-center">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 text-sm font-semibold rounded-lg text-gray-600 hover:bg-gray-200"
                    >
                        Cancel
                    </button>
                    <div className="flex gap-3">
                        {currentStep === 1 && !isEditMode ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className={buttonClass}
                                disabled={!formState.testName.trim()}
                            >
                                Next: Assign Analytes →
                            </button>
                        ) : (
                            <button type="button" onClick={handleSave} className={buttonClass}>
                                {isEditMode
                                    ? isGlobalMaster
                                        ? 'Clone as Custom Test'
                                        : 'Save Changes'
                                    : 'Create Custom Test'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TestFormModal;
