import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Encounter } from '../../types';
import {
    searchEncounters,
    updateEncounterStatus,
    updateEncounterWorkflowStatus,
    getBillsByEncounter,
    getReportApprovalStatus,
    getEncounterById,
    getServiceRequestById,
    getSpecimensByServiceRequest,
    syncBill,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import type { PrintType } from '../actions';
import type { DrawerTab } from '../encounter-actions';
import { getStoredUserRoles, isBillSettledForUpdates } from './patientListHelpers';
import type { EncounterStatusFilter } from './PatientListFilters';

export const usePatientListWorklist = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { addNotification } = useNotifications();

    const [encounters, setEncounters] = useState<Encounter[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<EncounterStatusFilter>('ALL');
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [sortBy, setSortBy] = useState('date');
    const [sortDir, setSortDir] = useState('DESC');
    const [totalPages, setTotalPages] = useState(0);
    const pageSize = 10;

    const [isFilterExpanded, setIsFilterExpanded] = useState(false);
    const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
    const [selectedEncounterForBilling, setSelectedEncounterForBilling] = useState<Encounter | null>(null);
    const [isWorkflowActionLoading, setIsWorkflowActionLoading] = useState(false);
    const [completableEncounterIds, setCompletableEncounterIds] = useState<Record<number, boolean>>({});
    const [reportReadyEncounterIds, setReportReadyEncounterIds] = useState<Record<number, boolean>>({});
    const [encounterBillPresence, setEncounterBillPresence] = useState<Record<number, boolean>>({});
    const [encounterBillHasPayment, setEncounterBillHasPayment] = useState<Record<number, boolean>>({});
    const [encounterBillSettled, setEncounterBillSettled] = useState<Record<number, boolean>>({});
    const [currentRoles, setCurrentRoles] = useState<string[]>([]);

    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [barcodesData, setBarcodesData] = useState<any[]>([]);
    const [billDetailsData, setBillDetailsData] = useState<any>(null);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [printModalType, setPrintModalType] = useState<PrintType>('bill');
    const [printBillData, setPrintBillData] = useState<any>(null);
    const [isLoadingBarcodes, setIsLoadingBarcodes] = useState(false);
    const [isLoadingPaymentContext, setIsLoadingPaymentContext] = useState(false);
    const [selectedEncounterForActions, setSelectedEncounterForActions] = useState<Encounter | null>(null);
    const [actionsDrawerTab, setActionsDrawerTab] = useState<DrawerTab>('actions');

    useEffect(() => {
        setCurrentRoles(getStoredUserRoles());
    }, []);

    const isReceptionDeskRole = currentRoles.includes('RECEPTIONIST') || currentRoles.includes('ADMIN');
    const isDoctorRole =
        currentRoles.includes('DOCTOR') || currentRoles.includes('PATHOLOGIST') || currentRoles.includes('ADMIN');

    const fetchEncounters = useCallback(
        async (page: number) => {
            setIsLoading(true);
            try {
                const orgId = localStorage.getItem('organizationId');
                if (!orgId) throw new Error('Organization ID not found');
                const response = await searchEncounters(
                    orgId,
                    startDate,
                    endDate,
                    searchQuery,
                    [],
                    page - 1,
                    pageSize,
                    sortBy,
                    sortDir
                );
                setEncounters(response.content);
                setTotalPages(response.totalPages);
                setCurrentPage(page);
            } catch (error) {
                console.error('Failed to fetch encounters:', error);
            } finally {
                setIsLoading(false);
            }
        },
        [startDate, endDate, searchQuery, sortBy, sortDir]
    );

    useEffect(() => {
        fetchEncounters(1);
    }, [fetchEncounters]);

    const onEncounterUpdate = () => {
        void fetchEncounters(currentPage);
    };

    useEffect(() => {
        const openBillingForEncounterId = (location.state as any)?.openBillingForEncounterId;
        if (!openBillingForEncounterId) return;
        const target = encounters.find((e) => String(e.id) === String(openBillingForEncounterId));
        if (target) {
            setSelectedEncounterForBilling(target);
            setIsBillingModalOpen(true);
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, encounters, navigate, location.pathname]);

    const canCompleteEncounter = async (encounter: Encounter): Promise<boolean> => {
        if (!isReceptionDeskRole) return false;
        if (encounter.status === 'APPROVED') return true;
        if (encounter.status !== 'IN_PROGRESS' && encounter.status !== 'PENDING_VERIFICATION') return false;
        const detailed = await getEncounterById(String(encounter.id));
        const srIds = Array.isArray(detailed?.serviceRequestIds) ? detailed.serviceRequestIds : [];
        if (srIds.length === 0) return false;
        const statuses = await Promise.all(
            srIds.map((id) => getReportApprovalStatus(String(id)).catch(() => null))
        );
        return statuses.every((s) => Boolean(s?.ready));
    };

    useEffect(() => {
        if (encounters.length === 0) {
            setCompletableEncounterIds({});
            setReportReadyEncounterIds({});
            return;
        }
        let cancelled = false;

        const refreshFlags = async () => {
            const entries = await Promise.all(
                encounters.map(async (encounter) => {
                    try {
                        const detailed = await getEncounterById(String(encounter.id));
                        const srIds = Array.isArray(detailed?.serviceRequestIds) ? detailed.serviceRequestIds : [];
                        if (srIds.length === 0) return [encounter.id, false, false] as const;
                        const statuses = await Promise.all(
                            srIds.map((id) => getReportApprovalStatus(String(id)).catch(() => null))
                        );
                        const ready = statuses.every((s) => Boolean(s?.ready));
                        const completable =
                            isReceptionDeskRole &&
                            (encounter.status === 'APPROVED' ||
                                ((encounter.status === 'IN_PROGRESS' ||
                                    encounter.status === 'PENDING_VERIFICATION') &&
                                    ready));
                        return [encounter.id, completable, ready] as const;
                    } catch {
                        return [encounter.id, false, false] as const;
                    }
                })
            );
            if (cancelled) return;
            const compLookup: Record<number, boolean> = {};
            const readyLookup: Record<number, boolean> = {};
            entries.forEach(([id, comp, ready]) => {
                compLookup[id] = comp;
                readyLookup[id] = ready;
            });
            setCompletableEncounterIds(compLookup);
            setReportReadyEncounterIds(readyLookup);
        };

        const refreshBillPresence = async () => {
            const entries = await Promise.all(
                encounters.map(async (encounter) => {
                    try {
                        const bills = await getBillsByEncounter(String(encounter.id));
                        if (!Array.isArray(bills) || bills.length === 0) {
                            return [encounter.id, false, false, false] as const;
                        }
                        const bill = bills[0];
                        const paid = Number(bill?.paidAmount || 0);
                        const status = String(bill?.status || '').toUpperCase();
                        return [
                            encounter.id,
                            true,
                            paid > 0 || status === 'PAID' || status === 'PARTIALLY_PAID',
                            isBillSettledForUpdates(bill),
                        ] as const;
                    } catch {
                        return [encounter.id, false, false, false] as const;
                    }
                })
            );
            if (cancelled) return;
            const billL: Record<number, boolean> = {};
            const payL: Record<number, boolean> = {};
            const setL: Record<number, boolean> = {};
            entries.forEach(([id, hasB, hasP, isS]) => {
                billL[id] = hasB;
                payL[id] = hasP;
                setL[id] = isS;
            });
            setEncounterBillPresence(billL);
            setEncounterBillHasPayment(payL);
            setEncounterBillSettled(setL);
        };

        void refreshFlags();
        void refreshBillPresence();
        return () => {
            cancelled = true;
        };
    }, [encounters, isReceptionDeskRole]);

    const loadBarcodesForEncounter = async (encounter: Encounter, openModal = false) => {
        try {
            setIsLoadingBarcodes(true);
            setBarcodesData([]);
            const [bills, detailedEncounter] = await Promise.all([
                getBillsByEncounter(String(encounter.id)),
                getEncounterById(String(encounter.id)).catch(() => null),
            ]);

            if (Array.isArray(detailedEncounter?.specimenBarcodes) && detailedEncounter.specimenBarcodes.length > 0) {
                const barcodes = detailedEncounter.specimenBarcodes
                    .filter((b: unknown): b is string => typeof b === 'string' && b.trim().length > 0)
                    .map((barcode: string) => ({
                        testName: 'Specimen',
                        barcode,
                        specimenLabel: 'Specimen',
                        patientName: encounter.patientName,
                        mrn: encounter.mrnId || '',
                    }));
                setBarcodesData(barcodes);
                if (openModal && barcodes.length > 0) {
                    setPrintModalType('barcode');
                    setIsPrintModalOpen(true);
                }
                return barcodes;
            }

            const srIds = Array.from(
                new Set([
                    ...(Array.isArray(bills) ? bills.flatMap((b) => (Array.isArray(b.serviceRequestIds) ? b.serviceRequestIds : [])) : []),
                    ...(Array.isArray(detailedEncounter?.serviceRequestIds) ? detailedEncounter.serviceRequestIds : []),
                ])
            );
            if (srIds.length === 0) {
                addNotification({ type: 'info', title: 'No Barcodes', message: 'No service requests found for this encounter.' });
                return [];
            }

            const barcodesList = await Promise.all(
                srIds.map(async (srId: number) => {
                    try {
                        const sr = await getServiceRequestById(String(srId));
                        const mapped = (sr.requestedTests || []).flatMap((test: any) =>
                            (Array.isArray(test?.specimenBarcodes) ? test.specimenBarcodes : [])
                                .filter((b: unknown) => typeof b === 'string' && b.trim().length > 0)
                                .map((barcode: string) => ({
                                    testName: test?.testName || 'Test',
                                    barcode,
                                    specimenLabel: test?.specimenTypeName || test?.specimenLabel || 'Specimen',
                                    patientName: encounter.patientName,
                                    mrn: encounter.mrnId || '',
                                }))
                        );
                        if (mapped.length > 0) return mapped;
                        const specimens = await getSpecimensByServiceRequest(String(srId));
                        return (specimens || [])
                            .filter((s: any) => typeof s?.barcode === 'string' && s.barcode.trim().length > 0)
                            .map((s: any, idx: number) => ({
                                testName: s?.specimenTypeName || `Specimen ${idx + 1}`,
                                barcode: s.barcode,
                                specimenLabel: s?.localSpecimenValue || s?.serviceRequestLocalValue || s?.id || s?.specimenTypeName || `Specimen ${idx + 1}`,
                                patientName: encounter.patientName,
                                mrn: encounter.mrnId || '',
                            }));
                    } catch {
                        return [];
                    }
                })
            );

            const flattened = barcodesList.flat();
            setBarcodesData(flattened);
            if (openModal && flattened.length > 0) {
                setPrintModalType('barcode');
                setIsPrintModalOpen(true);
            } else if (flattened.length === 0) {
                addNotification({ type: 'info', title: 'No Barcodes', message: 'No barcode data is available for this encounter yet.' });
            }
            return flattened;
        } catch (error) {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load barcodes.' });
            return [];
        } finally {
            setIsLoadingBarcodes(false);
        }
    };

    const handleViewBill = async (encounter: Encounter) => {
        try {
            const bills = await getBillsByEncounter(String(encounter.id));
            if (Array.isArray(bills) && bills.length > 0) {
                setBillDetailsData(bills[0]);
            } else {
                addNotification({ type: 'info', title: 'No Bill', message: 'No bill found for this encounter yet.' });
            }
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load bill details.' });
        }
    };

    const handleRecordPayment = async (encounter: Encounter) => {
        setIsLoadingPaymentContext(true);
        try {
            const bills = await getBillsByEncounter(String(encounter.id));
            if (!Array.isArray(bills) || bills.length === 0) {
                addNotification({ type: 'info', title: 'No Bill Found', message: 'Create a bill before recording payment.' });
                return;
            }
            const selectedBill = bills.find((b) => b.status === 'DUE' || b.status === 'PARTIALLY_PAID') || bills[0];
            setBillDetailsData(selectedBill);
            setPaymentModalOpen(true);
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load bill for payment.' });
        } finally {
            setIsLoadingPaymentContext(false);
        }
    };

    const handleUpdateBill = async (encounter: Encounter) => {
        setIsLoadingPaymentContext(true);
        try {
            const updatedBill = await syncBill(encounter.id);
            setBillDetailsData(updatedBill);
            setEncounterBillSettled((prev) => ({ ...prev, [encounter.id]: isBillSettledForUpdates(updatedBill) }));
            addNotification({ type: 'success', title: 'Bill Recalculated', message: 'Bill synchronized with current encounter tests successfully.' });
            onEncounterUpdate();
        } catch (error) {
            addNotification({ type: 'error', title: 'Error', message: error instanceof Error ? error.message : 'Failed to update bill.' });
        } finally {
            setIsLoadingPaymentContext(false);
        }
    };

    const handleStartProgress = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);
            const bills = await getBillsByEncounter(String(encounter.id));
            const hasMinPay =
                Array.isArray(bills) &&
                bills.some((b) => ['PAID', 'PARTIALLY_PAID'].includes(String(b.status || '').toUpperCase()) || Number(b.paidAmount || 0) > 0);
            if (!hasMinPay) {
                addNotification({ type: 'warning', title: 'Payment Required', message: 'Please create bill and record at least a partial payment before starting progress.' });
                return;
            }
            await updateEncounterStatus(encounter.id.toString(), { status: 'IN_PROGRESS' });
            onEncounterUpdate();
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to start progress.' });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const handleApproveEncounter = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);
            await updateEncounterWorkflowStatus(encounter.id.toString(), 'APPROVED');
            addNotification({ type: 'success', title: 'Encounter Approved', message: `Visit ${encounter.localEncounterValue} has been approved.` });
            onEncounterUpdate();
        } catch (error) {
            addNotification({ type: 'error', title: 'Approval Failed', message: error instanceof Error ? error.message : 'Failed to approve encounter manually.' });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const handleCompleteEncounter = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);
            const bills = await getBillsByEncounter(String(encounter.id));
            if (!Array.isArray(bills) || bills.length === 0 || !bills.every(isBillSettledForUpdates)) {
                addNotification({ type: 'warning', title: 'Payment Pending', message: 'Please complete the full payment before marking the encounter as completed.' });
                return;
            }
            const autoEligible = encounter.status === 'APPROVED' || Boolean(reportReadyEncounterIds[encounter.id]);
            if (!autoEligible && !(await canCompleteEncounter(encounter))) {
                addNotification({ type: 'warning', title: 'Not Eligible', message: 'Conditions for completion not met (Approval pending or missing results).' });
                return;
            }
            await updateEncounterWorkflowStatus(encounter.id.toString(), 'COMPLETED');
            addNotification({ type: 'success', title: 'Encounter Completed', message: `Visit ${encounter.localEncounterValue} has been finalized.` });
            onEncounterUpdate();
        } catch (error) {
            addNotification({ type: 'error', title: 'Error', message: error instanceof Error ? error.message : 'Failed to complete encounter.' });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const handleDatePreset = (preset: '7d' | '1m' | '3m' | 'all') => {
        if (preset === 'all') {
            setStartDate('');
            setEndDate('');
            return;
        }
        const today = new Date();
        const past = new Date();
        if (preset === '7d') past.setDate(today.getDate() - 7);
        else if (preset === '1m') past.setMonth(today.getMonth() - 1);
        else past.setMonth(today.getMonth() - 3);
        setStartDate(past.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
    };

    const filteredEncounters = encounters.filter((encounter) => {
        if (statusFilter === 'ACTIVE') return ['ARRIVED', 'IN_PROGRESS'].includes(encounter.status);
        if (statusFilter === 'VERIFICATION') return encounter.status === 'PENDING_VERIFICATION';
        if (statusFilter === 'APPROVED') return encounter.status === 'APPROVED';
        if (statusFilter === 'COMPLETED') return encounter.status === 'COMPLETED';
        return true;
    });

    return {
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        isLoading,
        currentPage,
        totalPages,
        fetchEncounters,
        sortBy,
        setSortBy,
        sortDir,
        setSortDir,
        isFilterExpanded,
        setIsFilterExpanded,
        isBillingModalOpen,
        setIsBillingModalOpen,
        selectedEncounterForBilling,
        setSelectedEncounterForBilling,
        isWorkflowActionLoading,
        completableEncounterIds,
        reportReadyEncounterIds,
        encounterBillPresence,
        encounterBillHasPayment,
        encounterBillSettled,
        isReceptionDeskRole,
        isDoctorRole,
        paymentModalOpen,
        setPaymentModalOpen,
        barcodesData,
        setBarcodesData,
        billDetailsData,
        setBillDetailsData,
        isPrintModalOpen,
        setIsPrintModalOpen,
        printModalType,
        setPrintModalType,
        printBillData,
        setPrintBillData,
        isLoadingBarcodes,
        isLoadingPaymentContext,
        selectedEncounterForActions,
        setSelectedEncounterForActions,
        actionsDrawerTab,
        setActionsDrawerTab,
        filteredEncounters,
        encounters,
        onEncounterUpdate,
        handleDatePreset,
        loadBarcodesForEncounter,
        handleViewBill,
        handleRecordPayment,
        handleUpdateBill,
        handleStartProgress,
        handleApproveEncounter,
        handleCompleteEncounter,
    };
};
