import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { DataTableColumn } from '../components/common/DataTable';
import { Pagination, DateRangePicker } from '../components/common';
import type { ServiceRequest } from '../types';
import { searchServiceRequests, getEncounterById } from '../services/api';
import { normalizeRole } from '../services/roleAccess';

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

const TestEntry: React.FC = () => {
    const navigate = useNavigate();
    const defaultDateRange = getDefaultDateRange();
    const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);

    const [searchQuery, setSearchQuery] = useState('');
    const [startDate, setStartDate] = useState(defaultDateRange.startDate);
    const [endDate, setEndDate] = useState(defaultDateRange.endDate);
    const [requestView, setRequestView] = useState<'open' | 'closed' | 'all' | 'pending_verification' | 'approved'>('open');
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [sortBy, setSortBy] = useState('date');
    const [sortDir, setSortDir] = useState('DESC');
    const pageSize = 10;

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
            const normalized = normalizeRole(role);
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
        navigate('/view-observations', { state: { serviceRequest: request, initialTab: 'edit' } });
    };

    const handleViewObservations = async (request: ServiceRequest) => {
        const canProcess = await ensureEncounterUnlocked(request);
        if (!canProcess) {
            alert('Please start progress for this encounter after billing/payment before viewing observations.');
            return;
        }
        const initialTab = !isDoctorReviewRole && (request.status === 'ACTIVE' || request.status === 'PENDING') ? 'edit' : 'view';
        navigate('/view-observations', { state: { serviceRequest: request, initialTab } });
    };

    return (
        <div className="w-full max-w-full space-y-6">
            <div className="bg-gradient-to-br from-white to-cyan-50 p-6 rounded-xl shadow-lg border border-cyan-100">
                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mb-2">
                        Entry & Verify
                    </h2>
                    <p className="text-sm text-gray-600">Patient worklist for test data entry and verification</p>
                </div>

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

                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onStartDateChange={setStartDate}
                            onEndDateChange={setEndDate}
                            onPresetSelect={(preset) => handleDatePreset(preset === '30d' ? '1m' : preset === 'all' ? '3m' : preset)}
                        />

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
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleViewObservations(req);
                                            }}
                                            className={`px-3 py-1.5 text-xs font-semibold text-white rounded-md shadow-sm hover:shadow-md transition-all active:scale-95 ${canProcess ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700' : 'bg-gradient-to-r from-slate-400 to-slate-500 hover:from-slate-500 hover:to-slate-600'}`}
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
                        return canProcess ? 'cursor-pointer' : 'cursor-not-allowed';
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

                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    className="mt-4 rounded-xl border border-slate-200"
                />
            </div>
        </div>
    );
};

export default TestEntry;
