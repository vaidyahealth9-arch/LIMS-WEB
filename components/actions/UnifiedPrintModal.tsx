import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { Organization } from '../../types';
import { getBillById, getOrganizationById, recordClientAuditEvent } from '../../services/api';
import {
    BarcodePrintMode,
    ROLL_PRESET_SPECS,
    ThermalRollPreset,
} from './BarcodeLabelSheet';
import { printHtmlElementInIframe } from './print/printIframeHelper';
import { PrintWorkspaceCanvas } from './print/PrintWorkspaceCanvas';
import { PrintSettingsSidebar } from './print/PrintSettingsSidebar';

export type PrintType = 'bill' | 'barcode' | 'report' | 'banner';
export type BillPrintFormat = 'a4' | 'thermal';

export interface BarcodeItem {
    barcode: string;
    patientName: string;
    mrn: string;
    testName: string;
    specimenType?: string;
    specimenLabel?: string;
    date?: string;
}

export interface UnifiedPrintModalProps {
    isOpen: boolean;
    onClose: () => void;
    printType?: PrintType;
    bill?: any;
    organization?: Organization | null;
    barcodes?: BarcodeItem[];
    reportBlob?: Blob | null;
    reportUrl?: string;
    reportTitle?: string;
    reportFileName?: string;
    onToggleReportHeader?: (withHeader: boolean) => Promise<Blob | null | void> | void;
    defaultIncludeHeader?: boolean;
    defaultBillFormat?: BillPrintFormat;
    customContent?: React.ReactNode;
}

const resolveOrgTopMargin = (org?: Organization | null): number => {
    const margin = org?.reportHeaderMarginMm ?? (org as any)?.reportTopMargin;
    if (margin && margin > 0) return margin;
    if (org?.reportHeaderHeightMm && org.reportHeaderHeightMm > 0) return org.reportHeaderHeightMm;
    return 35;
};

const resolveOrgBottomMargin = (org?: Organization | null): number => {
    const margin = org?.reportFooterMarginMm ?? (org as any)?.reportBottomMargin;
    if (margin && margin > 0) return margin;
    if (org?.reportFooterHeightMm && org.reportFooterHeightMm > 0) return org.reportFooterHeightMm;
    return 25;
};

export const UnifiedPrintModal: React.FC<UnifiedPrintModalProps> = ({
    isOpen,
    onClose,
    printType = 'bill',
    bill,
    organization: initialOrg,
    barcodes = [],
    reportBlob,
    reportUrl: initialReportUrl,
    reportTitle = 'Diagnostic Report',
    reportFileName,
    onToggleReportHeader,
    defaultIncludeHeader = true,
    defaultBillFormat = 'a4',
    customContent,
}) => {
    const [billFormat, setBillFormat] = useState<BillPrintFormat>(defaultBillFormat);
    const [includeHeader, setIncludeHeader] = useState<boolean>(defaultIncludeHeader);
    const [organization, setOrganization] = useState<Organization | null>(initialOrg || null);
    const [reportUrl, setReportUrl] = useState<string | null>(initialReportUrl || null);
    const [isPrinting, setIsPrinting] = useState<boolean>(false);
    const [isReloadingReport, setIsReloadingReport] = useState<boolean>(false);
    const [zoom, setZoom] = useState<number>(100);
    const [barcodeMode, setBarcodeMode] = useState<BarcodePrintMode>('roll');
    const [rollPreset, setRollPreset] = useState<ThermalRollPreset>('50x25');
    const [startPosition, setStartPosition] = useState<number>(1);
    const [sheetMemoryNotice, setSheetMemoryNotice] = useState<string | null>(null);
    const [topClearanceMm, setTopClearanceMm] = useState<number>(resolveOrgTopMargin(initialOrg));
    const [bottomClearanceMm, setBottomClearanceMm] = useState<number>(resolveOrgBottomMargin(initialOrg));
    const [selectedBarcodeIndices, setSelectedBarcodeIndices] = useState<number[]>(() =>
        barcodes.map((_, idx) => idx)
    );
    const [resolvedBill, setResolvedBill] = useState<any>(bill);
    const reportIframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        setResolvedBill(bill);
        if (!isOpen || printType !== 'bill' || !bill) return;
        const billId = bill.billId || bill.id;
        if (billId && !Array.isArray(bill.payments)) {
            let cancelled = false;
            getBillById(String(billId))
                .then((fullBill) => {
                    if (!cancelled && fullBill) {
                        setResolvedBill(fullBill);
                    }
                })
                .catch((err) => {
                    console.error('Failed to load canonical bill details for print:', err);
                });
            return () => {
                cancelled = true;
            };
        }
    }, [isOpen, printType, bill]);

    useEffect(() => {
        if (!isOpen) return;
        setSelectedBarcodeIndices(barcodes.map((_, idx) => idx));
    }, [isOpen, barcodes]);

    useEffect(() => {
        if (!isOpen) return;
        setIncludeHeader(defaultIncludeHeader);
        if (printType === 'barcode') {
            try {
                const savedSlot = localStorage.getItem('lims_desmat48_last_slot');
                if (savedSlot) {
                    const lastSlot = parseInt(savedSlot, 10);
                    if (!isNaN(lastSlot) && lastSlot >= 1 && lastSlot < 48) {
                        const nextSlot = lastSlot + 1;
                        setStartPosition(nextSlot);
                        setSheetMemoryNotice(
                            `Last print ended at Slot #${lastSlot}. Pre-selected Slot #${nextSlot} (${48 - lastSlot} left).`
                        );
                    } else {
                        setStartPosition(1);
                        setSheetMemoryNotice(null);
                    }
                }
            } catch {
                // Ignore storage restrictions
            }
        }
    }, [isOpen, defaultIncludeHeader, printType]);

    useEffect(() => {
        if (!initialOrg && bill) {
            const orgId = bill.organizationId || localStorage.getItem('organizationId');
            if (orgId) {
                getOrganizationById(String(orgId))
                    .then((org) => {
                        setOrganization(org);
                        setTopClearanceMm(resolveOrgTopMargin(org));
                        setBottomClearanceMm(resolveOrgBottomMargin(org));
                    })
                    .catch(console.error);
            }
        } else if (initialOrg) {
            setOrganization(initialOrg);
            setTopClearanceMm(resolveOrgTopMargin(initialOrg));
            setBottomClearanceMm(resolveOrgBottomMargin(initialOrg));
        }
    }, [bill, initialOrg]);

    useEffect(() => {
        if (reportBlob) {
            const url = URL.createObjectURL(reportBlob);
            setReportUrl(`${url}#view=FitH`);
            return () => URL.revokeObjectURL(url);
        }
        if (initialReportUrl) {
            setReportUrl(initialReportUrl);
        }
    }, [reportBlob, initialReportUrl]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const activeBill = resolvedBill || bill;
    const invoiceNumber = activeBill?.invoiceNumber || (activeBill?.billId ? `INV-${activeBill.billId}` : `INV-${activeBill?.id || '0001'}`);
    const patientName = activeBill?.patientName || 'Walk-in Patient';
    const patientMrn = activeBill?.patientMrn || activeBill?.mrnId || activeBill?.patientVid || 'MRN-000';
    const netAmount = Number(activeBill?.netAmount || activeBill?.totalAmount || 0);
    const paidAmount = Number(activeBill?.paidAmount || 0);
    const dueAmount = Math.max(0, netAmount - paidAmount);
    const billStatus = activeBill?.status || (dueAmount <= 0 ? 'PAID' : paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

    const filteredBarcodes = barcodes.filter((_, idx) => selectedBarcodeIndices.includes(idx));

    const handleToggleBarcodeIndex = (idx: number) => {
        setSelectedBarcodeIndices((prev) =>
            prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
        );
    };

    const handleSelectOnlyBarcodeIndex = (idx: number) => {
        setSelectedBarcodeIndices([idx]);
    };

    const handleSelectAllBarcodes = () => {
        setSelectedBarcodeIndices(barcodes.map((_, idx) => idx));
    };

    const handleHeaderToggle = async (nextWithHeader: boolean) => {
        if (nextWithHeader === includeHeader) return;
        setIncludeHeader(nextWithHeader);
        if (printType === 'report' && onToggleReportHeader) {
            setIsReloadingReport(true);
            try {
                const updatedBlob = await onToggleReportHeader(nextWithHeader);
                if (updatedBlob instanceof Blob) {
                    setReportUrl(`${URL.createObjectURL(updatedBlob)}#view=FitH`);
                }
            } finally {
                setIsReloadingReport(false);
            }
        }
    };

    const logPrintEvent = (actionCode: string, summary: string, metadata?: Record<string, unknown>) => {
        const entityType =
            printType === 'bill' ? 'Bill' : printType === 'report' ? 'DiagnosticReport' : 'Specimen';
        const entityId =
            printType === 'bill'
                ? String(activeBill?.id || activeBill?.billId || invoiceNumber)
                : printType === 'barcode'
                  ? String(filteredBarcodes[0]?.barcode || 'BATCH')
                  : String(reportFileName || reportTitle);
        recordClientAuditEvent({
            module: printType === 'bill' ? 'BILLING' : printType === 'report' ? 'REPORT' : 'SPECIMEN',
            actionCode,
            summary,
            entityType,
            entityId,
            entityDisplay: printType === 'bill' ? invoiceNumber : reportTitle,
            severity: 'SENSITIVE',
            metadata,
        }).catch(() => {
            // Non-blocking audit telemetry for print/download
        });
    };

    const handleDownloadReport = () => {
        if (!reportUrl) return;
        const link = document.createElement('a');
        link.href = reportUrl;
        link.download = reportFileName || `${reportTitle.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        logPrintEvent('REPORT_DOWNLOADED', `Downloaded ${reportTitle}`, { includeHeader });
    };

    const handleTriggerPrint = () => {
        setIsPrinting(true);
        logPrintEvent(
            printType === 'bill' ? 'INVOICE_PRINTED' : printType === 'report' ? 'REPORT_PRINTED' : 'BARCODE_PRINTED',
            printType === 'bill'
                ? `Printed invoice ${invoiceNumber}`
                : printType === 'report'
                  ? `Printed ${reportTitle}`
                  : `Printed ${filteredBarcodes.length} specimen barcode(s)`,
            { printType, includeHeader, billFormat: printType === 'bill' ? billFormat : undefined }
        );

        if (printType === 'report' && reportUrl) {
            try {
                const iframeWin = reportIframeRef.current?.contentWindow;
                if (iframeWin) {
                    iframeWin.focus();
                    iframeWin.print();
                    setIsPrinting(false);
                    return;
                }
            } catch {
                // Fallback if cross-context print is blocked
            }
            const printWin = window.open(reportUrl, '_blank');
            printWin?.focus();
            setIsPrinting(false);
            return;
        }

        const printableElement = document.getElementById('unified-print-target');
        if (!printableElement) {
            setIsPrinting(false);
            window.print();
            return;
        }

        if (printType === 'barcode' && barcodeMode === 'desmat48') {
            const endSlot = Math.min(48, startPosition + filteredBarcodes.length - 1);
            try {
                if (endSlot >= 48) {
                    localStorage.removeItem('lims_desmat48_last_slot');
                } else {
                    localStorage.setItem('lims_desmat48_last_slot', String(endSlot));
                }
            } catch {
                // Ignore storage restrictions
            }
        }

        printHtmlElementInIframe({
            printableElement,
            printType,
            billFormat,
            includeHeader,
            invoiceNumber,
            barcodeMode,
            rollPreset,
            onFinish: () => setIsPrinting(false),
        });
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] overflow-hidden bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[98vw] 2xl:max-w-[1700px] h-[96vh] flex flex-col overflow-hidden">
                <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-cyan-600/30 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                            <Printer className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-white tracking-tight">
                                    {printType === 'bill' && `Tax Invoice & Bill Preview — ${invoiceNumber}`}
                                    {printType === 'barcode' && 'Specimen Barcode Labels'}
                                    {reportTitle && printType === 'report' && reportTitle}
                                </h3>
                                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                    {printType === 'bill'
                                        ? billFormat === 'thermal'
                                            ? '80mm POS Slip'
                                            : 'A4 Tax Invoice'
                                        : printType === 'barcode'
                                        ? barcodeMode === 'desmat48'
                                            ? 'Desmat 48 A4'
                                            : `${ROLL_PRESET_SPECS[rollPreset].label} Roll`
                                        : 'Clinical PDF'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-400">
                                {printType === 'bill' && `Patient: ${patientName} • MRN: ${patientMrn}`}
                                {printType === 'barcode' && `${barcodes.length} specimen labels queued`}
                                {printType === 'report' && 'Official validated clinical laboratory findings'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {printType !== 'report' && (
                            <div className="hidden sm:flex items-center bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs">
                                <button type="button" onClick={() => setZoom((p) => Math.max(70, p - 10))} className="p-1 hover:text-white text-slate-400 cursor-pointer" title="Zoom Out">
                                    <ZoomOut className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => setZoom(100)} className="px-2 py-0.5 text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer" title="Reset to 100%">
                                    {zoom}%
                                </button>
                                <button type="button" onClick={() => setZoom((p) => Math.min(150, p + 10))} className="p-1 hover:text-white text-slate-400 cursor-pointer" title="Zoom In">
                                    <ZoomIn className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer" title="Close Preview (Esc)">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                    <PrintWorkspaceCanvas
                        printType={printType}
                        zoom={zoom}
                        bill={activeBill}
                        organization={organization}
                        billFormat={billFormat}
                        includeHeader={includeHeader}
                        topClearanceMm={topClearanceMm}
                        bottomClearanceMm={bottomClearanceMm}
                        barcodes={filteredBarcodes}
                        barcodeMode={barcodeMode}
                        rollPreset={rollPreset}
                        startPosition={startPosition}
                        reportUrl={reportUrl}
                        reportTitle={reportTitle}
                        isReloadingReport={isReloadingReport}
                        reportIframeRef={reportIframeRef}
                        customContent={customContent}
                    />
                    <PrintSettingsSidebar
                        printType={printType}
                        bill={activeBill}
                        billStatus={billStatus}
                        billFormat={billFormat}
                        onChangeBillFormat={setBillFormat}
                        includeHeader={includeHeader}
                        onToggleHeader={handleHeaderToggle}
                        hasReportHeaderToggle={!!onToggleReportHeader}
                        isReloadingReport={isReloadingReport}
                        topClearanceMm={topClearanceMm}
                        bottomClearanceMm={bottomClearanceMm}
                        onChangeTopClearanceMm={setTopClearanceMm}
                        zoom={zoom}
                        onChangeZoom={setZoom}
                        barcodeMode={barcodeMode}
                        onChangeBarcodeMode={setBarcodeMode}
                        rollPreset={rollPreset}
                        onChangeRollPreset={setRollPreset}
                        startPosition={startPosition}
                        onChangeStartPosition={setStartPosition}
                        onResetSlot={() => {
                            setStartPosition(1);
                            setSheetMemoryNotice('Reset to fresh A4 sheet starting at Slot #1.');
                            try {
                                localStorage.removeItem('lims_desmat48_last_slot');
                            } catch {
                                // Ignore
                            }
                        }}
                        barcodeCount={filteredBarcodes.length}
                        sheetMemoryNotice={sheetMemoryNotice}
                        barcodes={barcodes}
                        selectedBarcodeIndices={selectedBarcodeIndices}
                        onToggleBarcodeIndex={handleToggleBarcodeIndex}
                        onSelectOnlyBarcodeIndex={handleSelectOnlyBarcodeIndex}
                        onSelectAllBarcodes={handleSelectAllBarcodes}
                        netAmount={netAmount}
                        paidAmount={paidAmount}
                        dueAmount={dueAmount}
                        isPrinting={isPrinting}
                        reportUrl={reportUrl}
                        onTriggerPrint={handleTriggerPrint}
                        onDownloadReport={handleDownloadReport}
                        onClose={onClose}
                    />
                </div>
            </div>
        </div>,
        document.body
    );
};
