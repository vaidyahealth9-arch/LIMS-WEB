import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getEnabledTestsForLab, createServiceRequest, getEncounterById, getServiceRequestById, getSpecimensByServiceRequest, updateServiceRequest, syncBill } from '../services/api';
import type { OrganizationTest, Encounter, TestPackage } from '../types';
import { getPackages } from '../services/api';
import { Layers, Printer, Tag } from 'lucide-react';
import { useNotifications } from '../services/NotificationContext';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { UnifiedPrintModal } from '../components/actions';
import { HealthPackageSelector, type SelectedTestEntry } from '../components/HealthPackageSelector';
import { getPackageAccent } from '../utils/packageColors';

const CreateTests: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const encounterFromState = location.state?.encounter;
    const { addNotification } = useNotifications();

    const [availableTests, setAvailableTests] = useState<OrganizationTest[]>([]);
    const [selectedTests, setSelectedTests] = useState<Record<string, SelectedTestEntry>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [isSyncingBill, setIsSyncingBill] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [createdServiceRequest, setCreatedServiceRequest] = useState<any>(null);
    const [showSuccess, setShowSuccess] = useState(false);
    const [generatedBarcodes, setGeneratedBarcodes] = useState<Array<{ testName: string; barcode: string }>>([]);
    const barcodeRef = useRef<HTMLDivElement>(null);
    const [isLoadingTests, setIsLoadingTests] = useState(true);
    const [encounter, setEncounter] = useState<Encounter | null>(encounterFromState);
    const [isLoadingEncounter, setIsLoadingEncounter] = useState(false);
    const [hasPrefilledExistingTests, setHasPrefilledExistingTests] = useState(false);
    const [existingTestIds, setExistingTestIds] = useState<Set<number>>(new Set());
    const [availablePackages, setAvailablePackages] = useState<TestPackage[]>([]);
    const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);

    const handleSelectPackage = (pkg: TestPackage) => {
        if (isEncounterLockedForTestChanges) return;
        if (!pkg.tests || pkg.tests.length === 0) {
            addNotification({
                type: 'warning',
                title: 'Empty Package',
                message: `"${pkg.packageName}" has no tests configured.`,
                persist: false,
            });
            return;
        }

        const matchingAvailable = pkg.tests
            .map((pt) => availableTests.find((t) => t.testId === pt.testId))
            .filter((t): t is OrganizationTest => Boolean(t));

        if (matchingAvailable.length === 0) {
            addNotification({
                type: 'warning',
                title: 'No Enabled Tests',
                message: `None of the tests in "${pkg.packageName}" are currently enabled for this lab.`,
                persist: false,
            });
            return;
        }

        const isAlreadyActive = matchingAvailable.every(
            (t) => selectedTests[String(t.testId)]?.packageId === pkg.id
        );

        const newSelected = { ...selectedTests };

        if (isAlreadyActive) {
            let removedCount = 0;
            Object.entries(newSelected).forEach(([testId, entry]) => {
                if (entry.packageId === pkg.id && !existingTestIds.has(parseInt(testId, 10))) {
                    delete newSelected[testId];
                    removedCount++;
                }
            });
            setSelectedTests(newSelected);
            addNotification({
                type: 'info',
                title: 'Package Deselected',
                message: `Removed ${removedCount} test(s) from "${pkg.packageName}".`,
                persist: false,
            });
            return;
        }

        let addedCount = 0;
        matchingAvailable.forEach((orgTest) => {
            const key = String(orgTest.testId);
            if (!existingTestIds.has(orgTest.testId)) {
                if (!newSelected[key]) {
                    newSelected[key] = {
                        numberOfSpecimens: orgTest.defaultNumberOfSpecimens || 1,
                        specimenTypeId: orgTest.specimenTypeId || 1,
                        testName: orgTest.testName,
                        packageId: pkg.id,
                        packageName: pkg.packageName,
                    };
                    addedCount++;
                } else if (newSelected[key].packageId !== pkg.id) {
                    newSelected[key] = {
                        ...newSelected[key],
                        packageId: pkg.id,
                        packageName: pkg.packageName,
                    };
                }
            }
        });

        setSelectedTests(newSelected);
        addNotification({
            type: 'success',
            title: 'Package Selected',
            message:
                addedCount > 0
                    ? `Added ${addedCount} test(s) from "${pkg.packageName}" (₹${pkg.price})`
                    : `All tests from "${pkg.packageName}" are already selected.`,
            persist: false,
        });
    };

    const handlePrint = () => {
        setIsBarcodeModalOpen(true);
    };

    const handleSyncBill = async () => {
        if (!encounter?.id) return;
        try {
            setIsSyncingBill(true);
            await syncBill(encounter.id);
            addNotification({
                type: 'success',
                title: 'Bill Updated',
                message: 'Billing has been synchronized with the new tests successfully.',
                persist: true
            });
        } catch (error) {
            console.error('Failed to sync bill:', error);
            addNotification({
                type: 'error',
                title: 'Sync Failed',
                message: 'Could not update the bill automatically. Please do it from the Patient List.',
                persist: true
            });
        } finally {
            setIsSyncingBill(false);
        }
    };

    // Fetch full encounter details to ensure we have patientId
    useEffect(() => {
        const fetchEncounterDetails = async () => {
            if (encounterFromState && encounterFromState.id) {
                try {
                    setIsLoadingEncounter(true);
                    const fullEncounter = await getEncounterById(encounterFromState.id.toString());
                    console.log('Full encounter details:', fullEncounter);
                    setEncounter(fullEncounter);
                } catch (error) {
                    console.error('Failed to fetch encounter details:', error);
                    // Fallback to state encounter if fetch fails
                    setEncounter(encounterFromState);
                } finally {
                    setIsLoadingEncounter(false);
                }
            }
        };
        fetchEncounterDetails();
    }, [encounterFromState]);

    useEffect(() => {
        const fetchTests = async () => {
            const orgId = localStorage.getItem('organizationId');
            console.log('Fetching tests for org:', orgId);
            if (orgId) {
                try {
                    setIsLoadingTests(true);
                    const [tests, pkgs] = await Promise.all([
                        getEnabledTestsForLab(orgId),
                        getPackages(orgId).catch(() => []),
                    ]);
                    const sortedTests = [...tests].sort((a, b) =>
                        (a.test?.testName || '').localeCompare(b.test?.testName || '', undefined, { sensitivity: 'base' })
                    );
                    const sortedPkgs = [...pkgs].sort((a, b) =>
                        (a.packageName || '').localeCompare(b.packageName || '', undefined, { sensitivity: 'base' })
                    );
                    console.log('Available tests loaded:', sortedTests);
                    setAvailableTests(sortedTests);
                    setAvailablePackages(sortedPkgs);
                } catch (error) {
                    console.error('Failed to fetch tests:', error);
                    addNotification({
                        type: 'error',
                        title: 'Failed to Load Tests',
                        message: 'Could not load available tests',
                        persist: false
                    });
                } finally {
                    setIsLoadingTests(false);
                }
            } else {
                console.error('No organization ID found');
                setIsLoadingTests(false);
            }
        };
        fetchTests();
    }, []);

    useEffect(() => {
        const prefillExistingTests = async () => {
            if (!encounter || availableTests.length === 0 || hasPrefilledExistingTests) {
                return;
            }

            try {
                let existingTestIdsLocal = new Set<number>();

                if (Array.isArray(encounter.serviceRequestIds) && encounter.serviceRequestIds.length > 0) {
                    const serviceRequests = await Promise.all(
                        encounter.serviceRequestIds.map((serviceRequestId) =>
                            getServiceRequestById(String(serviceRequestId)).catch(() => null)
                        )
                    );

                    serviceRequests
                        .filter((sr): sr is NonNullable<typeof sr> => Boolean(sr))
                        .forEach((serviceRequest) => {
                            (serviceRequest.requestedTests || []).forEach((test) => {
                                if (typeof test?.testId === 'number') {
                                    existingTestIdsLocal.add(test.testId);
                                }
                            });
                        });
                }

                // Fallback: match by test name from encounter details
                if (existingTestIdsLocal.size === 0 && Array.isArray(encounter.tests)) {
                    const existingNames = new Set(encounter.tests.map((name) => String(name).trim().toLowerCase()));
                    availableTests.forEach((test) => {
                        if (existingNames.has(test.testName.trim().toLowerCase())) {
                            existingTestIdsLocal.add(test.testId);
                        }
                    });
                }

                if (existingTestIdsLocal.size > 0) {
                    setExistingTestIds(new Set(existingTestIdsLocal));
                    const preselected = availableTests.reduce((acc, test) => {
                        if (existingTestIdsLocal.has(test.testId)) {
                            acc[String(test.testId)] = {
                                testName: test.testName,
                                specimenTypeId: test.specimenTypeId,
                                numberOfSpecimens: test.defaultNumberOfSpecimens || 1,
                            };
                        }
                        return acc;
                    }, {} as Record<string, { numberOfSpecimens: number; specimenTypeId: number; testName: string; }>);

                    setSelectedTests(preselected);
                }
            } catch (error) {
                console.error('Failed to prefill existing tests:', error);
            } finally {
                setHasPrefilledExistingTests(true);
            }
        };

        prefillExistingTests();
    }, [encounter, availableTests, hasPrefilledExistingTests]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (['APPROVED', 'COMPLETED'].includes(String(encounter?.status || '').toUpperCase())) {
            addNotification({
                type: 'info',
                title: 'Action Not Allowed',
                message: 'Cannot modify tests after encounter approval/finalization.',
                persist: false
            });
            return;
        }

        const selectedTestIds = Object.keys(selectedTests);
        console.log('Submit clicked, selected tests:', selectedTests);

        const newTestIds = selectedTestIds.filter(id => !existingTestIds.has(parseInt(id, 10)));
        if (newTestIds.length === 0) {
            addNotification({
                type: 'info',
                title: 'No New Tests',
                message: 'No new tests were selected to add.',
                persist: false
            });
            return;
        }

        setIsLoading(true);

        const userId = localStorage.getItem('userId');

        if (!userId) {
            addNotification({
                type: 'error',
                title: 'Authentication Error',
                message: 'User ID not found. Please log in again.',
                persist: false
            });
            setIsLoading(false);
            return;
        }

        // Validate encounter data
        if (!encounter.patientId || !encounter.id) {
            addNotification({
                type: 'error',
                title: 'Invalid Encounter',
                message: 'Encounter is missing patient or encounter ID',
                persist: false
            });
            setIsLoading(false);
            return;
        }

        const practitionerIdRaw = localStorage.getItem('practitionerId');
        const parsedPractitionerId = practitionerIdRaw ? parseInt(practitionerIdRaw, 10) : NaN;

        const serviceRequestData = {
            patientId: encounter.patientId,
            ...(Number.isFinite(parsedPractitionerId) && parsedPractitionerId > 0
                ? { requesterId: parsedPractitionerId }
                : {}),
            encounterId: encounter.id,
            status: 'active',
            priority: 'routine',
            tests: newTestIds.map((testId) => ({
                testId: parseInt(testId, 10),
                specimenTypeId: selectedTests[testId]?.specimenTypeId,
                numberOfSpecimens: selectedTests[testId]?.numberOfSpecimens,
                packageId: (selectedTests[testId] as any)?.packageId,
            })),
        };

        console.log("Service request data:", serviceRequestData);

        const activeServiceRequestId = Array.isArray(encounter.serviceRequestIds) && encounter.serviceRequestIds.length > 0
            ? encounter.serviceRequestIds[0] 
            : null;

        try {
            let result;
            if (activeServiceRequestId) {
                console.log(`Updating existing service request ${activeServiceRequestId}...`);
                const updateData = {
                    status: 'active', // Mandatory for ServiceRequestUpdateRequest
                    tests: newTestIds.map((testId) => ({
                        testId: parseInt(testId, 10),
                        specimenTypeId: selectedTests[testId]?.specimenTypeId,
                        numberOfSpecimens: selectedTests[testId]?.numberOfSpecimens,
                        packageId: (selectedTests[testId] as any)?.packageId,
                    })),
                };
                result = await updateServiceRequest(String(activeServiceRequestId), updateData);
            } else {
                console.log('Calling createServiceRequest API...');
                result = await createServiceRequest(serviceRequestData);
            }
            
            console.log('API response:', result);
            setCreatedServiceRequest(result);
            
            // Generate barcodes for each test
            const barcodes = (result?.requestedTests || []).flatMap(test => {
                return (test.specimenBarcodes || []).map(specimenBarcode => ({
                    testName: test?.testName || 'Unknown Test',
                    barcode: specimenBarcode
                }));
            });

            if (barcodes.length > 0) {
                setGeneratedBarcodes((previousBarcodes) => {
                    const merged = [...previousBarcodes, ...barcodes];
                    const unique = new Map<string, { testName: string; barcode: string }>();
                    merged.forEach((entry) => {
                        unique.set(`${entry.testName}::${entry.barcode}`, entry);
                    });
                    return Array.from(unique.values());
                });
            } else {
                const serviceRequestId = result?.id ?? activeServiceRequestId;
                if (serviceRequestId) {
                    try {
                        const specimens = await getSpecimensByServiceRequest(String(serviceRequestId));
                        const fallbackBarcodes = (specimens || [])
                            .filter((specimen: any) => typeof specimen?.barcode === 'string' && specimen.barcode.trim().length > 0)
                            .map((specimen: any) => ({
                                testName: specimen?.specimenTypeName || 'Specimen',
                                barcode: specimen.barcode,
                            }));
                        setGeneratedBarcodes((previousBarcodes) => {
                            const merged = [...previousBarcodes, ...fallbackBarcodes];
                            const unique = new Map<string, { testName: string; barcode: string }>();
                            merged.forEach((entry) => {
                                unique.set(`${entry.testName}::${entry.barcode}`, entry);
                            });
                            return Array.from(unique.values());
                        });
                    } catch (fallbackError) {
                        console.warn('Unable to load specimen barcodes as fallback:', fallbackError);
                        setGeneratedBarcodes((previousBarcodes) => previousBarcodes);
                    }
                } else {
                    setGeneratedBarcodes((previousBarcodes) => previousBarcodes);
                }
            }
            setShowSuccess(true);
            
            addNotification({
                type: 'success',
                title: 'Tests Added Successfully',
                message: `${selectedTestIds.length} test(s) added with barcodes generated`,
                persist: true
            });
            
        } catch (error) {
            console.error('Failed to create service request:', error);
            
            let errorMessage = 'Unknown error occurred';
            if (error instanceof Error) {
                errorMessage = error.message;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }
            
            console.error('Error details:', { error, errorMessage, type: typeof error });
            
            addNotification({
                type: 'error',
                title: 'Failed to Add Tests',
                message: errorMessage,
                persist: true
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (!encounter || isLoadingEncounter) {
        return (
            <div className="w-full max-w-full space-y-6">
                <div className="bg-white p-8 rounded-xl shadow-lg max-w-2xl mx-auto text-center">
                    {isLoadingEncounter ? (
                        <div className="mb-6">
                            <div className="w-20 h-20 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="animate-spin h-10 w-10 text-cyan-600" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-800 mb-2">Loading Encounter Details...</h2>
                            <p className="text-gray-600">Please wait while we fetch the encounter information.</p>
                        </div>
                    ) : (
                        <>
                            <div className="mb-6">
                                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <h2 className="text-2xl font-bold text-gray-800 mb-2">No Encounter Selected</h2>
                                <p className="text-gray-600">Please select an encounter before creating tests.</p>
                            </div>
                            <button
                                onClick={() => navigate('/patient-list')}
                                className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg hover:from-cyan-600 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all duration-200"
                            >
                                Go to Patient List
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    }

    const toggleTest = (testId: string) => {
        const test = availableTests.find(t => String(t.testId) === testId);
        if (!test) return;

        setSelectedTests(prev => {
            const newSelection = { ...prev };
            if (newSelection[testId]) {
                // Tests belonging to a selected package cannot be deselected individually;
                // deselect the package from the package selector instead.
                if (newSelection[testId].packageId) {
                    return prev;
                }
                delete newSelection[testId];
            } else {
                newSelection[testId] = {
                    testName: test.testName,
                    specimenTypeId: test.specimenTypeId,
                    numberOfSpecimens: test.defaultNumberOfSpecimens || 1,
                };
            }
            return newSelection;
        });
    };

    const handleSpecimenCountChange = (testId: string, count: number) => {
        if (count < 1) return; // Or some other validation

        setSelectedTests(prev => ({
            ...prev,
            [testId]: {
                ...prev[testId],
                numberOfSpecimens: count,
            },
        }));
    };

    const filteredTests = availableTests.filter(test =>
        test.testName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const normalizedEncounterStatus = String(encounter?.status || '').toUpperCase();
    const isEncounterLockedForTestChanges = normalizedEncounterStatus === 'COMPLETED';

    return (
        <div className="w-full max-w-full space-y-6">
            {/* Header */}
            <div className="mb-6 p-6 sm:p-7 rounded-2xl shadow-lg border border-cyan-500/30" style={{ background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)' }}>
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/20">
                        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white mb-1 tracking-tight">Add Laboratory Tests</h2>
                        <p className="text-cyan-100 text-sm font-medium">Select tests for {encounter.patientName}</p>
                    </div>
                </div>
                <div className="mt-5 bg-black/15 rounded-xl p-3 sm:p-4 backdrop-blur-md border border-white/20 shadow-inner">
                    <WorkflowStepper 
                        status={encounter.status} 
                        hasTests={Object.keys(selectedTests).length > 0 || existingTestIds.size > 0}
                        theme="dark"
                    />
                </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg border border-gray-100 w-full">
                {isEncounterLockedForTestChanges && (
                    <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        This encounter is already approved/finalized. Test modifications are disabled.
                    </div>
                )}
                {/* Barcode Display Section */}
                {showSuccess && (
                    <div className="mb-10 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="relative p-8 overflow-hidden">
                            {/* Decorative background element */}
                            <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-emerald-50 rounded-full blur-3xl opacity-60"></div>
                            
                            <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-5">
                                    <div className="flex-shrink-0 w-16 h-16 bg-emerald-500 rounded-2xl rotate-3 flex items-center justify-center shadow-lg shadow-emerald-200">
                                        <svg className="w-8 h-8 text-white -rotate-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Tests Added Successfully</h3>
                                        <p className="text-emerald-600 font-semibold text-sm flex items-center gap-1.5 mt-1">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                            Barcodes ready for specimen collection
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="flex flex-wrap justify-center gap-3">
                                    <button
                                        onClick={() => setIsBarcodeModalOpen(true)}
                                        className="group px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all duration-300 flex items-center gap-2.5 shadow-sm"
                                    >
                                        <Printer className="w-5 h-5 text-teal-400" />
                                        Print 50x25mm Stickers
                                    </button>
                                    <button
                                        onClick={handlePrint}
                                        className="group px-5 py-2.5 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-xl hover:border-emerald-500 hover:text-emerald-700 transition-all duration-300 flex items-center gap-2.5 shadow-sm"
                                    >
                                        <svg className="w-5 h-5 text-slate-400 group-hover:text-emerald-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                        </svg>
                                        Print Barcodes
                                    </button>
                                    
                                    <button
                                        onClick={handleSyncBill}
                                        disabled={isSyncingBill}
                                        className="group px-5 py-2.5 bg-cyan-600 text-white font-bold rounded-xl hover:bg-cyan-700 hover:shadow-lg hover:shadow-cyan-200 disabled:opacity-50 transition-all duration-300 flex items-center gap-2.5"
                                    >
                                        {isSyncingBill ? (
                                            <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                            </svg>
                                        )}
                                        Update Bill
                                    </button>

                                    <button
                                        onClick={() => navigate('/patient-list', { state: { openBillingForEncounterId: encounter.id } })}
                                        className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-200 transition-all duration-300 flex items-center gap-2.5"
                                    >
                                        Proceed to Billing
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        {/* Barcodes Grid */}
                        <div className="bg-slate-50/50 p-8 border-t border-slate-100">
                            <div ref={barcodeRef} className="barcode-print-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {generatedBarcodes.map((item, index) => (
                                    <div key={index} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-300 print-barcode relative group overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500"></div>
                                        <div className="text-center mb-4">
                                            <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-1.5">Specimen Label</p>
                                            <p className="text-sm font-bold text-slate-800 leading-tight mb-0.5">{item.testName}</p>
                                            <p className="text-[11px] text-slate-500 font-medium">Patient: {encounter.patientName}</p>
                                        </div>
                                        <div className="flex justify-center bg-white p-3 rounded-xl border border-slate-50 group-hover:border-cyan-100 transition-colors">
                                            <img src={`data:image/png;base64,${item.barcode}`} alt={`Barcode for ${item.testName}`} className="max-w-full h-auto" />
                                        </div>
                                        <div className="mt-3 text-center">
                                            <p className="text-[10px] font-mono font-bold text-slate-400">MRN: {encounter.mrnId}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Encounter Details Card */}
                {!showSuccess && (
                <div className="mb-8 p-6 border-2 border-gray-200 rounded-xl bg-gradient-to-br from-gray-50 to-white">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-1 h-6 bg-gradient-to-b from-cyan-500 to-teal-500 rounded-full"></div>
                        <h3 className="text-lg font-bold text-gray-800">Encounter Details</h3>
                    </div>
                    {Object.keys(selectedTests).length > 0 && (
                        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                            Existing tests for this encounter are pre-selected.
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                            <div className="w-10 h-10 bg-cyan-100 rounded-full flex items-center justify-center">
                                <svg className="w-5 h-5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Patient Name</p>
                                <p className="text-sm font-bold text-gray-800">{encounter.patientName}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                                <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">MRN</p>
                                <p className="text-sm font-bold text-gray-800">{encounter.mrnId}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Encounter Date</p>
                                <p className="text-sm font-bold text-gray-800">{new Date(encounter.date).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>
                </div>
                )}

                {!showSuccess && (
                <form onSubmit={handleSubmit}>
                    <HealthPackageSelector
                        packages={availablePackages}
                        selectedTests={selectedTests}
                        availableTests={availableTests}
                        disabled={isEncounterLockedForTestChanges}
                        onTogglePackage={handleSelectPackage}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                        {/* Available Tests Section */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-1 h-6 bg-gradient-to-b from-cyan-500 to-teal-500 rounded-full"></div>
                                <h3 className="text-lg font-bold text-gray-800">Available Tests</h3>
                            </div>

                            {/* Search Bar */}
                            <div className="relative mb-4">
                                <input
                                    type="text"
                                    placeholder="Search tests..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                                />
                                <svg className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>

                            {/* Quick Actions */}
                            <div className="flex gap-2 mb-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (isEncounterLockedForTestChanges) return;
                                        setSelectedTests(prev => {
                                            const allTests: Record<string, SelectedTestEntry> = {};
                                            availableTests.forEach((test) => {
                                                const key = String(test.testId);
                                                allTests[key] = prev[key] ?? {
                                                    testName: test.testName,
                                                    specimenTypeId: test.specimenTypeId,
                                                    numberOfSpecimens: test.defaultNumberOfSpecimens || 1,
                                                };
                                            });
                                            return allTests;
                                        });
                                    }}
                                    disabled={isEncounterLockedForTestChanges}
                                    className="text-xs px-3 py-1.5 bg-cyan-100 text-cyan-700 font-semibold rounded-lg hover:bg-cyan-200 transition-colors"
                                >
                                    Select All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedTests({})}
                                    disabled={isEncounterLockedForTestChanges}
                                    className="text-xs px-3 py-1.5 bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition-colors"
                                >
                                    Clear All
                                </button>
                            </div>

                            {/* Test List */}
                            <div className="border-2 border-gray-200 rounded-lg max-h-96 overflow-y-auto">
                                {isLoadingTests ? (
                                    <div className="text-center py-12">...</div> // Loading spinner
                                ) : filteredTests.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">...</div> // No tests found
                                ) : (
                                    <div className="divide-y divide-gray-100">
                                        {filteredTests.map(test => {
                                            const isExisting = existingTestIds.has(test.testId);
                                            const selectedEntry = selectedTests[String(test.testId)];
                                            const isSelected = Boolean(selectedEntry);
                                            const isFromPackage = !isExisting && Boolean(selectedEntry?.packageId);
                                            const isLockedSelection = isExisting || isFromPackage;
                                            return (
                                            <label
                                                key={test.testId}
                                                className={`flex items-center gap-4 p-4 ${isLockedSelection ? 'bg-gray-100 cursor-not-allowed' : 'cursor-pointer hover:bg-cyan-50 transition-colors'} ${
                                                    isSelected && !isLockedSelection ? 'bg-cyan-50/50' : ''
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected || isExisting}
                                                    disabled={isLockedSelection || isEncounterLockedForTestChanges}
                                                    onChange={() => !isLockedSelection && !isEncounterLockedForTestChanges && toggleTest(String(test.testId))}
                                                    className="w-5 h-5 text-cyan-600 border-gray-300 rounded focus:ring-cyan-500 focus:ring-2 disabled:opacity-50"
                                                />
                                                <div className="flex-1">
                                                    <div className="flex items-center flex-wrap gap-2">
                                                        <p className={`font-semibold ${isLockedSelection ? 'text-gray-500' : 'text-gray-800'}`}>{test.testName}</p>
                                                        {isExisting && <span className="text-[10px] px-2 py-0.5 bg-gray-200 text-gray-600 rounded">Existing Order</span>}
                                                        {isFromPackage && (() => {
                                                            const pkgColor = availablePackages.find(p => p.id === selectedEntry?.packageId)?.highlightColor;
                                                            const pkgAccent = getPackageAccent(pkgColor);
                                                            return (
                                                                <span
                                                                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 border rounded-full"
                                                                    style={{
                                                                        backgroundColor: pkgAccent.softBg,
                                                                        color: pkgAccent.hex,
                                                                        borderColor: pkgAccent.softBorder,
                                                                    }}
                                                                >
                                                                    <Layers className="w-2.5 h-2.5" />
                                                                    {selectedEntry?.packageName || 'Package'}
                                                                </span>
                                                            );
                                                        })()}
                                                    </div>
                                                    {test.testCode && (
                                                        <p className="text-xs text-gray-500 mt-0.5">Code: {test.testCode}</p>
                                                    )}
                                                </div>
                                            </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Selected Tests Section */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-1 h-6 bg-gradient-to-b from-emerald-500 to-green-500 rounded-full"></div>
                                <h3 className="text-lg font-bold text-gray-800">Selected Tests</h3>
                                <span className="ml-auto text-sm text-gray-500">
                                    {Object.keys(selectedTests).length} test(s) selected
                                </span>
                            </div>

                            <div className="border-2 border-gray-200 rounded-lg max-h-[28rem] overflow-y-auto p-2 space-y-2 bg-gray-50/50">
                                {Object.keys(selectedTests).length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <p>No tests selected yet.</p>
                                    </div>
                                ) : (
                                    Object.entries(selectedTests).map(([testId, testInfo]) => {
                                        const isExisting = existingTestIds.has(parseInt(testId, 10));
                                        const isFromPackage = !isExisting && Boolean(testInfo.packageId);
                                        const isLockedSelection = isExisting || isFromPackage;
                                        return (
                                        <div key={testId} className={`flex items-center gap-4 p-3 rounded-lg shadow-sm border border-gray-200 ${isLockedSelection ? 'bg-gray-50' : 'bg-white'}`}>
                                            <div className="flex-1">
                                                <div className="flex items-center flex-wrap gap-2">
                                                    <p className={`font-semibold ${isLockedSelection ? 'text-gray-500' : 'text-gray-800'}`}>
                                                        {testInfo.testName}
                                                    </p>
                                                    {isExisting && <span className="text-[10px] px-2 py-0.5 bg-gray-200 text-gray-600 rounded">Existing Order</span>}
                                                    {isFromPackage && (() => {
                                                        const pkgColor = availablePackages.find(p => p.id === testInfo.packageId)?.highlightColor;
                                                        const pkgAccent = getPackageAccent(pkgColor);
                                                        return (
                                                            <span
                                                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 border rounded-full"
                                                                style={{
                                                                    backgroundColor: pkgAccent.softBg,
                                                                    color: pkgAccent.hex,
                                                                    borderColor: pkgAccent.softBorder,
                                                                }}
                                                            >
                                                                <Layers className="w-2.5 h-2.5" />
                                                                {testInfo.packageName}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <label htmlFor={`specimen-count-${testId}`} className="text-sm font-medium text-gray-600">Specimens:</label>
                                                <input
                                                    type="number"
                                                    id={`specimen-count-${testId}`}
                                                    min="1"
                                                    value={testInfo.numberOfSpecimens}
                                                    disabled={isExisting || isEncounterLockedForTestChanges}
                                                    onChange={(e) => handleSpecimenCountChange(testId, parseInt(e.target.value, 10))}
                                                    className="w-20 px-2 py-1 border-2 border-gray-200 rounded-md shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 disabled:opacity-50"
                                                />
                                            </div>
                                            {!isExisting && !isEncounterLockedForTestChanges && (
                                                <button
                                                    type="button"
                                                    disabled={isFromPackage}
                                                    onClick={() => !isFromPackage && toggleTest(testId)}
                                                    title={isFromPackage ? 'Included in package — deselect the package above to remove' : 'Remove test'}
                                                    className={isFromPackage ? 'text-gray-300 cursor-not-allowed' : 'text-red-500 hover:text-red-700 cursor-pointer'}
                                                >
                                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-8 pt-6 border-t-2 border-gray-100">
                        
                        <div className="flex justify-between items-center">
                            <div className="text-sm text-gray-600">
                                <span className="font-semibold">{Object.keys(selectedTests).length}</span> test(s) selected
                            </div>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => navigate(-1)}
                                    className="px-6 py-2.5 border-2 border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition-all duration-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isEncounterLockedForTestChanges || isLoading || Object.keys(selectedTests).length === 0}
                                    className="px-8 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg hover:from-cyan-600 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isLoading ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">...</svg>
                                            Adding Tests...
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">...</svg>
                                            Add Tests {Object.keys(selectedTests).length > 0 && `(${Object.keys(selectedTests).length})`}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
                )}
            </div>
            {/* Unified Print Modal (Barcodes Preview) */}
            <UnifiedPrintModal
                isOpen={isBarcodeModalOpen}
                onClose={() => setIsBarcodeModalOpen(false)}
                printType="barcode"
                barcodes={generatedBarcodes.map((b) => ({
                    barcode: b.barcode,
                    patientName: encounter?.patientName || 'Patient',
                    mrn: encounter?.mrnId || encounter?.patientId || '',
                    testName: b.testName,
                    date: new Date().toLocaleDateString('en-IN'),
                }))}
            />
        </div>
    );
};

export default CreateTests;
