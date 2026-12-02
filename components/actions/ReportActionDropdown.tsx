import React, { useState, useRef, useEffect } from 'react';
import { FileText, ChevronDown, Sparkles, Loader2 } from 'lucide-react';
import { downloadReport, getEncounterById } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { UnifiedPrintModal } from './UnifiedPrintModal';

export interface ReportActionDropdownProps {
    serviceRequestId?: string | number;
    encounter?: any;
    onViewInPrintModal?: (reportBlob: Blob, reportTitle: string) => void;
    size?: 'sm' | 'md';
    variant?: 'buttons' | 'dropdown';
    className?: string;
}

export const ReportActionDropdown: React.FC<ReportActionDropdownProps> = ({
    serviceRequestId,
    encounter,
    onViewInPrintModal,
    size = 'md',
    variant = 'buttons',
    className = '',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [loadingType, setLoadingType] = useState<'regular' | 'smart' | null>(null);
    const isLoading = loadingType !== null;
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
    const [previewTitle, setPreviewTitle] = useState('Diagnostic Report');
    const [activePrimaryId, setActivePrimaryId] = useState<number | null>(null);
    const [activeReportType, setActiveReportType] = useState<'regular' | 'smart'>('regular');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { addNotification } = useNotifications();

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const resolvePrimaryServiceRequestId = async (): Promise<number | null> => {
        let targetIds: number[] = [];
        if (serviceRequestId) {
            targetIds = [Number(serviceRequestId)];
        } else if (encounter) {
            if (Array.isArray(encounter.serviceRequestIds) && encounter.serviceRequestIds.length > 0) {
                targetIds = encounter.serviceRequestIds.map(Number);
            } else if (encounter.id) {
                const detailed = await getEncounterById(String(encounter.id));
                if (Array.isArray(detailed?.serviceRequestIds)) {
                    targetIds = detailed.serviceRequestIds.map(Number);
                }
            }
        }
        const uniqueIds = Array.from(new Set(targetIds.filter(Boolean)));
        return uniqueIds[0] || null;
    };

    const handleGenerateReport = async (reportType: 'regular' | 'smart') => {
        setIsOpen(false);
        setLoadingType(reportType);

        try {
            const primaryId = await resolvePrimaryServiceRequestId();
            if (!primaryId) {
                addNotification({
                    type: 'error',
                    title: 'No Service Request Found',
                    message: 'Cannot generate report: No service request linked to this encounter.',
                });
                return;
            }

            setActivePrimaryId(primaryId);
            setActiveReportType(reportType);

            const blob = await downloadReport(String(primaryId), true, reportType);
            const reportTitle = `${reportType === 'smart' ? 'Smart Report' : 'Regular Report'} - ${encounter?.patientName || `SR-${primaryId}`}`;

            if (onViewInPrintModal) {
                onViewInPrintModal(blob, reportTitle);
                return;
            }

            setPreviewBlob(blob);
            setPreviewTitle(reportTitle);
            setPreviewOpen(true);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Could not generate report PDF.';
            addNotification({
                type: 'error',
                title: 'Report Generation Failed',
                message: msg,
            });
            console.error('Report generation error:', error);
        } finally {
            setLoadingType(null);
        }
    };

    const handleToggleHeaderInModal = async (withHeader: boolean): Promise<Blob | null> => {
        if (!activePrimaryId) return null;
        try {
            const blob = await downloadReport(String(activePrimaryId), withHeader, activeReportType);
            setPreviewBlob(blob);
            return blob;
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'Header Update Failed',
                message: error instanceof Error ? error.message : 'Unable to regenerate report PDF.',
            });
            return null;
        }
    };

    return (
        <>
            {variant === 'buttons' ? (
                <div className={`grid grid-cols-2 gap-2 ${className}`}>
                    <button
                        type="button"
                        onClick={() => handleGenerateReport('regular')}
                        disabled={isLoading}
                        title="Open Regular Report print preview"
                        className={`flex items-center justify-center gap-1.5 font-semibold rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                            size === 'sm'
                                ? 'px-2.5 py-1.5 text-xs bg-white border-indigo-300 text-indigo-700 hover:bg-indigo-50'
                                : 'px-3 py-2.5 text-xs bg-white border-indigo-300 text-indigo-700 hover:bg-indigo-50 shadow-xs active:scale-[0.98]'
                        }`}
                    >
                        {loadingType === 'regular' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <FileText className="w-3.5 h-3.5" />
                        )}
                        <span>{loadingType === 'regular' ? 'Preparing...' : 'Regular Report'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleGenerateReport('smart')}
                        disabled={isLoading}
                        title="Open AI Smart Report print preview"
                        className={`flex items-center justify-center gap-1.5 font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-50 ${
                            size === 'sm'
                                ? 'px-2.5 py-1.5 text-xs bg-teal-600 text-white hover:bg-teal-700'
                                : 'px-3 py-2.5 text-xs bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-sm active:scale-[0.98]'
                        }`}
                    >
                        {loadingType === 'smart' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{loadingType === 'smart' ? 'Preparing...' : 'Smart Report'}</span>
                    </button>
                </div>
            ) : (
                <div className={`relative inline-block ${className}`} ref={dropdownRef}>
                    <button
                        type="button"
                        onClick={() => setIsOpen(!isOpen)}
                        disabled={isLoading}
                        className={`flex items-center gap-1.5 font-bold rounded-xl shadow-xs transition-all cursor-pointer ${
                            size === 'sm'
                                ? 'px-2.5 py-1.5 text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                                : 'px-3.5 py-2 text-xs bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-md active:scale-95'
                        } disabled:opacity-50`}
                    >
                        {isLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <FileText className="w-3.5 h-3.5" />
                        )}
                        <span>{isLoading ? 'Preparing...' : 'Report'}</span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Dropdown Menu: Regular vs Smart */}
                    {isOpen && (
                        <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100 text-left">
                            <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Open Print Preview
                            </div>
                            <button
                                type="button"
                                onClick={() => handleGenerateReport('regular')}
                                className="w-full px-3 py-2.5 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-900 flex items-center justify-between transition-colors cursor-pointer"
                            >
                                <span className="font-semibold flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                                    Regular Report
                                </span>
                                <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded">Preview</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleGenerateReport('smart')}
                                className="w-full px-3 py-2.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-900 flex items-center justify-between transition-colors cursor-pointer"
                            >
                                <span className="font-semibold flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                                    Smart Report
                                </span>
                                <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-1.5 py-0.5 rounded">AI</span>
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!onViewInPrintModal && (
                <UnifiedPrintModal
                    isOpen={previewOpen}
                    onClose={() => {
                        setPreviewOpen(false);
                        setPreviewBlob(null);
                    }}
                    printType="report"
                    reportBlob={previewBlob}
                    reportTitle={previewTitle}
                    onToggleReportHeader={handleToggleHeaderInModal}
                    defaultIncludeHeader={true}
                />
            )}
        </>
    );
};
