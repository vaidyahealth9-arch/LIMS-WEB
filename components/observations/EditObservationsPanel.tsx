import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ServiceRequest, GroupedAnalyte, ResultEntry } from '../../types';
import {
    approveObservations,
    getObservationsForServiceRequest,
    getServiceRequestAnalytes,
    saveObservationsBatch,
    sendObservationsForVerification,
    updateEncounterWorkflowStatus,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { getCodedOptionsForObservation, getObservationIds } from '../../utils/observationHelpers';

interface EditObservationsPanelProps {
    serviceRequest: ServiceRequest;
    isDoctorReviewRole: boolean;
    onBack: () => void;
    onSavedAndSubmitted?: () => void;
    onSwitchToView?: () => void;
}

const getCodedOptionsForResult = (result: ResultEntry): string[] =>
    getCodedOptionsForObservation(result.observedValue, { testName: result.testName, id: result.id }, true);

const buildObsMap = (observations: any[]): Record<number, any> => {
    const obsMap: Record<number, any> = {};
    observations.forEach((obs) => {
        const match = String(obs.analyteId).match(/(\d+)$/);
        if (match) {
            obsMap[Number(match[1])] = obs;
        }
    });
    return obsMap;
};

/**
 * Modular panel for entering and editing test analyte results for a ServiceRequest.
 */
export const EditObservationsPanel: React.FC<EditObservationsPanelProps> = ({
    serviceRequest,
    isDoctorReviewRole,
    onBack,
    onSavedAndSubmitted,
    onSwitchToView,
}) => {
    const { addNotification } = useNotifications();
    const [analytes, setAnalytes] = useState<GroupedAnalyte[]>([]);
    const [results, setResults] = useState<Record<string, ResultEntry>>({});
    const [isLoadingAnalytes, setIsLoadingAnalytes] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isSavingDraft, setIsSavingDraft] = useState(false);
    const [isApproving, setIsApproving] = useState(false);
    const [collapsedTestGroups, setCollapsedTestGroups] = useState<Record<string, boolean>>({});

    useEffect(() => {
        let cancelled = false;
        const fetchAnalytes = async () => {
            setIsLoadingAnalytes(true);
            try {
                const [fetchedAnalytes, existingObservations] = await Promise.all([
                    getServiceRequestAnalytes(serviceRequest.id),
                    getObservationsForServiceRequest(serviceRequest.id.toString()),
                ]);
                if (cancelled) return;
                setAnalytes(fetchedAnalytes);
                const obsMap = buildObsMap(existingObservations);

                const initialResults: Record<string, ResultEntry> = {};
                fetchedAnalytes.forEach((group) => {
                    group.analytes.forEach((analyte) => {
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
                if (!cancelled) {
                    setAnalytes([]);
                    setResults({});
                }
            } finally {
                if (!cancelled) setIsLoadingAnalytes(false);
            }
        };

        fetchAnalytes();
        return () => {
            cancelled = true;
        };
    }, [serviceRequest.id]);

    const toggleTestGroup = (testId: string | number) => {
        setCollapsedTestGroups((prev) => ({
            ...prev,
            [String(testId)]: !prev[String(testId)],
        }));
    };

    const expandAllTestGroups = () => setCollapsedTestGroups({});

    const collapseAllTestGroups = () => {
        const collapsed: Record<string, boolean> = {};
        analytes.forEach((group) => {
            collapsed[String(group.testId)] = true;
        });
        setCollapsedTestGroups(collapsed);
    };

    const handleResultChange = (id: string, field: string, value: string) => {
        setResults((prev) => ({
            ...prev,
            [id]: { ...prev[id], [field]: value },
        }));
    };

    const saveObservations = async () => {
        const items = (Object.values(results) as ResultEntry[])
            .filter((result) => String(result.observedValue || '').trim().length > 0)
            .map((result) => {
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
                    value = { valueCode: trimmedValue, valueCodeSystem: 'http://lims.com/codesystem/local' };
                } else {
                    value = { valueString: trimmedValue };
                }

                const item: {
                    observationId?: number;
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

                if (result.existingObservationId) {
                    item.observationId = result.existingObservationId;
                }
                if (typeof result.specimenId === 'number' && Number.isInteger(result.specimenId) && result.specimenId > 0) {
                    item.specimenId = result.specimenId;
                }
                return item;
            });

        if (items.length === 0) return;
        await saveObservationsBatch(serviceRequest.id, items);
    };

    const handleSaveDraft = async () => {
        const hasAnyValue = Object.values(results).some(
            (r) => r.observedValue !== undefined && r.observedValue !== null && String(r.observedValue).trim() !== ''
        );
        if (!hasAnyValue) {
            addNotification({ type: 'info', title: 'Empty Entry', message: 'Please enter at least one observation value before saving a draft.' });
            return;
        }
        setIsSavingDraft(true);
        try {
            await saveObservations();
            const latestObservations = await getObservationsForServiceRequest(serviceRequest.id.toString());
            const obsMap = buildObsMap(latestObservations);
            setResults((prev) => {
                const next = { ...prev };
                Object.keys(next).forEach((key) => {
                    const existingObs = obsMap[next[key].analyteId];
                    if (existingObs?.id) {
                        next[key] = { ...next[key], existingObservationId: existingObs.id };
                    }
                });
                return next;
            });
            addNotification({ type: 'success', title: 'Draft Saved', message: 'Observation draft saved successfully.' });
        } catch (error: any) {
            addNotification({ type: 'error', title: 'Draft Save Failed', message: error?.message || 'Could not save draft.', persist: true });
        } finally {
            setIsSavingDraft(false);
        }
    };

    const handleSaveAndRequestVerification = async () => {
        setIsSaving(true);
        try {
            await saveObservations();
            const latestObservations = await getObservationsForServiceRequest(serviceRequest.id.toString());
            const observationIds = getObservationIds(latestObservations);
            if (observationIds.length === 0) {
                throw new Error('No observations found to send for verification.');
            }
            await sendObservationsForVerification(observationIds);
            await updateEncounterWorkflowStatus(serviceRequest.encounterId.toString(), 'PENDING_VERIFICATION');
            addNotification({ type: 'success', title: 'Sent for Verification', message: 'Observations saved and sent for verification successfully.' });
            onSavedAndSubmitted?.();
        } catch (error: any) {
            addNotification({ type: 'error', title: 'Submission Failed', message: error?.message || 'Failed to save observations.', persist: true });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDoctorApprove = async () => {
        setIsApproving(true);
        try {
            await saveObservations();
            const latestObservations = await getObservationsForServiceRequest(serviceRequest.id.toString());
            const observationIds = getObservationIds(latestObservations);
            if (observationIds.length === 0) {
                throw new Error('No observations found to approve.');
            }
            await approveObservations(observationIds);
            addNotification({ type: 'success', title: 'Approved & Finalized', message: 'Results approved and finalized successfully.' });
            onSavedAndSubmitted?.();
        } catch (error: any) {
            addNotification({ type: 'error', title: 'Approval Failed', message: error?.message || 'Failed to approve observations.', persist: true });
        } finally {
            setIsApproving(false);
        }
    };

    const handlePreviewAndPrint = async () => {
        setIsSaving(true);
        try {
            await saveObservations();
            onSwitchToView?.();
        } catch (error: any) {
            addNotification({ type: 'error', title: 'Save Failed', message: error?.message || 'Failed to save observations.', persist: true });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoadingAnalytes) {
        return (
            <div className="py-12 text-center text-sm text-slate-500">
                Loading test panels and analytes...
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between flex-wrap gap-3 pb-3 mb-4 border-b border-gray-200">
                <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-bold text-gray-900">Test Data Entry &amp; Verification</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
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

            {analytes.map((group) => {
                const isCollapsed = Boolean(collapsedTestGroups[String(group.testId)]);
                const filledCount = group.analytes.filter((a) => Boolean(results[a.analyteId]?.observedValue)).length;

                return (
                    <div key={group.testId} className="mb-5 border border-gray-200 rounded-xl overflow-hidden shadow-xs bg-white">
                        <div
                            onClick={() => toggleTestGroup(group.testId)}
                            className="bg-gradient-to-r from-cyan-50 via-teal-50/50 to-white px-4 py-3 border-b border-gray-200 flex items-center justify-between hover:bg-cyan-100/50 transition-colors cursor-pointer select-none"
                        >
                            <div className="flex items-center gap-3">
                                <span className="w-1.5 h-6 bg-cyan-600 rounded-full" />
                                <h4 className="text-base font-bold text-cyan-950">{group.testName}</h4>
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-cyan-200 text-cyan-800 font-mono tabular-nums">
                                    {filledCount}/{group.analytes.length} Entered
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 font-medium">{isCollapsed ? 'Expand' : 'Collapse'}</span>
                                <button type="button" className="p-1 rounded-md text-gray-600" aria-label={isCollapsed ? 'Expand' : 'Collapse'}>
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
                                        {group.analytes.map((analyte) => {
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

            <div className="mt-8 bg-gray-50 border-t border-gray-200 p-6 rounded-b-lg flex flex-wrap justify-between items-center gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition-all cursor-pointer"
                >
                    Back to Worklist
                </button>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={handleSaveDraft}
                        disabled={isSaving || isSavingDraft || isApproving}
                        className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed text-slate-700 font-semibold rounded-lg shadow-xs transition-all cursor-pointer"
                    >
                        {isSavingDraft ? 'Saving Draft...' : 'Save as Draft'}
                    </button>
                    <button
                        type="button"
                        onClick={handlePreviewAndPrint}
                        disabled={isSaving || isSavingDraft || isApproving}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg shadow-md transition-all cursor-pointer"
                    >
                        Preview &amp; Print
                    </button>
                    {isDoctorReviewRole ? (
                        <button
                            type="button"
                            onClick={handleDoctorApprove}
                            disabled={isApproving || isSavingDraft}
                            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-md transition-all cursor-pointer"
                        >
                            {isApproving ? 'Approving...' : 'Approve & Finalize'}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleSaveAndRequestVerification}
                            disabled={isSaving || isSavingDraft}
                            className="px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-md transition-all cursor-pointer"
                        >
                            {isSaving ? 'Saving...' : 'Save & Request Verification'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EditObservationsPanel;
