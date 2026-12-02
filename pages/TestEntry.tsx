import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkflowStepper } from '../components/WorkflowStepper';
import DataTable, { DataTableColumn } from '../components/common/DataTable';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ServiceRequest, GroupedAnalyte, ResultEntry } from '../types';
import { searchServiceRequests, createObservationForServiceRequest, getServiceRequestAnalytes, getObservationsForServiceRequest, updateObservation, getEncounterById, updateEncounterWorkflowStatus, sendObservationsForVerification, approveObservations } from '../services/api';

const getDefaultDateRange = () => {
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);

    return {
        startDate: sevenDaysAgo.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
    };
};

const isEncounterUnlockedForProcessing = (encounterStatus?: string) => {
    if (!encounterStatus) return false;
    const normalized = String(encounterStatus).toUpperCase().replace(/[-\s]/g, '_');
    return normalized === 'IN_PROGRESS' || normalized === 'COMPLETED' || normalized === 'PENDING_VERIFICATION' || normalized === 'APPROVED';
};

const hasKnownEncounterStatus = (encounterStatus?: string) => {
    return typeof encounterStatus === 'string' && encounterStatus.trim().length > 0;
};

const isLocallyUnlockedEncounter = (encounterId?: string | number): boolean => {
    if (encounterId === null || encounterId === undefined) return false;

    try {
        const stored = JSON.parse(localStorage.getItem('lims-unlocked-encounters') || '[]');
        if (!Array.isArray(stored)) return false;
        const numericId = Number(encounterId);
        return stored.map((value) => Number(value)).some((value) => Number.isInteger(value) && value === numericId);
    } catch {
        return false;
    }
};

const isClosedServiceRequestStatus = (status?: string) => {
    const normalized = String(status || '').toUpperCase().replace(/[-_]/g, '');
    return normalized === 'COMPLETED' || normalized === 'CANCELLED' || normalized === 'REVOKED' || normalized === 'ENTEREDINERROR';
};

const getObservationIds = (observations: Array<{ id: string | number }>): number[] => {
    return observations
        .map((observation) => {
            const match = String(observation?.id || '').match(/(\d+)$/);
            return match ? Number(match[1]) : NaN;
        })
        .filter((id) => Number.isInteger(id) && id > 0);
};

const DEFAULT_CODED_OPTIONS = ['Negative', 'Positive', 'Trace', 'Present', 'Absent', 'Normal', 'Abnormal', 'Nil', '1+', '2+', '3+', '4+'];
const URINALYSIS_CODED_OPTIONS = ['Negative', 'Trace', '1+', '2+', '3+', '4+', 'Positive'];

const getCodedOptionsForResult = (result: ResultEntry): string[] => {
    const searchableText = `${result.testName || ''} ${result.id || ''}`.toLowerCase();
    const isUrinalysis = searchableText.includes('urine') || searchableText.includes('urinalysis');
    const baseOptions = isUrinalysis ? URINALYSIS_CODED_OPTIONS : DEFAULT_CODED_OPTIONS;

    const currentValue = String(result.observedValue || '').trim();
    if (!currentValue || baseOptions.includes(currentValue)) {
        return baseOptions;
    }
    return [currentValue, ...baseOptions];
};

const TestEntry: React.FC = () => {
    const navigate = useNavigate();
    const defaultDateRange = getDefaultDateRange();
    const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
    const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
    const [analytes, setAnalytes] = useState<GroupedAnalyte[]>([]);
    const [results, setResults] = useState<{ [key: string]: ResultEntry }>({});

    const [searchQuery, setSearchQuery] = useState('');
    const [startDate, setStartDate] = useState(defaultDateRange.startDate);
    const [endDate, setEndDate] = useState(defaultDateRange.endDate);
    const [requestView, setRequestView] = useState<'open' | 'closed' | 'all' | 'pending_verification' | 'approved'>('open');
    const [isSaving, setIsSaving] = useState(false);
    const [isApproving, setIsApproving] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [sortBy, setSortBy] = useState('date');
    const [sortDir, setSortDir] = useState('DESC');
    const pageSize = 10;
    const [collapsedTestGroups, setCollapsedTestGroups] = useState<Record<string, boolean>>({});
    const [isRequestHeaderCollapsed, setIsRequestHeaderCollapsed] = useState(false);

    const toggleTestGroup = (testId: string | number) => {
        setCollapsedTestGroups(prev => ({
            ...prev,
            [String(testId)]: !prev[String(testId)]
        }));
    };

    const expandAllTestGroups = () => {
        setCollapsedTestGroups({});
    };

    const collapseAllTestGroups = () => {
        const collapsed: Record<string, boolean> = {};
        analytes.forEach(group => {
            collapsed[String(group.testId)] = true;
        });
        setCollapsedTestGroups(collapsed);
    };

    const roles = useMemo(() => {
        const token = localStorage.getItem('token');
        if (!token) return [];
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.roles || [];
        } catch (e) {
            console.error('Failed to parse token:', e);
            return [];
        }
    }, []);

    const isDoctorReviewRole = useMemo(() => {
        return roles.some((role: string) => {
            const normalized = String(role || '').toUpperCase().replace(/^ROLE_/, '');
            return normalized === 'PATHOLOGIST' || normalized === 'DOCTOR';
        });
    }, [roles]);

    const fetchServiceRequests = async (query: string, startDate: string, endDate: string, page: number, sortByValue = sortBy, sortDirValue = sortDir) => {
        setIsLoading(true);
        try {
            const orgId = localStorage.getItem('organizationId');
            if (!orgId) {
                throw new Error('Organization ID not found');
            }
            const includeClosed = requestView !== 'open';
            // Assuming testIds filter is not needed for now, passing empty array
            const response = await searchServiceRequests(orgId, startDate, endDate, query, [], page - 1, pageSize, includeClosed, sortByValue, sortDirValue);

            const filteredRequests = (response.content || []).filter((req) => {
                const closed = isClosedServiceRequestStatus(req.status);
                const encounterStatus = String((req as any).encounterStatus || '').toUpperCase().replace(/[-\s]/g, '_');

                if (requestView === 'pending_verification') return encounterStatus === 'PENDING_VERIFICATION';
                if (requestView === 'approved') return encounterStatus === 'APPROVED';
                if (requestView === 'closed') return closed || encounterStatus === 'COMPLETED';
                if (requestView === 'open') return !closed && encounterStatus !== 'PENDING_VERIFICATION' && encounterStatus !== 'APPROVED' && encounterStatus !== 'COMPLETED';
                return true;
            });

            setServiceRequests(filteredRequests);
            setTotalPages(response.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Failed to fetch service requests:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchServiceRequests(searchQuery, startDate, endDate, 1, sortBy, sortDir);
        }, 300); // 300ms debounce
        return () => clearTimeout(timer);
    }, [searchQuery, startDate, endDate, requestView, sortBy, sortDir]);

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            fetchServiceRequests(searchQuery, startDate, endDate, currentPage - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            fetchServiceRequests(searchQuery, startDate, endDate, currentPage + 1);
        }
    };

    const handleDatePreset = (preset: '7d' | '1m' | '3m') => {
        const today = new Date();
        let pastDate = new Date();

        switch (preset) {
            case '7d':
                pastDate.setDate(today.getDate() - 7);
                break;
            case '1m':
                pastDate.setMonth(today.getMonth() - 1);
                break;
            case '3m':
                pastDate.setMonth(today.getMonth() - 3);
                break;
        }

        setStartDate(pastDate.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
    };

    const ensureEncounterUnlocked = async (request: ServiceRequest): Promise<boolean> => {
        if (isLocallyUnlockedEncounter((request as any).encounterId)) {
            return true;
        }

        const rowEncounterStatus = (request as any).encounterStatus as string | undefined;

        if (hasKnownEncounterStatus(rowEncounterStatus)) {
            if (isEncounterUnlockedForProcessing(rowEncounterStatus)) {
                return true;
            }
        }

        try {
            const encounter = await getEncounterById(String(request.encounterId));
            return isEncounterUnlockedForProcessing(encounter?.status);
        } catch (error) {
            console.error('Failed to verify encounter status for service request:', request.id, error);
            return false;
        }
    };

    const handleSelectRequest = async (request: ServiceRequest) => {
        const canProcess = await ensureEncounterUnlocked(request);
        if (!canProcess) {
            alert('Please start progress for this encounter after billing/payment before selecting this request.');
            return;
        }
        setSelectedRequest(request);
    };

    const handleViewObservations = async (request: ServiceRequest) => {
        const canProcess = await ensureEncounterUnlocked(request);
        if (!canProcess) {
            alert('Please start progress for this encounter after billing/payment before viewing observations.');
            return;
        }
        navigate('/view-observations', { state: { serviceRequest: request } });
    };

    useEffect(() => {
        if (!selectedRequest) {
            setAnalytes([]);
            setResults({});
            return;
        }

        const fetchAnalytes = async () => {
            try {
                const [fetchedAnalytes, existingObservations] = await Promise.all([
                    getServiceRequestAnalytes(selectedRequest.id),
                    getObservationsForServiceRequest(selectedRequest.id.toString()),
                ]);
                setAnalytes(fetchedAnalytes);

                // Build a map: numeric analyteId -> existing observation
                // obs.analyteId arrives as "an-{id}" from the backend
                const obsMap: { [key: number]: any } = {};
                existingObservations.forEach(obs => {
                    const match = String(obs.analyteId).match(/(\d+)$/);
                    if (match) {
                        obsMap[Number(match[1])] = obs;
                    }
                });

                const initialResults: { [key: string]: ResultEntry } = {};
                fetchedAnalytes.forEach(group => {
                    group.analytes.forEach(analyte => {
                        const existingObs = obsMap[analyte.analyteId];
                        const analyteResultType = (analyte.resultType || '').toLowerCase();
                        initialResults[analyte.analyteId] = {
                            id: analyte.analyteId.toString(),
                            testName: group.testName,
                            observedValue: existingObs
                                ? (existingObs.valueNumeric != null ? String(existingObs.valueNumeric) : existingObs.valueString || existingObs.valueCode || '')
                                : '',
                            machineValue: '',
                            units: analyte.unit,
                            resultType: analyteResultType || (existingObs?.valueNumeric != null ? 'numeric' : existingObs?.valueCode ? 'coded' : 'text'),
                            normalRange: existingObs?.referenceRange || analyte.referenceRange || 'N/A',
                            comments: existingObs?.comments || '',
                            specimenId: null,
                            analyteId: analyte.analyteId,
                            existingObservationId: existingObs?.id || null,
                            interpretationRule: analyte.interpretationRule,
                        };
                    });
                });
                setResults(initialResults);
            } catch (error) {
                console.error('Failed to fetch analytes:', error);
                setAnalytes([]);
                setResults({});
            }
        };

        fetchAnalytes();
    }, [selectedRequest]);

    const handleResultChange = (id: string, field: string, value: string) => {
        setResults(prevResults => ({
            ...prevResults,
            [id]: {
                ...prevResults[id],
                [field]: value,
            },
        }));
    };

    const saveObservations = async () => {
        const observationPromises = (Object.values(results) as ResultEntry[])
            .filter(result => String(result.observedValue || '').trim().length > 0)
            .map((result: ResultEntry) => {
                const resultType = (result.resultType || '').toLowerCase();
                const trimmedValue = String(result.observedValue).trim();

                let value: { valueNumeric?: number; valueString?: string; valueCode?: string; valueCodeSystem?: string };

                if (resultType === 'numeric') {
                    const numericValue = Number(trimmedValue);
                    if (!Number.isFinite(numericValue)) {
                        throw new Error(`Numeric value required for ${result.testName}.`);
                    }
                    value = { valueNumeric: numericValue };
                } else if (resultType === 'coded') {
                    value = {
                        valueCode: trimmedValue,
                        valueCodeSystem: 'http://lims.com/codesystem/local',
                    };
                } else {
                    // default to text for text/unknown analytes
                    value = { valueString: trimmedValue };
                }

                const observationData: {
                    specimenId?: number;
                    analyteId: number;
                    valueNumeric?: number;
                    valueString?: string;
                    valueCode?: string;
                    valueCodeSystem?: string;
                    comments: string;
                    effectiveDateTime: string;
                } = {
                    analyteId: result.analyteId,
                    ...value,
                    comments: result.comments ?? '',
                    effectiveDateTime: new Date().toISOString(),
                };

                if (typeof result.specimenId === 'number' && Number.isInteger(result.specimenId) && result.specimenId > 0) {
                    observationData.specimenId = result.specimenId;
                }

                if (result.existingObservationId) {
                    return updateObservation(result.existingObservationId, observationData);
                }
                return createObservationForServiceRequest(selectedRequest.id, observationData);
            });

        await Promise.all(observationPromises);
    };

    const loadCurrentObservationIds = async (serviceRequestId: number): Promise<number[]> => {
        const latestObservations = await getObservationsForServiceRequest(serviceRequestId.toString());
        return getObservationIds(latestObservations);
    };

    const handleSaveAndRequestVerification = async () => {
        if (!selectedRequest) return;
        setIsSaving(true);
        try {
            await saveObservations();
            const observationIds = await loadCurrentObservationIds(selectedRequest.id);
            if (observationIds.length === 0) {
                throw new Error('No observations found to send for verification.');
            }

            await sendObservationsForVerification(observationIds);
            await updateEncounterWorkflowStatus(selectedRequest.encounterId.toString(), 'PENDING_VERIFICATION');

            alert('Observations saved and sent for verification successfully.');
            setSelectedRequest(null);
            setResults({});
            fetchServiceRequests(searchQuery, startDate, endDate, currentPage);

        } catch (error: any) {
            console.error("Failed to save observations:", error);
            alert(`Error: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDoctorApprove = async () => {
        if (!selectedRequest) return;
        setIsApproving(true);
        try {
            await saveObservations();
            const observationIds = await loadCurrentObservationIds(selectedRequest.id);
            if (observationIds.length === 0) {
                throw new Error('No observations found to approve.');
            }

            await approveObservations(observationIds);

            alert('Results Approved and Finalized successfully!');
            setSelectedRequest(null);
            setResults({});
            fetchServiceRequests(searchQuery, startDate, endDate, currentPage);

        } catch (error: any) {
            console.error("Failed to save observations:", error);
            alert(`Error: ${error.message}`);
        } finally {
            setIsApproving(false);
        }
    };

    const handlePrint = async () => {
        if (selectedRequest) {
            setIsSaving(true);
            try {
                await saveObservations();
                navigate('/view-observations', { state: { serviceRequest: selectedRequest } });
            } catch (error: any) {
                console.error("Failed to save observations:", error);
                alert(`Error: ${error.message}`);
            } finally {
                setIsSaving(false);
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-gradient-to-br from-white to-cyan-50 p-6 rounded-xl shadow-lg border border-cyan-100">
                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mb-2">
                        Entry & Verify
                    </h2>
                    <p className="text-sm text-gray-600">Patient worklist for test data entry and verification</p>
                </div>

                {selectedRequest && (
                    <div className="mt-4 bg-white rounded-xl p-3 sm:p-4 shadow-sm border border-cyan-100">
                        <WorkflowStepper
                            status={(selectedRequest as any).encounterStatus || 'IN_PROGRESS'}
                            hasTests={true}
                            theme="light"
                        />
                    </div>
                )}

                {/* Filters */}
                <div className="mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                    <div className="mb-3 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setRequestView('open')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${requestView === 'open' ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-white text-cyan-700 border-cyan-200 hover:bg-cyan-50'}`}
                        >
                            Open
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestView('closed')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${requestView === 'closed' ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-white text-cyan-700 border-cyan-200 hover:bg-cyan-50'}`}
                        >
                            Closed
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestView('pending_verification')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${requestView === 'pending_verification' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'}`}
                        >
                            Pending Verification
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestView('approved')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${requestView === 'approved' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-green-700 border-green-200 hover:bg-green-50'}`}
                        >
                            Approved
                        </button>
                        <button
                            type="button"
                            onClick={() => setRequestView('all')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${requestView === 'all' ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-white text-cyan-700 border-cyan-200 hover:bg-cyan-50'}`}
                        >
                            All
                        </button>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex-1 min-w-[250px]">
                            <input
                                type="text"
                                placeholder="Search by name, MRN, Lab ID..."
                                className="w-full px-3 py-2 text-sm border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                className="px-3 py-2 text-sm border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                            />
                            <span className="text-gray-400 font-bold text-sm">→</span>
                            <input
                                type="date"
                                className="px-3 py-2 text-sm border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                            />
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button onClick={() => handleDatePreset('7d')} className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 rounded-md hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 font-medium transition-colors whitespace-nowrap">7 days</button>
                            <button onClick={() => handleDatePreset('1m')} className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 rounded-md hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 font-medium transition-colors whitespace-nowrap">1 month</button>
                            <button onClick={() => handleDatePreset('3m')} className="px-2.5 py-1.5 text-xs text-cyan-700 bg-cyan-50 rounded-md hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 font-medium transition-colors whitespace-nowrap">3 months</button>
                        </div>

                        {/* Sort By */}
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Sort:</span>
                            <select
                                value={`${sortBy}:${sortDir}`}
                                onChange={(e) => {
                                    const [by, dir] = e.target.value.split(':');
                                    setSortBy(by);
                                    setSortDir(dir);
                                }}
                                className="px-2.5 py-1.5 text-xs border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 font-semibold text-gray-600 bg-white cursor-pointer transition-all"
                            >
                                <option value="date:DESC">Latest First</option>
                                <option value="date:ASC">Oldest First</option>
                                <option value="name:ASC">Name A-Z</option>
                                <option value="name:DESC">Name Z-A</option>
                                <option value="status:ASC">Status</option>
                            </select>
                        </div>

                        <div className="flex items-center bg-gradient-to-r from-cyan-50 to-teal-50 px-3 py-2 rounded-lg border border-cyan-200 whitespace-nowrap">
                            <span className="text-xs text-gray-600">Total:</span>
                            <span className="ml-1.5 text-sm font-bold text-cyan-700">{serviceRequests.length}</span>
                            <span className="ml-1 text-xs text-gray-600">requests</span>
                        </div>
                    </div>

                    {searchQuery && (
                        <div className="flex items-center justify-start mt-3 pt-3 border-t border-gray-200">
                            <button
                                onClick={() => setSearchQuery('')}
                                className="px-3 py-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md font-medium transition-colors flex items-center"
                            >
                                <span className="mr-1">×</span>
                                Clear filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Service Requests Table */}
                <DataTable
                    columns={[
                        {
                            key: 'orderId',
                            header: 'Order ID',
                            cellClassName: 'text-sm font-medium text-gray-900',
                            filterValue: (req) => req.localOrderValue,
                            render: (req) => req.localOrderValue,
                        },
                        {
                            key: 'patientId',
                            header: 'Patient ID',
                            cellClassName: 'text-sm font-medium text-cyan-600',
                            filterValue: (req) => req.patientMrn,
                            render: (req) => req.patientMrn,
                        },
                        {
                            key: 'patientName',
                            header: 'Patient Name',
                            cellClassName: 'text-sm text-gray-700 font-medium',
                            filterValue: (req) => req.patientName,
                            render: (req) => req.patientName,
                        },
                        {
                            key: 'tests',
                            header: 'Tests',
                            cellClassName: 'text-sm text-gray-600',
                            filterValue: (req) => req.requestedTests.map((t) => t.testName),
                            sortValue: (req) => req.requestedTests.map((t) => t.testName).join(', '),
                            render: (req) => req.requestedTests.map((t) => t.testName).join(', '),
                        },
                        {
                            key: 'date',
                            header: 'Date',
                            cellClassName: 'text-sm text-gray-600',
                            filterValue: (req) => new Date(req.orderDate).toLocaleDateString(),
                            sortValue: (req) => new Date(req.orderDate).getTime(),
                            render: (req) => new Date(req.orderDate).toLocaleDateString(),
                        },
                        {
                            key: 'actions',
                            header: 'Actions',
                            filterable: false,
                            sortable: false,
                            render: (req) => {
                                const encounterStatus = (req as any).encounterStatus as string | undefined;
                                const isLocallyUnlocked = isLocallyUnlockedEncounter((req as any).encounterId);
                                const canProcess = isLocallyUnlocked
                                    ? true
                                    : hasKnownEncounterStatus(encounterStatus)
                                        ? isEncounterUnlockedForProcessing(encounterStatus)
                                        : true;

                                return (
                                    <>
                                        {selectedRequest?.id === req.id && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-cyan-100 text-cyan-800">
                                                ✓ Selected
                                            </span>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleViewObservations(req);
                                            }}
                                            className={`${selectedRequest?.id === req.id ? 'ml-2' : ''} px-3 py-1.5 text-xs font-semibold text-white rounded-md shadow-sm hover:shadow-md transition-all active:scale-95 ${canProcess ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700' : 'bg-gradient-to-r from-slate-400 to-slate-500 hover:from-slate-500 hover:to-slate-600'}`}
                                        >
                                            {isDoctorReviewRole
                                                ? 'Review & Approve'
                                                : (req.status === 'ACTIVE' || req.status === 'PENDING')
                                                    ? 'Enter / Verify'
                                                    : 'View Observations'}
                                        </button>
                                        {!canProcess && (
                                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800" title="Complete billing/payment and click Start Progress in encounters to unlock processing">
                                                Start Progress required
                                            </span>
                                        )}
                                    </>
                                );
                            },
                        },
                    ] as DataTableColumn<ServiceRequest>[]}
                    rows={serviceRequests}
                    rowKey={(req) => String(req.id)}
                    isLoading={isLoading}
                    loadingText="Loading requests..."
                    onRowClick={handleSelectRequest}
                    rowClassName={(req) => {
                        const encounterStatus = (req as any).encounterStatus as string | undefined;
                        const isLocallyUnlocked = isLocallyUnlockedEncounter((req as any).encounterId);
                        const canProcess = isLocallyUnlocked
                            ? true
                            : hasKnownEncounterStatus(encounterStatus)
                                ? isEncounterUnlockedForProcessing(encounterStatus)
                                : true;
                        return `${selectedRequest?.id === req.id ? 'bg-cyan-100' : ''} ${canProcess ? 'cursor-pointer' : 'cursor-not-allowed'}`;
                    }}
                    rowTitle={(req) => {
                        const encounterStatus = (req as any).encounterStatus as string | undefined;
                        const isLocallyUnlocked = isLocallyUnlockedEncounter((req as any).encounterId);
                        const canProcess = isLocallyUnlocked
                            ? true
                            : hasKnownEncounterStatus(encounterStatus)
                                ? isEncounterUnlockedForProcessing(encounterStatus)
                                : true;
                        return canProcess ? 'Tap to select this request for entry' : 'Start progress after billing/payment to enable test entry.';
                    }}
                    emptyState={
                        <div className="text-center py-12 text-gray-500">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <p className="mt-2">No service requests found</p>
                        </div>
                    }
                />

                {totalPages > 1 && (
                    <div className="flex justify-between items-center mt-6 px-4">
                        <button
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1 || isLoading}
                            className="px-4 py-2 text-sm font-medium text-cyan-700 bg-white border-2 border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            ← Previous
                        </button>
                        <span className="text-sm font-medium text-gray-700">
                            Page <span className="text-cyan-600 font-bold">{currentPage}</span> of <span className="text-cyan-600 font-bold">{totalPages}</span>
                        </span>
                        <button
                            onClick={handleNextPage}
                            disabled={currentPage === totalPages || isLoading}
                            className="px-4 py-2 text-sm font-medium text-cyan-700 bg-white border-2 border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>

            {selectedRequest && (
                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-600">
                    <div className="mb-6 pb-4 border-b border-gray-200">
                        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                            <h3 className="text-2xl font-bold text-gray-800">
                                Test Data Entry &amp; Verification
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsRequestHeaderCollapsed(!isRequestHeaderCollapsed)}
                                className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 flex items-center gap-1 bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200 transition-colors cursor-pointer"
                            >
                                <span>{isRequestHeaderCollapsed ? 'Show Demographics' : 'Hide Demographics'}</span>
                                {isRequestHeaderCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                        {!isRequestHeaderCollapsed && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-3 pt-3 border-t border-gray-100">
                                <div>
                                    <p className="text-xs text-gray-500 uppercase font-semibold">Patient</p>
                                    <p className="text-gray-800 font-bold">{selectedRequest.patientName}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase font-semibold">MRN</p>
                                    <p className="text-gray-800 font-mono font-medium">{selectedRequest.patientMrn}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase font-semibold">Order ID</p>
                                    <p className="text-gray-800 font-mono font-medium tabular-nums">{selectedRequest.localOrderValue}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 uppercase font-semibold">Status</p>
                                    <p className="text-gray-800 font-semibold">{selectedRequest.status}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Test Panels Toolbar */}
                    <div className="flex items-center justify-between flex-wrap gap-3 pb-3 mb-4 border-b border-gray-200">
                        <div className="flex items-center gap-2">
                            <h4 className="text-base font-bold text-gray-800">Ordered Tests</h4>
                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
                                {analytes.length} {analytes.length === 1 ? 'Panel' : 'Panels'}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={expandAllTestGroups}
                                className="px-2.5 py-1 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-md border border-cyan-200 transition-colors cursor-pointer"
                            >
                                Expand All
                            </button>
                            <button
                                type="button"
                                onClick={collapseAllTestGroups}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-300 transition-colors cursor-pointer"
                            >
                                Collapse All
                            </button>
                        </div>
                    </div>
                    {analytes.map(group => {
                        const isCollapsed = Boolean(collapsedTestGroups[String(group.testId)]);
                        const filledCount = group.analytes.filter(a => Boolean(results[a.analyteId]?.observedValue)).length;

                        return (
                            <div key={group.testId} className="mb-5 border border-gray-200 rounded-xl overflow-hidden shadow-xs bg-white">
                                <div
                                    onClick={() => toggleTestGroup(group.testId)}
                                    className="bg-gradient-to-r from-cyan-50 via-teal-50/50 to-white px-4 py-3 border-b border-gray-200 flex items-center justify-between hover:bg-cyan-100/50 transition-colors cursor-pointer select-none"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-1.5 h-6 bg-cyan-600 rounded-full"></span>
                                        <h4 className="text-base font-bold text-cyan-950">
                                            {group.testName}
                                        </h4>
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-cyan-200 text-cyan-800 font-mono tabular-nums">
                                            {filledCount}/{group.analytes.length} Entered
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-500 font-medium">
                                            {isCollapsed ? 'Expand' : 'Collapse'}
                                        </span>
                                        <button
                                            type="button"
                                            className="p-1 rounded-md text-gray-600"
                                            aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                                        >
                                            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                {!isCollapsed && (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Analyte</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Result</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Units</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reference Range</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {group.analytes.map(analyte => {
                                        const result = results[analyte.analyteId];
                                        if (!result) return null;
                                        return (
                                            <tr key={analyte.analyteId}>
                                                <td className="px-4 py-2 font-medium">{analyte.analyteName}</td>
                                                <td className="px-4 py-2">
                                                    {String(result.resultType || '').toLowerCase() === 'coded' ? (
                                                        <div className="flex flex-col gap-1">
                                                            <input
                                                                type="text"
                                                                list={`coded-options-${result.analyteId}`}
                                                                value={result.observedValue}
                                                                onChange={(e) => handleResultChange(result.id, 'observedValue', e.target.value)}
                                                                placeholder="Select or type value"
                                                                className={`w-40 px-2 py-1 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${!result.observedValue && result.machineValue ? '' : !result.observedValue ? 'border-red-400 ring-red-300 ring-1' : 'border-gray-300'}`}
                                                            />
                                                            <datalist id={`coded-options-${result.analyteId}`}>
                                                                {getCodedOptionsForResult(result).map((option) => (
                                                                    <option key={option} value={option} />
                                                                ))}
                                                            </datalist>
                                                            <p className="text-[11px] text-gray-500">Suggested values shown — you can also type a custom value.</p>
                                                        </div>
                                                    ) : (
                                                        <input
                                                            type={result.resultType === 'numeric' ? 'number' : 'text'}
                                                            value={result.observedValue}
                                                            onChange={(e) => handleResultChange(result.id, 'observedValue', e.target.value)}
                                                            step={result.resultType === 'numeric' ? 'any' : undefined}
                                                            className={`w-28 px-2 py-1 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${!result.observedValue && result.machineValue ? '' : !result.observedValue ? 'border-red-400 ring-red-300 ring-1' : 'border-gray-300'}`}
                                                        />
                                                    )}
                                                </td>
                                                <td className="px-4 py-2 text-sm text-gray-700">{result.units}</td>
                                                <td className="px-4 py-2 text-sm text-gray-600">{result.normalRange}</td>
                                                <td className="px-4 py-2">
                                                    <input
                                                        type="text"
                                                        placeholder="Notes..."
                                                        value={result.comments}
                                                        onChange={(e) => handleResultChange(result.id, 'comments', e.target.value)}
                                                        className="w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-sm transition-all"
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div className="mt-8 bg-gray-50 border-t border-gray-200 p-6 rounded-b-lg flex justify-between items-center">
                        <button
                            onClick={() => {
                                setSelectedRequest(null);
                                setResults({});
                                fetchServiceRequests(searchQuery, startDate, endDate, currentPage);
                            }}
                            className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition-all hover:shadow-md"
                        >
                            Cancel
                        </button>
                        <div className="flex gap-3">
                            <button
                                onClick={handlePrint}
                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-md transition-all hover:shadow-lg hover:scale-105"
                            >
                                Preview & Print
                            </button>
                            {isDoctorReviewRole ? (
                                <button
                                    onClick={handleDoctorApprove}
                                    disabled={isApproving}
                                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-md transition-all hover:shadow-lg hover:scale-105"
                                >
                                    {isApproving ? 'Approving...' : 'Approve & Finalize'}
                                </button>
                            ) : (
                                <button
                                    onClick={handleSaveAndRequestVerification}
                                    disabled={isSaving}
                                    className="px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-md transition-all hover:shadow-lg hover:scale-105"
                                >
                                    {isSaving ? 'Saving...' : 'Save & Request Verification'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TestEntry;
