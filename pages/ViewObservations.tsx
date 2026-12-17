import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getObservationsForServiceRequest, getHistoricalObservationSeriesForServiceRequest, updateObservation, getEncounterById, getOrganizationById, getReportApprovalStatus, sendObservationsForVerification, approveObservations, downloadReport, getUsersByOrganization, getRemarkPresets, getServiceRequestTestRemarks, upsertServiceRequestTestRemark, type OrganizationRemarkPreset, type ServiceRequestTestRemark } from '../services/api';
import { useNotifications } from '../services/NotificationContext';
import type { Encounter, Organization, ReportApprovalStatus, User } from '../types';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { ChevronDown, ChevronUp, Layers, History, FileEdit, Eye } from 'lucide-react';
import { CollapsibleSubMenu, SubMenuItem } from '../components/common';
import { UnifiedPrintModal } from '../components/actions';
import { ActivityTimelineModal } from '../components/activity';
import { EditObservationsPanel, ObservationPanelList, ReportApprovalBar } from '../components/observations';
import {
    parseObservationId,
    getObservationCompositeKey,
    pickLatestObservation,
    inferResultType,
    buildReportDownloadName,
    getObservationIds,
} from '../utils/observationHelpers';

type NumericHistoryPoint = {
    value: number;
    effectiveDateTime: string;
    observationId: number;
};

const getErrorMessage = (error: unknown, fallbackMessage: string): string => {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallbackMessage;
};

const isAccessDeniedError = (message: string): boolean => {
    return /access denied|forbidden|\b403\b/i.test(message);
};

const ViewObservations: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { addNotification } = useNotifications();
    const serviceRequest = location.state?.serviceRequest;
    const initialTabFromState = (location.state as { initialTab?: 'edit' | 'view' } | null)?.initialTab;
    const [activeSubTab, setActiveSubTab] = useState<'edit' | 'view'>(
        initialTabFromState === 'edit' ? 'edit' : 'view'
    );

    const [observations, setObservations] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [encounter, setEncounter] = useState<Encounter | null>(null);
    const [isActivityOpen, setIsActivityOpen] = useState(false);
    const [reportType, setReportType] = useState<'regular' | 'smart'>('regular');
    const [organizationBranding, setOrganizationBranding] = useState<Organization | null>(null);
    const [isBrandingLoading, setIsBrandingLoading] = useState(false);
    const [reportApprovalStatus, setReportApprovalStatus] = useState<ReportApprovalStatus | null>(null);
    const [isApprovalChecking, setIsApprovalChecking] = useState(false);
    const [isSubmittingForVerification, setIsSubmittingForVerification] = useState(false);
    const [isApprovingAsDoctor, setIsApprovingAsDoctor] = useState(false);
    const [historicalObservationSeries, setHistoricalObservationSeries] = useState<Record<string, NumericHistoryPoint[]>>({});
    const [doctorUsers, setDoctorUsers] = useState<User[]>([]);
    const [selectedApprovingPractitionerId, setSelectedApprovingPractitionerId] = useState<string>('');
    const encounterErrorNotifiedRef = useRef(false);
    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
    const [isPatientInfoCollapsed, setIsPatientInfoCollapsed] = useState(false);
    const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
    const [printReportBlob, setPrintReportBlob] = useState<Blob | null>(null);
    const [printReportTitle, setPrintReportTitle] = useState('Diagnostic Report');
    const [remarkPresets, setRemarkPresets] = useState<OrganizationRemarkPreset[]>([]);
    const [panelRemarksByTestId, setPanelRemarksByTestId] = useState<Record<number, ServiceRequestTestRemark>>({});

    const toggleGroupCollapse = (groupName: string) => {
        setCollapsedGroups(prev => ({
            ...prev,
            [groupName]: !prev[groupName]
        }));
    };

    const expandAllGroups = () => {
        setCollapsedGroups({});
    };

    const collapseAllGroups = () => {
        const allCollapsed: Record<string, boolean> = {};
        groupedObservations.forEach(([name]) => {
            allCollapsed[name] = true;
        });
        setCollapsedGroups(allCollapsed);
    };

    const currentRoles: string[] = (() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) return [] as string[];
        try {
            const parsed = JSON.parse(storedUser);
            return Array.isArray(parsed?.roles) ? parsed.roles.map((role: unknown) => String(role)) : [];
        } catch {
            return [] as string[];
        }
    })();

    const hasRole = (role: string) => {
        const normalizedTarget = role.toUpperCase();
        return currentRoles.some((currentRole) => String(currentRole || '').toUpperCase().replace(/^ROLE_/, '') === normalizedTarget);
    };

    const canSendForVerification = hasRole('ADMIN') || hasRole('TECHNICIAN');
    const isAdminUser = hasRole('ADMIN');
    const canApproveAsDoctor = isAdminUser || hasRole('PATHOLOGIST') || hasRole('DOCTOR');
    const isDoctorReviewRole = hasRole('PATHOLOGIST') || hasRole('DOCTOR');
    const isReportDownloadReady = Boolean(reportApprovalStatus?.reportStorageReference) || Boolean(reportApprovalStatus?.reportPdfPath);

    const subMenuItems: SubMenuItem[] = [
        {
            id: 'edit',
            label: 'Edit Observation',
            icon: FileEdit,
            description: 'Enter or edit test results and notes',
        },
        {
            id: 'view',
            label: 'View Observation',
            icon: Eye,
            description: 'Review results, approve, and print report',
        },
    ];

    const handleBackToWorklist = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/entry-verify');
        }
    };

    const handleSubTabSelect = (tabId: string) => {
        const nextTab = tabId === 'edit' ? 'edit' : 'view';
        setActiveSubTab(nextTab);
        if (nextTab === 'view') {
            loadObservations();
            refreshReportApprovalStatus(true);
        }
    };

    useEffect(() => {
        getRemarkPresets(true)
            .then(setRemarkPresets)
            .catch(() => setRemarkPresets([]));
    }, []);

    useEffect(() => {
        if (!serviceRequest?.id) return;
        getServiceRequestTestRemarks(serviceRequest.id)
            .then((list) => {
                const map: Record<number, ServiceRequestTestRemark> = {};
                list.forEach((r) => {
                    map[r.testId] = r;
                });
                setPanelRemarksByTestId(map);
            })
            .catch(() => setPanelRemarksByTestId({}));
    }, [serviceRequest?.id]);

    const handleSavePanelRemark = async (testId: number, remarkText: string) => {
        if (!serviceRequest?.id) return;
        const saved = await upsertServiceRequestTestRemark(serviceRequest.id, testId, remarkText);
        setPanelRemarksByTestId((prev) => {
            const next = { ...prev };
            if (saved) {
                next[testId] = saved;
            } else {
                delete next[testId];
            }
            return next;
        });
        addNotification({
            type: 'success',
            title: 'Remark Updated',
            message: saved ? 'Pathologist / lab remark saved for report.' : 'Panel remark cleared.',
        });
    };

    useEffect(() => {
        const loadDoctorUsers = async () => {
            if (!isAdminUser) {
                setDoctorUsers([]);
                setSelectedApprovingPractitionerId('');
                return;
            }

            const organizationId = localStorage.getItem('organizationId');
            if (!organizationId) {
                return;
            }

            try {
                const users = await getUsersByOrganization(organizationId);
                const filteredDoctors = users.filter((user) => {
                    const roles = Array.isArray(user.roles) ? user.roles : [];
                    return roles.some((role) => ['PATHOLOGIST', 'DOCTOR'].includes(String(role).toUpperCase().replace(/^ROLE_/, '')));
                });
                setDoctorUsers(filteredDoctors);

                setSelectedApprovingPractitionerId((previousValue) => {
                    if (previousValue && filteredDoctors.some((doctor) => String(doctor.practitionerId ?? doctor.id) === previousValue)) {
                        return previousValue;
                    }
                    const firstDoctor = filteredDoctors[0];
                    return firstDoctor ? String(firstDoctor.practitionerId ?? firstDoctor.id) : '';
                });
            } catch (error) {
                console.error('Failed to load doctor users for approval dropdown', error);
                setDoctorUsers([]);
            }
        };

        loadDoctorUsers();
    }, [isAdminUser]);

    const groupedObservations = useMemo(() => {
        const grouped = observations.reduce((acc, obs, index) => {
            const testName = obs?.testName || 'Other Tests';
            if (!acc[testName]) {
                acc[testName] = [];
            }
            acc[testName].push({ obs, index });
            return acc;
        }, {} as Record<string, Array<{ obs: any; index: number }>>);

        return Object.entries(grouped) as Array<[string, Array<{ obs: any; index: number }>]>;
    }, [observations]);

    const resolveOrganizationId = (): string | null => {
        const orgId = localStorage.getItem('organizationId');
        if (orgId && /^\d+$/.test(orgId)) {
            return orgId;
        }

        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                const parsedUser = JSON.parse(storedUser);
                const fallbackOrgId = String(parsedUser?.organizationId ?? '').trim();
                if (/^\d+$/.test(fallbackOrgId)) {
                    return fallbackOrgId;
                }
            } catch (error) {
                console.error('Failed to parse stored user for organization ID', error);
            }
        }

        return null;
    };

    const loadOrganizationBranding = async (): Promise<Organization | null> => {
        const orgId = resolveOrganizationId();
        if (!orgId) {
            return null;
        }

        try {
            setIsBrandingLoading(true);
            const org = await getOrganizationById(orgId);
            setOrganizationBranding(org);
            return org;
        } catch (error) {
            console.error('Failed to fetch organization branding', error);
            return null;
        } finally {
            setIsBrandingLoading(false);
        }
    };

    const loadObservations = async () => {
        if (!serviceRequest || !serviceRequest.id) {
            return;
        }

        setObservations([]); // Clear existing to prevent flicker
        setIsLoading(true);
        try {
            const [fetchedObservations, historicalSeries] = await Promise.all([
                getObservationsForServiceRequest(serviceRequest.id.toString()),
                getHistoricalObservationSeriesForServiceRequest(serviceRequest.id.toString(), 6).catch(() => ({} as Record<string, NumericHistoryPoint[]>)),
            ]);

            const historyMap = new Map<string, NumericHistoryPoint[]>();
            Object.entries(historicalSeries || {}).forEach(([rawKey, rawPoints]) => {
                const normalizedKey = String(rawKey || '').trim();
                if (!normalizedKey) return;

                const points = (Array.isArray(rawPoints) ? rawPoints : [])
                    .filter((point) => Number.isFinite(Number(point?.value)) && !!point?.effectiveDateTime)
                    .map((point) => ({
                        value: Number(point.value),
                        effectiveDateTime: String(point.effectiveDateTime),
                        observationId: Number(point.observationId || 0),
                    }));

                historyMap.set(normalizedKey, points);
            });

            const normalizedHistory = Array.from(historyMap.entries()).reduce((acc, [key, points]) => {
                const orderedPoints = [...points].sort((a, b) => {
                    const timeDelta = new Date(a.effectiveDateTime).getTime() - new Date(b.effectiveDateTime).getTime();
                    if (timeDelta !== 0) {
                        return timeDelta;
                    }
                    return a.observationId - b.observationId;
                });

                const uniquePoints: NumericHistoryPoint[] = [];
                orderedPoints.forEach((point) => {
                    const last = uniquePoints[uniquePoints.length - 1];
                    if (!last || last.effectiveDateTime !== point.effectiveDateTime || last.value !== point.value) {
                        uniquePoints.push(point);
                    }
                });

                acc[key] = uniquePoints;
                return acc;
            }, {} as Record<string, NumericHistoryPoint[]>);

            setHistoricalObservationSeries(normalizedHistory);

            const dedupedMap = new Map<string, any>();
            fetchedObservations.forEach((obs: any) => {
                const compositeKey = getObservationCompositeKey(obs);
                if (!dedupedMap.has(compositeKey)) {
                    dedupedMap.set(compositeKey, obs);
                } else {
                    const current = dedupedMap.get(compositeKey);
                    dedupedMap.set(compositeKey, pickLatestObservation(current, obs));
                }
            });

            const formattedObservations = Array.from(dedupedMap.values()).map((obs: any) => ({
                ...obs,
                resultType: inferResultType(obs),
                isEditing: false,
            }));

            setObservations(formattedObservations);
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Failed to Fetch Observations',
                message: 'Could not load observations for this service request.',
                persist: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadObservations();
    }, [serviceRequest, addNotification]);

    useEffect(() => {
        const fetchEncounterDetails = async () => {
            if (serviceRequest && serviceRequest.encounterId) {
                setEncounter(null); // Clear existing
                try {
                    const enc = await getEncounterById(serviceRequest.encounterId.toString());
                    setEncounter(enc);
                    encounterErrorNotifiedRef.current = false;
                } catch (error) {
                    console.error("Failed to fetch encounter details", error);
                    const message = getErrorMessage(error, 'Could not load encounter details for printing.');
                    const uiMessage = isAccessDeniedError(message)
                        ? 'Encounter details access is restricted for this login. You can still review/approve observations, but printing is disabled until encounter access is granted.'
                        : message;

                    if (!encounterErrorNotifiedRef.current) {
                        encounterErrorNotifiedRef.current = true;
                        addNotification({
                            type: 'error',
                            title: 'Failed to Fetch Encounter Details',
                            message: uiMessage,
                            persist: true,
                        });
                    }

                    setEncounter(null);
                }
            }
        };
        fetchEncounterDetails();
    }, [serviceRequest, addNotification]);

    useEffect(() => {
        loadOrganizationBranding();
    }, []);

    const refreshReportApprovalStatus = async (silent: boolean = false): Promise<ReportApprovalStatus | null> => {
        if (!serviceRequest?.id) {
            return null;
        }

        if (!silent) {
            setIsApprovalChecking(true);
        }

        try {
            const status = await getReportApprovalStatus(String(serviceRequest.id));
            setReportApprovalStatus(status);
            return status;
        } catch (error) {
            if (!silent) {
                addNotification({
                    type: 'error',
                    title: 'Approval Status Unavailable',
                    message: error instanceof Error ? error.message : 'Could not fetch doctor approval status.',
                    persist: true,
                });
            }
            return null;
        } finally {
            if (!silent) {
                setIsApprovalChecking(false);
            }
        }
    };

    useEffect(() => {
        if (serviceRequest?.id) {
            refreshReportApprovalStatus(true);
        }
    }, [serviceRequest?.id]);

    const ensureApprovalReady = async (): Promise<ReportApprovalStatus | null> => {
        if (!serviceRequest?.id) {
            addNotification({
                type: 'error',
                title: 'Service Request Missing',
                message: 'Unable to verify report approval status.',
                persist: true,
            });
            return null;
        }

        try {
            setIsApprovalChecking(true);
            const latestStatus = await getReportApprovalStatus(String(serviceRequest.id));
            setReportApprovalStatus(latestStatus);

            if (!latestStatus.ready) {
                addNotification({
                    type: 'error',
                    title: 'Report Not Approved',
                    message: latestStatus.message || 'Doctor verification and approval is required before report generation.',
                    persist: true,
                });
                return null;
            }

            return latestStatus;
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Approval Check Failed',
                message: error instanceof Error ? error.message : 'Could not validate doctor approval before report generation.',
                persist: true,
            });
            return null;
        } finally {
            setIsApprovalChecking(false);
        }
    };


    const handleValueChange = (index: number, value: string) => {
        const newObservations = [...observations];
        const target = newObservations[index];
        const resultType = target.resultType || inferResultType(target);

        if (resultType === 'numeric') {
            const parsed = value === '' ? null : Number(value);
            target.valueNumeric = Number.isFinite(parsed as number) ? parsed : null;
            target.valueString = null;
            target.valueCode = null;
        } else if (resultType === 'coded') {
            target.valueCode = value;
            target.valueString = null;
            target.valueNumeric = null;
        } else {
            target.valueString = value;
            target.valueNumeric = null;
            target.valueCode = null;
        }

        setObservations(newObservations);
    };

    const handleCommentsChange = (index: number, value: string) => {
        const newObservations = [...observations];
        newObservations[index].comments = value;
        setObservations(newObservations);
    };

    const toggleEditMode = (index: number) => {
        const newObservations = [...observations];
        newObservations[index].isEditing = !newObservations[index].isEditing;
        setObservations(newObservations);
    };

    const handlePrint = async (selectedReportType: 'regular' | 'smart', withHeader: boolean = true) => {
        if (observations.length === 0) {
            addNotification({
                type: 'info',
                title: 'No Data',
                message: 'No observations available to print.',
            });
            return;
        }

        if (!encounter) {
            addNotification({
                type: 'error',
                title: 'Printing Unavailable',
                message: 'Encounter details are unavailable for this request. Please refresh, reopen this request, or contact admin to grant encounter access.',
                persist: true,
            });
            return;
        }

        setReportType(selectedReportType);

        try {
            const approvalStatus = await ensureApprovalReady();
            if (!approvalStatus) {
                return;
            }

            if (withHeader) {
                const latestBranding = await loadOrganizationBranding();
                if (!latestBranding) {
                    addNotification({
                        type: 'error',
                        title: 'Branding Unavailable',
                        message: 'Could not load organization header/footer. Please try again in a moment.',
                        persist: true,
                    });
                    return;
                }
            }

            const pdfBlob = await downloadReport(String(serviceRequest.id), withHeader, selectedReportType);
            const title = `${selectedReportType === 'smart' ? 'Smart Report' : 'Regular Report'} - ${encounter?.patientName || serviceRequest.patientName || 'Patient'}`;
            setPrintReportBlob(pdfBlob);
            setPrintReportTitle(title);
            setIsPrintPreviewOpen(true);

            addNotification({
                type: 'success',
                title: 'Report Preview Ready',
                message: 'Toggle With Header / Pre-printed Pad inside the preview before printing.',
            });
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Report Generation Failed',
                message: error instanceof Error ? error.message : 'Unable to generate report PDF at the moment.',
                persist: true,
            });
        }
    };

    const handleTogglePreviewHeader = async (withHeader: boolean): Promise<Blob | null> => {
        if (!serviceRequest?.id) return null;
        try {
            if (withHeader) {
                await loadOrganizationBranding();
            }
            const pdfBlob = await downloadReport(String(serviceRequest.id), withHeader, reportType);
            setPrintReportBlob(pdfBlob);
            return pdfBlob;
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Header Update Failed',
                message: error instanceof Error ? error.message : 'Unable to regenerate report PDF.',
                persist: true,
            });
            return null;
        }
    };

    const handleSave = async (index: number) => {
        const observation = observations[index];
        setIsLoading(true);
        try {
            const observationData = {
                valueNumeric: observation.valueNumeric,
                valueString: observation.valueString,
                comments: observation.comments ?? '',
                valueCode: observation.valueCode,
                valueCodeSystem: observation.valueCodeSystem,
                interpretationCode: observation.interpretationCode,
                interpretationSystem: observation.interpretationSystem,
                effectiveDateTime: observation.effectiveDateTime,
            };
            await updateObservation(observation.id, observationData);

            addNotification({
                type: 'success',
                title: 'Observation Updated',
                message: `${observation.analyteName} for ${observation.testName} updated successfully.`,
                persist: false,
            });
            await refreshReportApprovalStatus(true);
            toggleEditMode(index);
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Update Failed',
                message: 'Failed to update observation.',
                persist: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const getObservationNumericIds = (): number[] => getObservationIds(observations);

    const handleSendForDoctorVerification = async () => {
        const observationIds = getObservationNumericIds();
        if (observationIds.length === 0) {
            addNotification({
                type: 'info',
                title: 'No Observations',
                message: 'No observations found to send for verification.',
            });
            return;
        }

        try {
            setIsSubmittingForVerification(true);
            await sendObservationsForVerification(observationIds);
            await loadObservations();
            await refreshReportApprovalStatus(true);
            addNotification({
                type: 'success',
                title: 'Sent for Verification',
                message: 'Observations sent to doctor/pathologist for verification.',
            });
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Verification Submission Failed',
                message: error instanceof Error ? error.message : 'Could not send observations for doctor verification.',
                persist: true,
            });
        } finally {
            setIsSubmittingForVerification(false);
        }
    };

    const handleDoctorApprove = async () => {
        const observationIds = getObservationNumericIds();
        if (observationIds.length === 0) {
            addNotification({
                type: 'info',
                title: 'No Observations',
                message: 'No observations found to approve.',
            });
            return;
        }

        const approvingPractitionerId = isAdminUser
            ? Number(selectedApprovingPractitionerId)
            : undefined;

        if (isAdminUser && (!Number.isFinite(approvingPractitionerId) || !approvingPractitionerId)) {
            addNotification({
                type: 'info',
                title: 'Select Doctor',
                message: 'Please choose a doctor before approving as admin.',
            });
            return;
        }

        try {
            setIsApprovingAsDoctor(true);
            await approveObservations({
                observationIds,
                approvingPractitionerId: approvingPractitionerId || undefined,
            });
            await loadObservations();
            await refreshReportApprovalStatus(true);
            addNotification({
                type: 'success',
                title: 'Approved by Doctor',
                message: 'Observations finalized successfully. Result editing is now locked.',
            });
        } catch (error) {
            const errorMessage = getErrorMessage(error, 'Could not approve observations.');
            const latestStatus = await refreshReportApprovalStatus(true);

            if (latestStatus?.ready) {
                await loadObservations();
                addNotification({
                    type: 'info',
                    title: 'Approval Saved with Warning',
                    message: 'Doctor approval is saved, but a post-processing step failed. You can retry print/report generation shortly.',
                    persist: true,
                });
                return;
            }

            addNotification({
                type: 'error',
                title: 'Doctor Approval Failed',
                message: errorMessage,
                persist: true,
            });
        } finally {
            setIsApprovingAsDoctor(false);
        }
    };

    if (!serviceRequest) {
        return (
            <div className="w-full max-w-full space-y-6">
                <div className="bg-white p-8 rounded-xl shadow-lg max-w-2xl mx-auto text-center">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">No Service Request Found</h2>
                    <p className="text-gray-600">Please go back and select a service request to view observations.</p>
                    <button
                        onClick={() => navigate('/patient-list')}
                        className="mt-4 px-8 py-3 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg"
                    >
                        Go to Patient List
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-full space-y-6">
            <div className="flex flex-col lg:flex-row gap-5 items-start">
                <CollapsibleSubMenu
                    title="Observations"
                    items={subMenuItems}
                    activeId={activeSubTab}
                    onSelect={handleSubTabSelect}
                    onBack={handleBackToWorklist}
                    backLabel="Back"
                    storageKey="lims_observations_submenu_collapsed"
                />

                <div className="flex-1 min-w-0 w-full bg-white p-6 sm:p-8 rounded-xl shadow-lg border border-cyan-100">
                    {/* Collapsible Patient Header */}
                    <div className="bg-gradient-to-r from-slate-50 to-cyan-50/40 border border-slate-200 rounded-xl p-4 mb-6 transition-all">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-600 to-teal-600 flex items-center justify-center text-white font-bold text-base shadow-sm">
                                    {(serviceRequest.patientName || 'P')[0]?.toUpperCase()}
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                        {serviceRequest.patientName}
                                        {encounter?.gender && (
                                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800">
                                                {encounter.gender}{encounter?.age ? `, ${encounter.age}y` : ''}
                                            </span>
                                        )}
                                    </h2>
                                    <p className="text-xs text-gray-500 font-mono">
                                        MRN: <span className="font-semibold text-gray-700">{encounter?.mrnId || serviceRequest.patientMrn || '-'}</span> | Order: <span className="font-semibold text-gray-700">{serviceRequest.localOrderValue || serviceRequest.id}</span>
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsActivityOpen(true)}
                                    className="text-xs text-slate-700 hover:text-cyan-800 font-medium flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-2xs hover:bg-gray-50 transition-all cursor-pointer"
                                    title="View Order Activity Timeline"
                                >
                                    <History className="w-3.5 h-3.5 text-cyan-600" />
                                    <span>Activity</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsPatientInfoCollapsed(!isPatientInfoCollapsed)}
                                    className="text-xs text-cyan-700 hover:text-cyan-900 font-medium flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-2xs hover:bg-gray-50 transition-all cursor-pointer"
                                >
                                    <span>{isPatientInfoCollapsed ? 'Show Demographics' : 'Hide Demographics'}</span>
                                    {isPatientInfoCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>

                        {!isPatientInfoCollapsed && encounter && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-3 border-t border-slate-200/80 text-xs">
                                <div>
                                    <span className="text-gray-500 block">Encounter / Visit:</span>
                                    <span className="font-semibold text-gray-800 font-mono tabular-nums">{encounter.localEncounterValue || encounter.id}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 block">Visit Date:</span>
                                    <span className="font-semibold text-gray-800 font-mono tabular-nums">{encounter.createdDate ? new Date(encounter.createdDate).toLocaleDateString() : '-'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 block">Status:</span>
                                    <span className="font-semibold text-cyan-700">{encounter.status}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 block">Organization:</span>
                                    <span className="font-semibold text-gray-800">{organizationBranding?.name || encounter.organizationName || 'Default Lab'}</span>
                                </div>
                            </div>
                        )}
                    </div>
                    {encounter && (
                        <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 shadow-2xs">
                            <WorkflowStepper
                                status={
                                    reportApprovalStatus?.ready ? 'APPROVED' : (encounter?.status || 'IN_PROGRESS')
                                }
                                hasTests={true}
                                theme="light"
                            />
                        </div>
                    )}
                    {activeSubTab === 'edit' ? (
                        <EditObservationsPanel
                            serviceRequest={serviceRequest}
                            isDoctorReviewRole={isDoctorReviewRole}
                            onBack={handleBackToWorklist}
                            onSavedAndSubmitted={() => handleSubTabSelect('view')}
                            onSwitchToView={() => handleSubTabSelect('view')}
                        />
                    ) : (
                        <>
                            <ObservationPanelList
                                groupedObservations={groupedObservations}
                                collapsedGroups={collapsedGroups}
                                isLoading={isLoading}
                                isReportLocked={Boolean(reportApprovalStatus?.ready)}
                                onToggleGroupCollapse={toggleGroupCollapse}
                                onExpandAll={expandAllGroups}
                                onCollapseAll={collapseAllGroups}
                                onValueChange={handleValueChange}
                                onCommentsChange={handleCommentsChange}
                                onSave={handleSave}
                                onToggleEditMode={toggleEditMode}
                                remarkPresets={remarkPresets}
                                panelRemarksByTestId={panelRemarksByTestId}
                                onSavePanelRemark={handleSavePanelRemark}
                            />
                            <ReportApprovalBar
                                reportApprovalStatus={reportApprovalStatus}
                                isApprovalChecking={isApprovalChecking}
                                isSubmittingForVerification={isSubmittingForVerification}
                                isApprovingAsDoctor={isApprovingAsDoctor}
                                isBrandingLoading={isBrandingLoading}
                                canSendForVerification={canSendForVerification}
                                canApproveAsDoctor={canApproveAsDoctor}
                                isAdminUser={isAdminUser}
                                observationsCount={observations.length}
                                doctorUsers={doctorUsers}
                                selectedApprovingPractitionerId={selectedApprovingPractitionerId}
                                encounter={encounter}
                                onChangeDoctorId={setSelectedApprovingPractitionerId}
                                onRefreshStatus={() => refreshReportApprovalStatus(false)}
                                onSendForVerification={handleSendForDoctorVerification}
                                onDoctorApprove={handleDoctorApprove}
                                onBack={handleBackToWorklist}
                                onPrint={(type) => handlePrint(type, true)}
                            />
                        </>
                    )}
                </div>
            </div>

            <UnifiedPrintModal
                isOpen={isPrintPreviewOpen}
                onClose={() => {
                    setIsPrintPreviewOpen(false);
                    setPrintReportBlob(null);
                }}
                printType="report"
                reportBlob={printReportBlob}
                reportTitle={printReportTitle}
                reportFileName={buildReportDownloadName(
                    organizationBranding?.organizationName,
                    encounter?.patientName || serviceRequest?.patientName,
                    encounter?.mrnId || serviceRequest?.patientMrn || String(serviceRequest?.id || ''),
                    reportType
                )}
                onToggleReportHeader={handleTogglePreviewHeader}
                defaultIncludeHeader={true}
            />
            <ActivityTimelineModal
                isOpen={isActivityOpen}
                onClose={() => setIsActivityOpen(false)}
                entityType="ServiceRequest"
                entityId={serviceRequest.id}
                title={`Order ${serviceRequest.localOrderValue || serviceRequest.id} Activity`}
            />
        </div>
    );
};

export default ViewObservations;


