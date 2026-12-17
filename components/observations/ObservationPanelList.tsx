import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { OrganizationRemarkPreset, ServiceRequestTestRemark } from '../../services/api';
import { PanelRemarkEditor } from './PanelRemarkEditor';
import {
    getCodedOptionsForObservation,
    getObservationCompositeKey,
    getObservationDisplayValue,
    isUrinalysisObservation,
} from '../../utils/observationHelpers';

interface ObservationPanelListProps {
    groupedObservations: Array<[string, Array<{ obs: any; index: number }>]>;
    collapsedGroups: Record<string, boolean>;
    isLoading: boolean;
    isReportLocked: boolean;
    onToggleGroupCollapse: (groupName: string) => void;
    onExpandAll: () => void;
    onCollapseAll: () => void;
    onValueChange: (index: number, value: string) => void;
    onCommentsChange: (index: number, comments: string) => void;
    onSave: (index: number) => void;
    onToggleEditMode: (index: number) => void;
    remarkPresets?: OrganizationRemarkPreset[];
    panelRemarksByTestId?: Record<number, ServiceRequestTestRemark>;
    onSavePanelRemark?: (testId: number, remarkText: string) => Promise<void>;
}

export const ObservationPanelList: React.FC<ObservationPanelListProps> = ({
    groupedObservations,
    collapsedGroups,
    isLoading,
    isReportLocked,
    onToggleGroupCollapse,
    onExpandAll,
    onCollapseAll,
    onValueChange,
    onCommentsChange,
    onSave,
    onToggleEditMode,
    remarkPresets = [],
    panelRemarksByTestId = {},
    onSavePanelRemark,
}) => (
    <>
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-gray-200 mb-4">
            <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-bold text-gray-900">Clinical Test Panels</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
                    {groupedObservations.length} {groupedObservations.length === 1 ? 'Panel' : 'Panels'}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onExpandAll}
                    className="px-2.5 py-1 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-md border border-cyan-200 transition-colors"
                >
                    Expand All
                </button>
                <button
                    type="button"
                    onClick={onCollapseAll}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-300 transition-colors"
                >
                    Collapse All
                </button>
            </div>
        </div>

        <div className="space-y-4">
            {groupedObservations.map(([testName, testObservations]) => {
                const isCollapsed = Boolean(collapsedGroups[testName]);
                const filledCount = testObservations.filter((t) =>
                    Boolean(
                        (t.obs.valueNumeric !== null &&
                            t.obs.valueNumeric !== undefined &&
                            t.obs.valueNumeric !== '') ||
                            t.obs.valueString ||
                            t.obs.valueCode
                    )
                ).length;

                return (
                    <div key={testName} className="border border-gray-200 rounded-xl overflow-hidden shadow-xs transition-all bg-white">
                        <div
                            onClick={() => onToggleGroupCollapse(testName)}
                            className="bg-gradient-to-r from-cyan-50/80 via-teal-50/50 to-white px-4 py-3 border-b border-gray-200 flex items-center justify-between hover:bg-cyan-100/50 transition-colors cursor-pointer select-none"
                        >
                            <div className="flex items-center gap-3">
                                <span className="w-1.5 h-6 bg-cyan-600 rounded-full"></span>
                                <h4 className="text-base font-bold text-cyan-950">{testName}</h4>
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-cyan-200 text-cyan-800 font-mono tabular-nums">
                                    {filledCount}/{testObservations.length} Analytes
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 font-medium">
                                    {isCollapsed ? 'Expand panel' : 'Collapse panel'}
                                </span>
                                <button
                                    type="button"
                                    className="p-1 rounded-md hover:bg-gray-200/60 text-gray-600 transition-colors"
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
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Analyte</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Result</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Unit</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Reference Range</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Notes</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {testObservations.map(({ obs, index }) => {
                                            const isUrineCoded =
                                                String(obs?.resultType || '').toLowerCase() === 'coded' &&
                                                isUrinalysisObservation(obs);
                                            const codedOptions = isUrineCoded
                                                ? getCodedOptionsForObservation(obs?.valueCode, obs, false)
                                                : [];

                                            return (
                                                <tr
                                                    key={obs.id || `${getObservationCompositeKey(obs)}-${index}`}
                                                    className={obs.isEditing ? 'bg-cyan-50/40' : 'hover:bg-gray-50/80 transition-colors'}
                                                >
                                                    <td className="px-4 py-2.5 font-medium text-gray-800">{obs.analyteName || '-'}</td>
                                                    <td className="px-4 py-2.5 font-mono tabular-nums">
                                                        {obs.isEditing ? (
                                                            isUrineCoded ? (
                                                                <div className="flex flex-col gap-1">
                                                                    <input
                                                                        type="text"
                                                                        list={`urine-coded-options-${index}`}
                                                                        value={obs.valueCode ?? ''}
                                                                        onChange={(e) => onValueChange(index, e.target.value)}
                                                                        placeholder="Select or type value"
                                                                        className="w-40 px-2 py-1 border-2 border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-cyan-500"
                                                                    />
                                                                    <datalist id={`urine-coded-options-${index}`}>
                                                                        {codedOptions.map((option) => (
                                                                            <option key={option} value={option} />
                                                                        ))}
                                                                    </datalist>
                                                                    <p className="text-[11px] text-gray-500">
                                                                        Suggested values shown - you can also type a custom value.
                                                                    </p>
                                                                </div>
                                                            ) : (
                                                                <input
                                                                    type={obs.resultType === 'numeric' ? 'number' : 'text'}
                                                                    value={
                                                                        obs.resultType === 'numeric'
                                                                            ? obs.valueNumeric ?? ''
                                                                            : obs.valueString ?? obs.valueCode ?? ''
                                                                    }
                                                                    onChange={(e) => onValueChange(index, e.target.value)}
                                                                    step={obs.resultType === 'numeric' ? 'any' : undefined}
                                                                    className="w-40 px-2 py-1 border-2 border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-cyan-500"
                                                                />
                                                            )
                                                        ) : (
                                                            <span className="text-gray-800 font-semibold">
                                                                {getObservationDisplayValue(obs)}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-sm text-gray-700 font-mono">{obs.unit || '-'}</td>
                                                    <td className="px-4 py-2.5 text-sm text-gray-600 font-mono tabular-nums">
                                                        {obs.referenceRange || '-'}
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        {obs.isEditing ? (
                                                            <textarea
                                                                value={obs.comments || ''}
                                                                onChange={(e) => onCommentsChange(index, e.target.value)}
                                                                rows={2}
                                                                placeholder="Add comments..."
                                                                className="w-full min-w-[220px] px-2 py-1 border-2 border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-cyan-500 text-sm"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-700 italic">{obs.comments || '-'}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        {obs.isEditing ? (
                                                            <button
                                                                onClick={() => onSave(index)}
                                                                disabled={isLoading || isReportLocked}
                                                                className="px-3 py-1 bg-green-500 text-white text-sm font-semibold rounded-lg hover:bg-green-600 disabled:opacity-50"
                                                            >
                                                                {isLoading ? 'Saving...' : 'Save'}
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => onToggleEditMode(index)}
                                                                disabled={isReportLocked}
                                                                className="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:bg-gray-400"
                                                            >
                                                                {isReportLocked ? 'Locked' : 'Edit'}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {!isCollapsed && onSavePanelRemark && (() => {
                            const rawTestId = testObservations[0]?.obs?.testId ?? testObservations[0]?.obs?.parentTestId;
                            const numericTestId = rawTestId !== undefined && rawTestId !== null ? Number(rawTestId) : NaN;
                            if (!Number.isFinite(numericTestId)) return null;
                            const existing = panelRemarksByTestId[numericTestId];
                            return (
                                <PanelRemarkEditor
                                    testId={numericTestId}
                                    testName={testName}
                                    initialRemark={existing?.remarkText || ''}
                                    authorName={existing?.authorName}
                                    presets={remarkPresets}
                                    isLocked={isReportLocked}
                                    onSaveRemark={onSavePanelRemark}
                                />
                            );
                        })()}
                    </div>
                );
            })}
        </div>
    </>
);
