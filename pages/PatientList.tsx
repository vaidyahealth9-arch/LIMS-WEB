import BarcodeStickerModal from '../components/BarcodeStickerModal';
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Encounter, OrganizationTest } from '../types';
import { searchEncounters, getEnabledTestsForLab, updateEncounterStatus, getBillsByEncounter, getReportApprovalStatus, getEncounterById, syncBill } from '../services/api';

import { CreateBillModal } from '../components/billing';
import { downloadReport, updateEncounterWorkflowStatus } from '../services/api';
import { useNotifications } from '../services/NotificationContext';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { Filter, ChevronDown, ChevronUp, RotateCcw, FileText } from 'lucide-react';
import { EncounterActionsDrawer, StatusBadge, type DrawerTab } from '../components/encounter-actions';
import { UnifiedPrintModal, PaymentRecordModal, ReportActionDropdown, PrintType } from '../components/actions';
import DataTable, { DataTableColumn } from '../components/common/DataTable';

export const PatientList: React.FC = () => {
    type EncounterStatusFilter = 'ALL' | 'ACTIVE' | 'VERIFICATION' | 'APPROVED' | 'COMPLETED';
    const location = useLocation();
    const navigate = useNavigate();
    const [encounters, setEncounters] = useState<Encounter[]>([]);
    const [tests, setTests] = useState<OrganizationTest[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTests, setSelectedTests] = useState<string[]>([]);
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
    const [barcodesModalOpen, setBarcodesModalOpen] = useState(false);
    const [selectedEncounterForBarcodes, setSelectedEncounterForBarcodes] = useState<Encounter | null>(null);
    const [billDetailsModalOpen, setBillDetailsModalOpen] = useState(false);
    const [selectedEncounterForBillDetails, setSelectedEncounterForBillDetails] = useState<Encounter | null>(null);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [selectedEncounterForPayment, setSelectedEncounterForPayment] = useState<Encounter | null>(null);
    const [barcodesData, setBarcodesData] = useState<any[]>([]);
    const [billDetailsData, setBillDetailsData] = useState<any>(null);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [printModalType, setPrintModalType] = useState<PrintType>('bill');
    const [printBillData, setPrintBillData] = useState<any>(null);
    const [printReportBlob, setPrintReportBlob] = useState<Blob | null>(null);
    const [printReportTitle, setPrintReportTitle] = useState('');
    const [paymentModalPaymentAmount, setPaymentModalPaymentAmount] = useState(0);
    const [paymentModalMethod, setPaymentModalMethod] = useState('CASH');
    const [paymentModalNotes, setPaymentModalNotes] = useState('');
    const [isRecordingPayment, setIsRecordingPayment] = useState(false);
    const [isLoadingBarcodes, setIsLoadingBarcodes] = useState(false);
    const [isLoadingPaymentContext, setIsLoadingPaymentContext] = useState(false);
    const [selectedEncounterForActions, setSelectedEncounterForActions] = useState<Encounter | null>(null);
    const [actionsDrawerTab, setActionsDrawerTab] = useState<DrawerTab>('actions');
    const { addNotification } = useNotifications();

    const getDueAmount = (bill: any): number => {
        const explicitDue = Number(bill?.dueAmount);
        if (Number.isFinite(explicitDue)) {
            return Math.max(0, explicitDue);
        }
        const net = Number(bill?.netAmount ?? bill?.totalAmount ?? 0);
        const paid = Number(bill?.paidAmount ?? 0);
        return Math.max(0, net - paid);
    };

    const formatCurrency = (amount: unknown): string => {
        const numericAmount = Number(amount ?? 0);
        const safeAmount = Number.isFinite(numericAmount) ? numericAmount : 0;
        return `Rs. ${safeAmount.toFixed(2)}`;
    };

    const isBillSettledForUpdates = (bill: any): boolean => {
        if (!bill) return false;
        
        const due = getDueAmount(bill);
        if (due <= 0.0001) {
            // Check if status is also consistent, though due amount is the source of truth
            return true;
        }

        const net = Number(bill?.netAmount ?? bill?.totalAmount ?? 0);
        const paid = Number(bill?.paidAmount ?? 0);
        return net > 0 && paid >= net;
    };

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('user');
            if (!storedUser) return;
            const parsed = JSON.parse(storedUser);
            const roles = Array.isArray(parsed?.roles) ? parsed.roles.map((r: unknown) => String(r).toUpperCase().replace(/^ROLE_/, '')) : [];
            setCurrentRoles(roles);
        } catch {
            setCurrentRoles([]);
        }
    }, []);

    const isReceptionDeskRole = currentRoles.includes('RECEPTIONIST') || currentRoles.includes('ADMIN');
    const isDoctorRole = currentRoles.includes('DOCTOR') || currentRoles.includes('PATHOLOGIST') || currentRoles.includes('ADMIN');

    const handleBill = (encounter: Encounter) => {
        setSelectedEncounterForBilling(encounter);
        setIsBillingModalOpen(true);
    };

    const loadBarcodesForEncounter = async (encounter: Encounter, openModal = false) => {
        setSelectedEncounterForBarcodes(encounter);

        try {
            setIsLoadingBarcodes(true);
            setBarcodesData([]);

            const bills = await getBillsByEncounter(String(encounter.id));
            const detailedEncounter = await getEncounterById(String(encounter.id)).catch(() => null);

            // First, check if we have specimenBarcodes directly from encounter detail
            if (Array.isArray(detailedEncounter?.specimenBarcodes) && detailedEncounter.specimenBarcodes.length > 0) {
                const barcodes = detailedEncounter.specimenBarcodes
                    .filter((barcode: unknown) => typeof barcode === 'string' && barcode.trim().length > 0)
                    .map((barcode: string) => ({
                        testName: 'Specimen',
                        barcode,
                        specimenLabel: 'Specimen',
                        patientName: encounter.patientName,
                        mrn: encounter.mrnId || ''
                    }));
                setBarcodesData(barcodes);
                setBarcodesModalOpen(openModal);
                return barcodes;
            }

            const billServiceRequestIds = Array.isArray(bills) && bills.length > 0
                ? bills.flatMap((bill) => Array.isArray(bill.serviceRequestIds) ? bill.serviceRequestIds : [])
                : [];
            const encounterServiceRequestIds = Array.isArray(detailedEncounter?.serviceRequestIds)
                ? detailedEncounter.serviceRequestIds
                : [];

            const serviceRequestIds = Array.from(new Set([...billServiceRequestIds, ...encounterServiceRequestIds]));

            if (serviceRequestIds.length === 0) {
                addNotification({ type: 'info', title: 'No Barcodes', message: 'No service requests found for this encounter.' });
                setBarcodesModalOpen(openModal);
                return [];
            }

            const { getServiceRequestById, getSpecimensByServiceRequest } = await import('../services/api');
            const barcodesList = await Promise.all(
                serviceRequestIds.map(async (srId: number) => {
                    try {
                        const sr = await getServiceRequestById(String(srId));
                        const requestedTests = sr.requestedTests || [];

                        const mappedFromRequestedTests = requestedTests.flatMap((test: any) =>
                            (Array.isArray(test?.specimenBarcodes) ? test.specimenBarcodes : [])
                                .filter((barcode: unknown) => typeof barcode === 'string' && barcode.trim().length > 0)
                                .map((barcode: string) => ({
                                    testName: test?.testName || 'Test',
                                    barcode,
                                    specimenLabel: test?.specimenTypeName || test?.specimenLabel || 'Specimen',
                                    patientName: encounter.patientName,
                                    mrn: encounter.mrnId || ''
                                }))
                        );

                        if (mappedFromRequestedTests.length > 0) {
                            return mappedFromRequestedTests;
                        }

                        // Fallback for response shapes where specimenBarcodes are not populated
                        const specimens = await getSpecimensByServiceRequest(String(srId));
                        return (specimens || [])
                            .filter((specimen: any) => typeof specimen?.barcode === 'string' && specimen.barcode.trim().length > 0)
                            .map((specimen: any, index: number) => ({
                                testName: specimen?.specimenTypeName || `Specimen ${index + 1}`,
                                barcode: specimen.barcode,
                                specimenLabel: specimen?.localSpecimenValue || specimen?.serviceRequestLocalValue || specimen?.id || specimen?.specimenTypeName || `Specimen ${index + 1}`,
                                patientName: encounter.patientName,
                                mrn: encounter.mrnId || ''
                            }));
                    } catch {
                        return [];
                    }
                })
            );

            const flattened = barcodesList.flat();
            setBarcodesData(flattened);
            setBarcodesModalOpen(openModal);

            if (flattened.length === 0) {
                addNotification({ type: 'info', title: 'No Barcodes', message: 'No barcode data is available for this encounter yet.' });
            }

            return flattened;
        } catch (error) {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load barcodes.' });
            console.error('Failed to load barcodes:', error);
            return [];
        } finally {
            setIsLoadingBarcodes(false);
        }
    };

    const handlePrintBarcodes = () => {
        if (barcodesData.length === 0) return;
        setPrintModalType('barcode');
        setIsPrintModalOpen(true);
    };

    const handleViewBarcodes = async (encounter: Encounter) => {
        await loadBarcodesForEncounter(encounter, true);
    };

    const handleViewBill = async (encounter: Encounter) => {
        setSelectedEncounterForBillDetails(encounter);
        try {
            const bills = await getBillsByEncounter(String(encounter.id));
            if (Array.isArray(bills) && bills.length > 0) {
                setBillDetailsData(bills[0]);
            } else {
                setBillDetailsData(null);
                addNotification({ type: 'info', title: 'Info', message: 'No bill found for this encounter.' });
            }
        } catch (error) {
            setBillDetailsData(null);
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load bill details.' });
            console.error('Failed to load bill:', error);
        }
    };

    const handleRecordPayment = async (encounter: Encounter) => {
        setSelectedEncounterForPayment(encounter);
        setIsLoadingPaymentContext(true);
        try {
            const bills = await getBillsByEncounter(String(encounter.id));
            if (!Array.isArray(bills) || bills.length === 0) {
                addNotification({ type: 'info', title: 'No Bill Found', message: 'Create a bill before recording payment.' });
                return;
            }

            const selectedBill =
                bills.find((bill) => bill.status === 'DUE' || bill.status === 'PARTIALLY_PAID') ||
                bills[0];

            setBillDetailsData(selectedBill);
            setPaymentModalPaymentAmount(getDueAmount(selectedBill));
            setPaymentModalMethod('CASH');
            setPaymentModalNotes('');
            setPaymentModalOpen(true);
        } catch (error) {
            addNotification({ type: 'error', title: 'Error', message: 'Failed to load bill for payment.' });
            console.error('Failed to load payment context:', error);
        } finally {
            setIsLoadingPaymentContext(false);
        }
    };

    const handleUpdateBill = async (encounter: Encounter) => {
        setIsLoadingPaymentContext(true);
        try {
            const updatedBill = await syncBill(encounter.id);
            setBillDetailsData(updatedBill);
            setEncounterBillSettled(prev => ({ ...prev, [encounter.id]: isBillSettledForUpdates(updatedBill) }));
            setPrintBillData(updatedBill);
            setPrintModalType('bill');
            setIsPrintModalOpen(true);
            addNotification({ type: 'success', title: 'Bill Updated', message: 'Bill synchronized with current encounter tests successfully.' });
            onEncounterUpdate();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to update bill.';
            addNotification({ type: 'error', title: 'Error', message });
            console.error('Failed to update bill:', error);
        } finally {
            setIsLoadingPaymentContext(false);
        }
    };

    const handleSubmitPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedEncounterForPayment || !billDetailsData) return;

        try {
            setIsRecordingPayment(true);
            const { recordPayment } = await import('../services/api');
            const updatedBill = await recordPayment(String(billDetailsData.billId || billDetailsData.id), {
                amountPaid: paymentModalPaymentAmount,
                paymentMethod: paymentModalMethod,
                notes: paymentModalNotes,
            });
            setBillDetailsData(updatedBill);
            setEncounterBillHasPayment(prev => ({ ...prev, [selectedEncounterForPayment.id]: true }));
            setEncounterBillSettled(prev => ({ ...prev, [selectedEncounterForPayment.id]: isBillSettledForUpdates(updatedBill) }));

            addNotification({ type: 'success', title: 'Success', message: 'Payment recorded successfully.' });
            setPaymentModalOpen(false);
            onEncounterUpdate();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to record payment.';
            addNotification({ type: 'error', title: 'Error', message });
            console.error('Failed to record payment:', error);
        } finally {
            setIsRecordingPayment(false);
        }
    };

    const hasMinimumPaymentForEncounter = async (encounter: Encounter): Promise<boolean> => {
        const bills = await getBillsByEncounter(String(encounter.id));
        if (!Array.isArray(bills) || bills.length === 0) {
            return false;
        }

        return bills.some((bill) => {
            const status = String(bill.status || '').toUpperCase();
            if (status === 'PAID' || status === 'PARTIALLY_PAID') {
                return true;
            }
            return Number(bill.paidAmount || 0) > 0;
        });
    };

    const hasFullPaymentForEncounter = async (encounter: Encounter): Promise<boolean> => {
        const bills = await getBillsByEncounter(String(encounter.id));
        if (!Array.isArray(bills) || bills.length === 0) {
            return false;
        }

        return bills.every((bill) => isBillSettledForUpdates(bill));
    };

    const canCompleteEncounter = async (encounter: Encounter): Promise<boolean> => {
        if (!isReceptionDeskRole) return false;
        if (encounter.status === 'APPROVED') return true;
        if (encounter.status !== 'IN_PROGRESS' && encounter.status !== 'PENDING_VERIFICATION') {
            return false;
        }

        const detailedEncounter = await getEncounterById(String(encounter.id));
        const serviceRequestIds = Array.isArray(detailedEncounter?.serviceRequestIds) ? detailedEncounter.serviceRequestIds : [];
        if (serviceRequestIds.length === 0) {
            return false;
        }

        const approvalStatuses = await Promise.all(
            serviceRequestIds.map((serviceRequestId) => getReportApprovalStatus(String(serviceRequestId)).catch(() => null))
        );

        return approvalStatuses.every((status) => Boolean(status?.ready));
    };

    const refreshCompletableFlags = async (encounterRows: Encounter[]) => {
        if (!isReceptionDeskRole || encounterRows.length === 0) {
            setCompletableEncounterIds({});
            return;
        }

        const verificationRows = encounterRows.filter(
            (encounter) => encounter.status === 'IN_PROGRESS' || encounter.status === 'PENDING_VERIFICATION'
        );
        if (verificationRows.length === 0) {
            setCompletableEncounterIds({});
            return;
        }

        const statusEntries = await Promise.all(
            verificationRows.map(async (encounter) => {
                try {
                    const eligible = await canCompleteEncounter(encounter);
                    return [encounter.id, eligible] as const;
                } catch {
                    return [encounter.id, false] as const;
                }
            })
        );

        const lookup: Record<number, boolean> = {};
        statusEntries.forEach(([id, value]) => {
            lookup[id] = value;
        });
        setCompletableEncounterIds(lookup);
    };

    const refreshReportReadyFlags = async (encounterRows: Encounter[]) => {
        if (encounterRows.length === 0) {
            setReportReadyEncounterIds({});
            return;
        }

        const entries = await Promise.all(
            encounterRows.map(async (encounter) => {
                try {
                    const detailedEncounter = await getEncounterById(String(encounter.id));
                    const serviceRequestIds = Array.isArray(detailedEncounter?.serviceRequestIds)
                        ? detailedEncounter.serviceRequestIds
                        : [];

                    if (serviceRequestIds.length === 0) {
                        return [encounter.id, false] as const;
                    }

                    const statuses = await Promise.all(
                        serviceRequestIds.map((id) => getReportApprovalStatus(String(id)).catch(() => null))
                    );

                    return [encounter.id, statuses.every((s) => Boolean(s?.ready))] as const;
                } catch {
                    return [encounter.id, false] as const;
                }
            })
        );

        const lookup: Record<number, boolean> = {};
        entries.forEach(([id, ready]) => {
            lookup[id] = ready;
        });
        setReportReadyEncounterIds(lookup);
    };

    const handleStartProgress = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);
            const isPartiallyPaid = await hasMinimumPaymentForEncounter(encounter);
            if (!isPartiallyPaid) {
                addNotification({ type: 'warning', title: 'Payment Required', message: 'Please create bill and record at least a partial payment before starting progress.' });
                return;
            }

            await updateEncounterStatus(encounter.id.toString(), { status: 'IN_PROGRESS' });
            try {
                const key = 'lims-unlocked-encounters';
                const current = JSON.parse(localStorage.getItem(key) || '[]');
                const ids = Array.isArray(current) ? current.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0) : [];
                if (!ids.includes(encounter.id)) {
                    ids.push(encounter.id);
                    localStorage.setItem(key, JSON.stringify(ids));
                }
            } catch {
                // Ignore localStorage issues; backend update already succeeded.
            }
            onEncounterUpdate();
        } catch (error) {
            console.error('Failed to start progress', error);
            addNotification({ type: 'error', title: 'Error', message: 'Failed to start progress.' });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const handleApproveEncounter = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);
            await updateEncounterWorkflowStatus(encounter.id.toString(), 'APPROVED');
            addNotification({ 
                type: 'success', 
                title: 'Encounter Approved', 
                message: `Visit ${encounter.localEncounterValue} has been approved.` 
            });
            onEncounterUpdate();
        } catch (error) {
            console.error('Failed to approve encounter', error);
            const message = error instanceof Error ? error.message : 'Failed to approve encounter manually.';
            addNotification({ 
                type: 'error', 
                title: 'Approval Failed', 
                message: message 
            });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const handleCompleteEncounter = async (encounter: Encounter) => {
        try {
            setIsWorkflowActionLoading(true);

            // Always fetch fresh bill status to prevent premature completion
            const billSettled = await hasFullPaymentForEncounter(encounter);
            if (!billSettled) {
                addNotification({ type: 'warning', title: 'Payment Pending', message: 'Please complete the full payment before marking the encounter as completed.' });
                return;
            }

            const effectiveStatus = getEffectiveEncounterStatus(encounter);
            const autoEligible =
                effectiveStatus === 'APPROVED' ||
                Boolean(reportReadyEncounterIds[encounter.id]);

            const eligible = autoEligible ? true : await canCompleteEncounter(encounter);
            if (!eligible) {
                addNotification({ type: 'warning', title: 'Not Eligible', message: 'Conditions for completion not met (Approval pending or missing results).' });
                return;
            }

            await updateEncounterWorkflowStatus(encounter.id.toString(), 'COMPLETED');
            addNotification({ type: 'success', title: 'Encounter Completed', message: `Visit ${encounter.localEncounterValue} has been finalized.` });
            onEncounterUpdate();
        } catch (error) {
            console.error('Failed to complete encounter', error);
            const message = error instanceof Error ? error.message : 'Failed to complete encounter.';
            addNotification({ type: 'error', title: 'Error', message: message });
        } finally {
            setIsWorkflowActionLoading(false);
        }
    };

    const onEncounterUpdate = () => {
        // Refetch encounters to update status
        fetchEncounters(searchQuery, selectedTests, startDate, endDate, currentPage);
    };

    useEffect(() => {
        if (encounters.length > 0) {
            refreshCompletableFlags(encounters);
            refreshReportReadyFlags(encounters);
        } else {
            setReportReadyEncounterIds({});
        }
    }, [encounters, isReceptionDeskRole]);

    useEffect(() => {
        let cancelled = false;

        const refreshBillPresence = async () => {
            if (encounters.length === 0) {
                setEncounterBillPresence({});
                return;
            }

            const entries = await Promise.all(
                encounters.map(async (encounter) => {
                    try {
                        const bills = await getBillsByEncounter(String(encounter.id));
                        if (!Array.isArray(bills) || bills.length === 0) {
                            return [encounter.id, { hasBill: false, hasPayment: false, isSettled: false }] as const;
                        }

                        const bill = bills[0];
                        const paidAmount = Number(bill?.paidAmount || 0);
                        const status = String(bill?.status || '').toUpperCase();

                        return [
                            encounter.id,
                            {
                                hasBill: true,
                                hasPayment: paidAmount > 0 || status === 'PAID' || status === 'PARTIALLY_PAID',
                                isSettled: isBillSettledForUpdates(bill),
                            }
                        ] as const;
                    } catch {
                        return [encounter.id, { hasBill: false, hasPayment: false, isSettled: false }] as const;
                    }
                })
            );

            if (cancelled) return;

            const billLookup: Record<number, boolean> = {};
            const paymentLookup: Record<number, boolean> = {};
            const settledLookup: Record<number, boolean> = {};

            entries.forEach(([id, summary]) => {
                billLookup[id] = summary.hasBill;
                paymentLookup[id] = summary.hasPayment;
                settledLookup[id] = summary.isSettled;
            });
            setEncounterBillPresence(billLookup);
            setEncounterBillHasPayment(paymentLookup);
            setEncounterBillSettled(settledLookup);
        };

        refreshBillPresence();

        return () => {
            cancelled = true;
        };
    }, [encounters]);

    useEffect(() => {
        const openBillingForEncounterId = (location.state as any)?.openBillingForEncounterId;
        if (!openBillingForEncounterId) return;

        const targetEncounter = encounters.find((encounter) => String(encounter.id) === String(openBillingForEncounterId));
        if (targetEncounter) {
            // Open the billing workflow directly
            handleBill(targetEncounter);
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, encounters, navigate, location.pathname]);

    const fetchEncounters = async (query: string, testIds: string[], startDate: string, endDate: string, page: number, sortByValue = sortBy, sortDirValue = sortDir) => {
        setIsLoading(true);
        try {
            const orgId = localStorage.getItem('organizationId');
            if (!orgId) {
                throw new Error('Organization ID not found');
            }
            const response = await searchEncounters(orgId, startDate, endDate, query, testIds, page - 1, pageSize, sortByValue, sortDirValue);
            
            setEncounters(response.content);
            setTotalPages(response.totalPages);
            setCurrentPage(page);
        } catch (error) {
            console.error('Failed to fetch encounters:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const orgId = localStorage.getItem('organizationId');
        if (orgId) {
            getEnabledTestsForLab(orgId)
                .then(setTests)
                .catch(error => console.error('Failed to fetch tests:', error));
        }
    }, []);

    useEffect(() => {
        // Fetch encounters when filters change
        fetchEncounters(searchQuery, selectedTests, startDate, endDate, 1, sortBy, sortDir);
    }, [searchQuery, selectedTests, startDate, endDate, sortBy, sortDir]);

    const handleFilter = () => {
        fetchEncounters(searchQuery, selectedTests, startDate, endDate, 1);
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            fetchEncounters(searchQuery, selectedTests, startDate, endDate, currentPage - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            fetchEncounters(searchQuery, selectedTests, startDate, endDate, currentPage + 1);
        }
    };

    const handleDatePreset = (preset: '7d' | '1m' | '3m' | 'all') => {
        if (preset === 'all') {
            setStartDate('');
            setEndDate('');
            return;
        }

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

    const getEffectiveEncounterStatus = (encounter: Encounter): Encounter['status'] => {
        return encounter.status;
    };

    const filteredEncounters = encounters.filter((encounter) => {
        const effectiveStatus = getEffectiveEncounterStatus(encounter);
        switch (statusFilter) {
            case 'ACTIVE':
                return ['ARRIVED', 'IN_PROGRESS'].includes(effectiveStatus);
            case 'VERIFICATION':
                return effectiveStatus === 'PENDING_VERIFICATION';
            case 'APPROVED':
                return effectiveStatus === 'APPROVED';
            case 'COMPLETED':
                return effectiveStatus === 'COMPLETED';
            case 'ALL':
            default:
                return true;
        }
    });
    
    const handleTestSelection = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const { options } = e.target;
        const value: string[] = [];
        for (let i = 0, l = options.length; i < l; i += 1) {
            if (options[i].selected) {
                value.push(options[i].value);
            }
        }
        setSelectedTests(value);
    };

    const openActionsModal = (encounter: Encounter) => {
        setSelectedEncounterForActions(encounter);
        setActionsDrawerTab('actions');
        setBillDetailsData(null);
        setBarcodesData([]);
    };

    const closeActionsModal = () => {
        setSelectedEncounterForActions(null);
        setActionsDrawerTab('actions');
    };

    const handleViewBarcodesInDrawer = async (encounter: Encounter) => {
        setActionsDrawerTab('barcodes');
        await loadBarcodesForEncounter(encounter, false);
    };

    const handleViewBillInDrawer = async (encounter: Encounter) => {
        setSelectedEncounterForBillDetails(encounter);
        setActionsDrawerTab('bill');
        await handleViewBill(encounter);
        setBillDetailsModalOpen(false);
    };

    const handleRecordPaymentInDrawer = async (encounter: Encounter) => {
        setSelectedEncounterForPayment(encounter);
        setActionsDrawerTab('bill');
        await handleRecordPayment(encounter);
    };

    useEffect(() => {
        if (!selectedEncounterForActions) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeActionsModal();
            }
        };

        window.addEventListener('keydown', handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleEscape);
        };
    }, [selectedEncounterForActions]);

    // Keep the selected encounter for actions fresh when the main list updates
    useEffect(() => {
        if (selectedEncounterForActions) {
            const fresh = encounters.find(e => e.id === selectedEncounterForActions.id);
            if (fresh && (
                fresh.status !== selectedEncounterForActions.status || 
                JSON.stringify(fresh.tests) !== JSON.stringify(selectedEncounterForActions.tests)
            )) {
                setSelectedEncounterForActions(fresh);
            }
        }
    }, [encounters, selectedEncounterForActions]);

    useEffect(() => {
        if (!selectedEncounterForActions) {
            return;
        }
        setBillDetailsData(null);
    }, [selectedEncounterForActions?.id]);

    useEffect(() => {
        if (!selectedEncounterForActions || actionsDrawerTab !== 'barcodes') {
            return;
        }

        if (isLoadingBarcodes || barcodesData.length > 0) {
            return;
        }

        void loadBarcodesForEncounter(selectedEncounterForActions, false);
    }, [actionsDrawerTab, barcodesData.length, isLoadingBarcodes, selectedEncounterForActions]);

    useEffect(() => {
        if (!selectedEncounterForActions || actionsDrawerTab !== 'bill') {
            return;
        }

        if (billDetailsData) {
            return;
        }

        void handleViewBill(selectedEncounterForActions);
    }, [actionsDrawerTab, billDetailsData, selectedEncounterForActions]);

    return (
        <div className="bg-gradient-to-br from-white to-cyan-50 p-6 rounded-xl shadow-lg border border-cyan-100">
            {/* Header */}
            <div className="mb-6">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mb-2">
                    Patient Encounters
                </h2>
                <p className="text-sm text-gray-600">Manage patient visits and consultations</p>
            </div>
            
            {/* Filters - Collapsible Accordion Bar */}
            {(() => {
                const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== 'ALL' || startDate || endDate);
                const activeFilterCount = (searchQuery.trim() ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0) + (startDate || endDate ? 1 : 0);
                const handleResetAllFilters = () => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                    setStartDate('');
                    setEndDate('');
                    setSortBy('date');
                    setSortDir('DESC');
                };

                return (
                    <div className="mb-6 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all">
                        {/* Compact Top Bar */}
                        <div className="p-3 flex items-center gap-2.5 flex-wrap bg-white">
                            {/* Search */}
                            <div className="flex-1 min-w-[240px] relative">
                                <input 
                                    type="text" 
                                    placeholder="Search by name, phone, UHID, ABHA..." 
                                    className="w-full pl-8 pr-7 py-2 text-sm border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                <svg className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 text-xs font-bold"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            {/* Filter Accordion Toggle */}
                            <button
                                type="button"
                                onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                                    isFilterExpanded || hasActiveFilters
                                        ? 'bg-cyan-50 text-cyan-800 border-cyan-300'
                                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                                }`}
                            >
                                <Filter className="w-3.5 h-3.5 text-cyan-600" />
                                <span>Filters</span>
                                {activeFilterCount > 0 && (
                                    <span className="px-1.5 py-0.2 bg-cyan-600 text-white text-[10px] font-bold rounded-full">
                                        {activeFilterCount}
                                    </span>
                                )}
                                {isFilterExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
                                ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                                )}
                            </button>

                            {/* Quick status pill when collapsed */}
                            {!isFilterExpanded && statusFilter !== 'ALL' && (
                                <span className="inline-flex items-center gap-1 bg-cyan-100 text-cyan-800 px-2.5 py-1 rounded-full text-xs font-medium border border-cyan-200">
                                    {statusFilter.replace('_', ' ')}
                                    <button onClick={() => setStatusFilter('ALL')} className="hover:text-black font-bold">✕</button>
                                </span>
                            )}

                            {/* Quick dates pill when collapsed */}
                            {!isFilterExpanded && (startDate || endDate) && (
                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-mono font-medium border border-slate-200">
                                    {startDate || '...'} → {endDate || '...'}
                                    <button onClick={() => { setStartDate(''); setEndDate(''); }} className="hover:text-black font-bold">✕</button>
                                </span>
                            )}

                            {/* Total Counter */}
                            <div className="flex items-center bg-gradient-to-r from-cyan-50 to-teal-50 px-3 py-1.5 rounded-lg border border-cyan-200 whitespace-nowrap ml-auto">
                                <span className="text-xs text-gray-600">Total:</span>
                                <span className="ml-1.5 text-sm font-bold text-cyan-700 font-mono tabular-nums">{filteredEncounters.length}</span>
                                <span className="ml-1 text-xs text-gray-600">filtered</span>
                            </div>
                        </div>

                        {/* Collapsible Panel */}
                        {isFilterExpanded && (
                            <div className="px-4 pb-3.5 pt-2 border-t border-gray-100 bg-slate-50/70 space-y-3">
                                <div className="flex items-center gap-3 flex-wrap">
                                    {/* Date Range */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Date:</span>
                                        <input 
                                            type="date" 
                                            className="px-2.5 py-1.5 text-xs border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 bg-white" 
                                            value={startDate} 
                                            onChange={e => setStartDate(e.target.value)} 
                                        />
                                        <span className="text-gray-400 font-bold text-xs">to</span>
                                        <input 
                                            type="date" 
                                            className="px-2.5 py-1.5 text-xs border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 bg-white" 
                                            value={endDate} 
                                            onChange={e => setEndDate(e.target.value)} 
                                        />
                                    </div>

                                    {/* Date Presets */}
                                    <div className="flex items-center gap-1.5">
                                        <button onClick={() => handleDatePreset('7d')} className="px-2.5 py-1 text-xs text-cyan-700 bg-white rounded-md hover:bg-cyan-50 border border-cyan-200 font-medium whitespace-nowrap">7 days</button>
                                        <button onClick={() => handleDatePreset('1m')} className="px-2.5 py-1 text-xs text-cyan-700 bg-white rounded-md hover:bg-cyan-50 border border-cyan-200 font-medium whitespace-nowrap">30 days</button>
                                        <button onClick={() => handleDatePreset('3m')} className="px-2.5 py-1 text-xs text-cyan-700 bg-white rounded-md hover:bg-cyan-50 border border-cyan-200 font-medium whitespace-nowrap">3 months</button>
                                        <button onClick={() => handleDatePreset('all')} className="px-2.5 py-1 text-xs text-slate-700 bg-white rounded-md hover:bg-slate-100 border border-slate-300 font-semibold whitespace-nowrap">All Time</button>
                                    </div>

                                    {/* Sort By */}
                                    <div className="flex items-center gap-1.5 ml-auto">
                                        <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Sort:</span>
                                        <select
                                            value={`${sortBy}:${sortDir}`}
                                            onChange={(e) => {
                                                const [by, dir] = e.target.value.split(':');
                                                setSortBy(by);
                                                setSortDir(dir);
                                            }}
                                            className="px-2.5 py-1.5 text-xs border-2 border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 font-semibold text-gray-600 bg-white cursor-pointer"
                                        >
                                            <option value="date:DESC">Latest First</option>
                                            <option value="date:ASC">Oldest First</option>
                                            <option value="name:ASC">Name A-Z</option>
                                            <option value="name:DESC">Name Z-A</option>
                                            <option value="status:ASC">Status A-Z</option>
                                        </select>
                                    </div>

                                    {/* Reset All */}
                                    {hasActiveFilters && (
                                        <button
                                            onClick={handleResetAllFilters}
                                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg font-medium transition-colors"
                                            title="Reset all filters"
                                        >
                                            <RotateCcw className="w-3 h-3" />
                                            <span>Reset</span>
                                        </button>
                                    )}
                                </div>

                                {/* Status Pills */}
                                <div className="pt-2 border-t border-gray-200 flex flex-wrap items-center gap-2">
                                    <span className="text-xs text-gray-500 font-semibold mr-1">Status:</span>
                                    {([
                                        { key: 'ALL', label: 'All' },
                                        { key: 'ACTIVE', label: 'Active' },
                                        { key: 'VERIFICATION', label: 'Verification Pending' },
                                        { key: 'APPROVED', label: 'Approved' },
                                        { key: 'COMPLETED', label: 'Completed' },
                                    ] as Array<{ key: EncounterStatusFilter; label: string }>).map((option) => (
                                        <button
                                            key={option.key}
                                            type="button"
                                            onClick={() => setStatusFilter(option.key)}
                                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${statusFilter === option.key
                                                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                                                : 'bg-white border-gray-300 text-gray-600 hover:border-cyan-300 hover:text-cyan-700'
                                                }`}
                                        >
                                            {option.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })()}

            {/* Encounter Table */}
            <DataTable
                columns={[
                    {
                        key: 'encounterId',
                        header: 'Encounter ID',
                        cellClassName: 'whitespace-nowrap text-sm font-medium text-gray-900',
                        filterValue: (encounter) =>
                            encounter.localEncounterValue || `ENC-${encounter.id.toString().padStart(6, '0')}`,
                        render: (encounter) =>
                            encounter.localEncounterValue || `ENC-${encounter.id.toString().padStart(6, '0')}`,
                    },
                    {
                        key: 'patientId',
                        header: 'Patient ID',
                        cellClassName: 'whitespace-nowrap text-sm font-medium text-cyan-600',
                        filterValue: (encounter) => encounter.mrnId,
                        render: (encounter) => encounter.mrnId,
                    },
                    {
                        key: 'patientName',
                        header: 'Patient Name',
                        cellClassName: 'whitespace-nowrap text-sm text-gray-700 font-medium',
                        filterValue: (encounter) => encounter.patientName,
                        render: (encounter) => encounter.patientName,
                    },
                    {
                        key: 'referenceDoctor',
                        header: 'Ref. Doctor',
                        cellClassName: 'whitespace-nowrap text-sm text-gray-600',
                        filterValue: (encounter) => encounter.referenceDoctor,
                        render: (encounter) => encounter.referenceDoctor,
                    },
                    {
                        key: 'tests',
                        header: 'Tests',
                        cellClassName: 'text-sm text-gray-600 max-w-xs truncate',
                        filterValue: (encounter) => encounter.tests,
                        sortValue: (encounter) => encounter.tests.join(', '),
                        render: (encounter) => encounter.tests.join(', '),
                    },
                    {
                        key: 'date',
                        header: 'Date',
                        cellClassName: 'whitespace-nowrap text-sm text-gray-600',
                        filterValue: (encounter) => new Date(encounter.date).toLocaleDateString(),
                        sortValue: (encounter) => new Date(encounter.date).getTime(),
                        render: (encounter) => new Date(encounter.date).toLocaleDateString(),
                    },
                    {
                        key: 'progress',
                        header: 'Progress',
                        cellClassName: 'min-w-[220px]',
                        filterable: false,
                        sortable: false,
                        render: (encounter) => (
                            <WorkflowStepper
                                status={getEffectiveEncounterStatus(encounter)}
                                hasTests={encounter.tests && encounter.tests.length > 0}
                                billStatus={
                                    encounterBillSettled[encounter.id]
                                        ? 'PAID'
                                        : encounterBillHasPayment[encounter.id]
                                            ? 'PARTIALLY_PAID'
                                            : encounterBillPresence[encounter.id]
                                                ? 'DUE'
                                                : undefined
                                }
                                variant="compact"
                            />
                        ),
                    },
                    {
                        key: 'status',
                        header: 'Status',
                        cellClassName: 'whitespace-nowrap',
                        filterValue: (encounter) => getEffectiveEncounterStatus(encounter),
                        render: (encounter) => <StatusBadge status={getEffectiveEncounterStatus(encounter)} />,
                    },
                    {
                        key: 'open',
                        header: 'Open',
                        cellClassName: 'whitespace-nowrap text-sm',
                        filterable: false,
                        sortable: false,
                        render: () => (
                            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-cyan-700 font-semibold">
                                Open
                                <span aria-hidden="true">-&gt;</span>
                            </span>
                        ),
                    },
                ] as DataTableColumn<Encounter>[]}
                rows={filteredEncounters}
                rowKey={(encounter) => String(encounter.id)}
                isLoading={isLoading}
                loadingText="Loading encounters..."
                onRowClick={openActionsModal}
                onRowKeyDown={(e, encounter) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openActionsModal(encounter);
                    }
                }}
                rowRole="button"
                rowTabIndex={0}
                rowTitle={() => 'Click to open encounter actions'}
                emptyState={
                    <div className="text-center py-12 text-gray-500">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                        </svg>
                        <p className="mt-2">No encounters match current filters</p>
                    </div>
                }
            />

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex justify-between items-center mt-6 px-4">
                    <button
                        onClick={handlePreviousPage}
                        disabled={currentPage === 1 || isLoading}
                        className="px-4 py-2 text-sm font-medium text-cyan-700 bg-white border-2 border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        Previous
                    </button>
                    <span className="text-sm font-medium text-gray-700">
                        Page <span className="text-cyan-600 font-bold">{currentPage}</span> of <span className="text-cyan-600 font-bold">{totalPages}</span>
                    </span>
                    <button
                        onClick={handleNextPage}
                        disabled={currentPage === totalPages || isLoading}
                        className="px-4 py-2 text-sm font-medium text-cyan-700 bg-white border-2 border-cyan-200 rounded-lg hover:bg-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        Next
                    </button>
                </div>
            )}

            {isBillingModalOpen && <CreateBillModal 
                isOpen={isBillingModalOpen}
                onClose={() => setIsBillingModalOpen(false)}
                encounter={selectedEncounterForBilling}
                onBillCreated={onEncounterUpdate}
            />}

            {/* Encounter Actions Drawer */}
            {selectedEncounterForActions && (
                <EncounterActionsDrawer
                    encounter={selectedEncounterForActions}
                    activeTab={actionsDrawerTab}
                    effectiveStatus={getEffectiveEncounterStatus(selectedEncounterForActions)}
                    isReceptionDeskRole={isReceptionDeskRole}
                    isDoctorRole={isDoctorRole}
                    canCompleteEncounter={Boolean(completableEncounterIds[selectedEncounterForActions.id])}
                    isReportReady={Boolean(reportReadyEncounterIds[selectedEncounterForActions.id])}
                    hasBill={Boolean(encounterBillPresence[selectedEncounterForActions.id])}
                    hasPayment={Boolean(encounterBillHasPayment[selectedEncounterForActions.id])}
                    isBillSettled={Boolean(encounterBillSettled[selectedEncounterForActions.id])}
                    isLoadingBarcodes={isLoadingBarcodes}
                    barcodesData={barcodesData}
                    billDetailsData={billDetailsData}
                    isLoadingPaymentContext={isLoadingPaymentContext}
                    onClose={closeActionsModal}
                    onTabChange={setActionsDrawerTab}
                    onApprove={handleApproveEncounter}
                    onBill={handleBill}
                    onStartProgress={handleStartProgress}
                    onCompleteEncounter={handleCompleteEncounter}
                    onViewBarcodes={handleViewBarcodesInDrawer}
                    onViewBill={handleViewBillInDrawer}
                    onRecordPayment={handleRecordPaymentInDrawer}
                    onPrintBarcodes={handlePrintBarcodes}
                    onPrintBill={(bill) => {
                        setPrintBillData(bill);
                        setPrintModalType('bill');
                        setIsPrintModalOpen(true);
                    }}
                    onUpdateBill={async (encounter) => {
                        await handleUpdateBill(encounter);
                        await handleViewBillInDrawer(encounter);
                    }}
                    formatCurrency={formatCurrency}
                    getDueAmount={getDueAmount}
                    isBillSettledForUpdates={isBillSettledForUpdates}
                />
            )}

            {/* Barcodes Modal - 50x25mm Thermal Label Printing */}
            <BarcodeStickerModal
                isOpen={barcodesModalOpen}
                onClose={() => setBarcodesModalOpen(false)}
                items={(barcodesData || []).map((b) => ({
                    barcode: b.barcode,
                    patientName: b.patientName || selectedEncounterForBarcodes?.patientName || 'Patient',
                    patientMrn: b.mrn || selectedEncounterForBarcodes?.mrnId || '',
                    patientAgeGender: selectedEncounterForBarcodes?.patientAge && selectedEncounterForBarcodes?.patientGender
                        ? `${selectedEncounterForBarcodes.patientAge}Y/${selectedEncounterForBarcodes.patientGender.charAt(0).toUpperCase()}`
                        : undefined,
                    tubeType: b.specimenLabel,
                    testNames: [b.testName],
                    collectedAt: new Date().toLocaleDateString(),
                }))}
            />



            {/* Record Payment Modal - Simplified and Styled */}
            {/* Unified Payment Record Modal */}
            {paymentModalOpen && billDetailsData && (
                <PaymentRecordModal
                    isOpen={paymentModalOpen}
                    onClose={() => setPaymentModalOpen(false)}
                    bill={billDetailsData}
                    onSuccess={() => {
                        onEncounterUpdate();
                    }}
                    onPrintReceipt={(bill) => {
                        setPrintBillData(bill);
                        setPrintModalType('bill');
                        setIsPrintModalOpen(true);
                    }}
                />
            )}

            {/* Unified Print Modal */}
            {isPrintModalOpen && (
                <UnifiedPrintModal
                    isOpen={isPrintModalOpen}
                    onClose={() => setIsPrintModalOpen(false)}
                    printType={printModalType}
                    bill={printBillData}
                    barcodes={barcodesData}
                    reportBlob={printReportBlob}
                    reportTitle={printReportTitle}
                />
            )}

            {isWorkflowActionLoading && (
                <div className="fixed bottom-6 right-6 bg-slate-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg z-50">
                    Updating workflow status...
                </div>
            )}
        </div>
    );
};



