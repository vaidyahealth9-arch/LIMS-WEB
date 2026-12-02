import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    Printer,
    FileText,
    Receipt,
    X,
    ZoomIn,
    ZoomOut,
    Sliders,
    Download,
    Loader2,
} from 'lucide-react';
import type { Organization } from '../../types';
import { getOrganizationById } from '../../services/api';
import { PrintableInvoice } from './PrintableInvoice';
import {
    BarcodeLabelSheet,
    BarcodePrintMode,
    ROLL_PRESET_SPECS,
    ThermalRollPreset,
} from './BarcodeLabelSheet';
import { BarcodePrintSettings } from './BarcodePrintSettings';

export type PrintType = 'bill' | 'barcode' | 'report';
export type BillPrintFormat = 'a4' | 'thermal';

export interface BarcodeItem {
    barcode: string;
    patientName: string;
    mrn: string;
    testName: string;
    specimenType?: string;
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
}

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
    const reportIframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        if (isOpen) {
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
        }
    }, [isOpen, defaultIncludeHeader, printType]);

    // Dynamic top clearance (mm) from Master Settings, with live adjustment
    const resolveOrgTopMargin = (org?: Organization | null): number => {
        const margin = org?.reportHeaderMarginMm ?? (org as any)?.reportTopMargin;
        if (margin && margin > 0) return margin;
        if (org?.reportHeaderHeightMm && org.reportHeaderHeightMm > 0) return org.reportHeaderHeightMm;
        return 35;
    };
    const [topClearanceMm, setTopClearanceMm] = useState<number>(resolveOrgTopMargin(initialOrg));

    // Fetch organization if missing
    useEffect(() => {
        if (!initialOrg && bill) {
            const orgId = bill.organizationId || localStorage.getItem('organizationId');
            if (orgId) {
                getOrganizationById(String(orgId))
                    .then((org) => {
                        setOrganization(org);
                        setTopClearanceMm(resolveOrgTopMargin(org));
                    })
                    .catch(console.error);
            }
        } else if (initialOrg) {
            setOrganization(initialOrg);
            setTopClearanceMm(resolveOrgTopMargin(initialOrg));
        }
    }, [bill, initialOrg]);

    // Handle Blob to URL for reports
    useEffect(() => {
        if (reportBlob) {
            const url = URL.createObjectURL(reportBlob);
            setReportUrl(`${url}#view=FitH`);
            return () => {
                URL.revokeObjectURL(url);
            };
        } else if (initialReportUrl) {
            setReportUrl(initialReportUrl);
        }
    }, [reportBlob, initialReportUrl]);

    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Derived identifiers for display
    const invoiceNumber = bill?.invoiceNumber || (bill?.billId ? `INV-${bill.billId}` : `INV-${bill?.id || '0001'}`);
    const patientName = bill?.patientName || 'Walk-in Patient';
    const patientMrn = bill?.patientMrn || bill?.mrnId || bill?.patientVid || 'MRN-000';
    const netAmount = Number(bill?.netAmount || bill?.totalAmount || 0);
    const paidAmount = Number(bill?.paidAmount || 0);
    const dueAmount = Math.max(0, netAmount - paidAmount);
    const billStatus = bill?.status || (dueAmount <= 0 ? 'PAID' : paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

    const handleZoomIn = () => setZoom((prev) => Math.min(150, prev + 10));
    const handleZoomOut = () => setZoom((prev) => Math.max(70, prev - 10));
    const handleResetZoom = () => setZoom(100);

    const handleHeaderToggle = async (nextWithHeader: boolean) => {
        if (nextWithHeader === includeHeader) return;
        setIncludeHeader(nextWithHeader);
        if (printType === 'report' && onToggleReportHeader) {
            setIsReloadingReport(true);
            try {
                const updatedBlob = await onToggleReportHeader(nextWithHeader);
                if (updatedBlob instanceof Blob) {
                    const nextUrl = URL.createObjectURL(updatedBlob);
                    setReportUrl(`${nextUrl}#view=FitH`);
                }
            } finally {
                setIsReloadingReport(false);
            }
        }
    };

    const handleDownloadReport = () => {
        if (!reportUrl) return;
        const link = document.createElement('a');
        link.href = reportUrl;
        link.download = reportFileName || `${reportTitle.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Core Print Execution using an isolated, non-intrusive iframe
    const handleTriggerPrint = () => {
        setIsPrinting(true);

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
                // Fallback to opening PDF URL if cross-context print is blocked
            }
            const printWin = window.open(reportUrl, '_blank');
            if (printWin) {
                printWin.focus();
            }
            setIsPrinting(false);
            return;
        }

        const printableElement = document.getElementById('unified-print-target');
        if (!printableElement) {
            setIsPrinting(false);
            window.print();
            return;
        }

        const isThermalBill = billFormat === 'thermal' && printType === 'bill';
        const isBarcode = printType === 'barcode';
        const isThermalBarcode = isBarcode && barcodeMode === 'roll';
        const isDesmat48 = isBarcode && barcodeMode === 'desmat48';
        const rollSpec = ROLL_PRESET_SPECS[rollPreset];

        if (isDesmat48) {
            const endSlot = Math.min(48, startPosition + barcodes.length - 1);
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

        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.left = '-9999px';
        iframe.style.top = '0';
        iframe.style.width = isThermalBill ? '80mm' : isThermalBarcode ? `${rollSpec.widthMm}mm` : '210mm';
        iframe.style.height = isThermalBarcode ? `${rollSpec.heightMm}mm` : '297mm';
        iframe.style.opacity = '0';
        iframe.style.pointerEvents = 'none';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const iframeDoc = iframe.contentWindow?.document;
        if (!iframeDoc) {
            setIsPrinting(false);
            window.print();
            return;
        }

        const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
            .map((node) => node.outerHTML)
            .join('\n');

        const printContent = printableElement.innerHTML;
        const a4MinHeight = includeHeader ? '277mm' : '297mm';
        const bodyPadding = isThermalBill
            ? '2mm'
            : isBarcode
            ? '0'
            : includeHeader
            ? '10mm 12mm'
            : '0 12mm';

        iframeDoc.open();
        iframeDoc.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>${printType === 'bill' ? invoiceNumber : 'Print'}</title>
                    <meta charset="utf-8" />
                    <meta name="viewport" content="width=device-width, initial-scale=1" />
                    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
                    <script src="https://cdn.tailwindcss.com"></script>
                    ${styles}
                    <style>
                        @page {
                            margin: 0;
                            size: ${isThermalBill ? '80mm auto' : isThermalBarcode ? `${rollSpec.widthMm}mm ${rollSpec.heightMm}mm` : 'A4 portrait'};
                        }
                        * {
                            box-sizing: border-box;
                        }
                        body {
                            margin: 0;
                            padding: ${bodyPadding};
                            background: white;
                            color: #0f172a;
                            font-family: 'Inter', -apple-system, sans-serif;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                        .tabular-nums { font-variant-numeric: tabular-nums; }
                        .print-a4-invoice {
                            width: 100% !important;
                            max-width: none !important;
                            min-height: ${a4MinHeight} !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            border: none !important;
                            border-radius: 0 !important;
                            box-shadow: none !important;
                            display: flex !important;
                            flex-direction: column !important;
                        }
                        .print-a4-footer {
                            margin-top: auto !important;
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }
                        .print-thermal-receipt {
                            width: 100% !important;
                            max-width: 76mm !important;
                            margin: 0 auto !important;
                            padding: 0 !important;
                        }
                        .print-barcode-list {
                            display: block !important;
                            width: ${rollSpec.widthMm}mm !important;
                            max-width: none !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }
                        .print-barcode-sticker {
                            width: ${rollSpec.widthMm}mm !important;
                            height: ${rollSpec.heightMm}mm !important;
                            margin: 0 !important;
                            border: none !important;
                            border-radius: 0 !important;
                            box-shadow: none !important;
                            page-break-after: always !important;
                            break-after: page !important;
                            overflow: hidden !important;
                        }
                        .print-barcode-sticker:last-child {
                            page-break-after: auto !important;
                            break-after: auto !important;
                        }
                        .print-desmat48-sheet {
                            width: 210mm !important;
                            min-height: 297mm !important;
                            margin: 0 !important;
                            border: none !important;
                            box-shadow: none !important;
                        }
                        .print-desmat48-slot {
                            border: none !important;
                        }
                        .print-desmat48-empty {
                            border: none !important;
                            color: transparent !important;
                        }
                        @media print {
                            /* Override global index.css body * { visibility: hidden; } inside isolated print iframe */
                            html, body, body * {
                                visibility: visible !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    ${printContent}
                    <script>
                        window.onload = function() {
                            setTimeout(function() {
                                window.onafterprint = function() {
                                    window.parent.postMessage('print-finished', '*');
                                };
                                window.focus();
                                window.print();
                            }, 250);
                        };
                    </script>
                </body>
            </html>
        `);
        iframeDoc.close();

        const handleMessage = (e: MessageEvent) => {
            if (e.data === 'print-finished') {
                window.removeEventListener('message', handleMessage);
                setTimeout(() => {
                    if (document.body.contains(iframe)) {
                        document.body.removeChild(iframe);
                    }
                    setIsPrinting(false);
                }, 300);
            }
        };
        window.addEventListener('message', handleMessage);

        setTimeout(() => {
            setIsPrinting(false);
        }, 5000);
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] overflow-hidden bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
            {/* Studio Workspace Container: Uses almost full screen width & height */}
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[98vw] 2xl:max-w-[1700px] h-[96vh] flex flex-col overflow-hidden">
                
                {/* ── Top Workspace Bar ── */}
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
                                        ? (billFormat === 'thermal' ? '80mm POS Slip' : 'A4 Tax Invoice')
                                        : printType === 'barcode'
                                        ? (barcodeMode === 'desmat48' ? 'Desmat 48 A4' : `${ROLL_PRESET_SPECS[rollPreset].label} Roll`)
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
                        {/* Zoom Bar in Header (for HTML/CSS documents: bills & barcodes) */}
                        {printType !== 'report' && (
                            <div className="hidden sm:flex items-center bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs">
                                <button
                                    type="button"
                                    onClick={handleZoomOut}
                                    className="p-1 hover:text-white text-slate-400 cursor-pointer"
                                    title="Zoom Out"
                                >
                                    <ZoomOut className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleResetZoom}
                                    className="px-2 py-0.5 text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer"
                                    title="Reset to 100%"
                                >
                                    {zoom}%
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomIn}
                                    className="p-1 hover:text-white text-slate-400 cursor-pointer"
                                    title="Zoom In"
                                >
                                    <ZoomIn className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        {/* Close Button */}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Close Preview (Esc)"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* ── Split Workspace Body (Document Canvas + Side Settings) ── */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                    
                    {/* LEFT / CENTER: Document Canvas (Large, zoomable, authentic document) */}
                    <div className={`flex-1 bg-slate-200/80 ${printType === 'report' ? 'p-2 sm:p-4 overflow-hidden flex flex-col' : 'p-4 sm:p-8 overflow-y-auto overflow-x-auto flex justify-center items-start'}`}>
                        {printType === 'report' ? (
                            /* 3. LAB REPORT PDF VIEWER (Full-bleed, no CSS transform clipping) */
                            <div className="w-full h-full rounded-xl overflow-hidden shadow-xl bg-slate-900 flex items-center justify-center relative">
                                {isReloadingReport && (
                                    <div className="absolute inset-0 bg-slate-900/80 z-10 flex flex-col items-center justify-center text-slate-200 gap-2">
                                        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
                                        <p className="text-xs font-semibold">Updating report layout...</p>
                                    </div>
                                )}
                                {reportUrl ? (
                                    <iframe
                                        ref={reportIframeRef}
                                        src={reportUrl}
                                        className="w-full h-full border-0"
                                        title={reportTitle}
                                    />
                                ) : (
                                    <div className="text-center text-slate-300 space-y-2">
                                        <FileText className="w-12 h-12 mx-auto text-cyan-400 animate-pulse" />
                                        <p className="text-sm font-semibold">Generating clinical report preview...</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                        <div
                            id="unified-print-target"
                            style={{
                                transform: `scale(${zoom / 100})`,
                                transformOrigin: 'top center',
                                transition: 'transform 0.15s ease',
                            }}
                            className="flex justify-center transition-transform"
                        >
                            {/* 1. BILL PRINT / VIEW */}
                            {printType === 'bill' && (
                                <PrintableInvoice
                                    bill={bill}
                                    organization={organization}
                                    format={billFormat}
                                    includeHeader={includeHeader}
                                    topMarginMm={topClearanceMm}
                                />
                            )}

                            {/* 2. SPECIMEN BARCODES */}
                            {printType === 'barcode' && (
                                <BarcodeLabelSheet
                                    barcodes={barcodes}
                                    barcodeMode={barcodeMode}
                                    rollPreset={rollPreset}
                                    startPosition={startPosition}
                                />
                            )}
                        </div>
                        )}
                    </div>

                    {/* RIGHT: Studio Settings Sidebar */}
                    <aside className="w-full md:w-72 lg:w-80 shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-between overflow-y-auto p-5 space-y-6 shadow-sm">
                        <div className="space-y-6">
                            {/* Panel Title & Status */}
                            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Sliders className="w-4 h-4 text-cyan-600" />
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Print Settings</h4>
                                </div>
                                {printType === 'bill' && (
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                        billStatus === 'PAID'
                                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                            : billStatus === 'PARTIALLY_PAID'
                                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                                            : 'bg-rose-100 text-rose-800 border-rose-300'
                                    }`}>
                                        {billStatus.replace(/_/g, ' ')}
                                    </span>
                                )}
                            </div>

                            {/* 1. Paper / Bill Format Switcher */}
                            {printType === 'bill' && (
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-700 block">Print Format</label>
                                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                                        <button
                                            type="button"
                                            onClick={() => setBillFormat('a4')}
                                            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                                billFormat === 'a4'
                                                    ? 'bg-white text-cyan-950 shadow-xs border border-slate-200'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <FileText className="w-3.5 h-3.5" />
                                            <span>A4 Invoice</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setBillFormat('thermal')}
                                            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                                billFormat === 'thermal'
                                                    ? 'bg-white text-cyan-950 shadow-xs border border-slate-200'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <Receipt className="w-3.5 h-3.5" />
                                            <span>80mm Thermal</span>
                                        </button>
                                    </div>
                                    <p className="text-[11px] text-slate-400">
                                        {billFormat === 'a4' ? 'Detailed tax invoice with branding & tariffs' : 'Compact receipt for POS thermal roll printers'}
                                    </p>
                                </div>
                            )}

                            {/* 1b. Specimen Barcode Settings */}
                            {printType === 'barcode' && (
                                <BarcodePrintSettings
                                    barcodeMode={barcodeMode}
                                    onChangeMode={setBarcodeMode}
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
                                    barcodeCount={barcodes.length}
                                    sheetMemoryNotice={sheetMemoryNotice}
                                />
                            )}

                            {/* 2. Header / Pre-printed Pad Switcher (for both Bill & Clinical Report) */}
                            {(printType === 'bill' || (printType === 'report' && !!onToggleReportHeader)) && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-slate-700 block">Stationery & Header</label>
                                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                                        <button
                                            type="button"
                                            disabled={isReloadingReport}
                                            onClick={() => handleHeaderToggle(true)}
                                            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                                                includeHeader
                                                    ? 'bg-cyan-700 text-white font-bold shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            With Header
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isReloadingReport}
                                            onClick={() => handleHeaderToggle(false)}
                                            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                                                !includeHeader
                                                    ? 'bg-amber-600 text-white font-bold shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            Pre-printed Pad
                                        </button>
                                    </div>

                                    {!includeHeader && printType === 'bill' && (
                                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="font-semibold text-amber-900">Top Clearance:</span>
                                                <span className="font-mono font-bold text-amber-800">{topClearanceMm} mm</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="15"
                                                max="75"
                                                step="1"
                                                value={topClearanceMm}
                                                onChange={(e) => setTopClearanceMm(Number(e.target.value))}
                                                className="w-full accent-amber-600 cursor-pointer"
                                            />
                                            <p className="text-[10px] text-amber-700 leading-tight">
                                                Adjusts the blank top clearance so print starts directly beneath your pre-printed clinic letterhead.
                                            </p>
                                        </div>
                                    )}

                                    {!includeHeader && printType === 'report' && (
                                        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-tight">
                                            Header & footer are omitted so you can print directly onto pre-printed lab stationery (margins from Master Settings).
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* 3. Zoom Presets (for HTML/CSS documents) */}
                            {printType !== 'report' && (
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-700 block">Preview Zoom</label>
                                    <div className="grid grid-cols-4 gap-1.5 text-xs">
                                        {[85, 100, 115, 125].map((z) => (
                                            <button
                                                key={z}
                                                type="button"
                                                onClick={() => setZoom(z)}
                                                className={`py-1.5 rounded-lg border font-mono text-[11px] font-semibold transition-all cursor-pointer ${
                                                    zoom === z
                                                        ? 'bg-slate-900 text-white border-slate-900'
                                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                                }`}
                                            >
                                                {z}%
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 4. Bill Financial Summary */}
                            {printType === 'bill' && bill && (
                                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                                    <div className="flex justify-between text-slate-500">
                                        <span>Gross Tariff:</span>
                                        <span className="font-mono font-medium">₹{netAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-emerald-700 font-semibold">
                                        <span>Paid Amount:</span>
                                        <span className="font-mono">₹{paidAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                                        <span className={dueAmount > 0 ? 'text-rose-600' : 'text-slate-800'}>Balance Due:</span>
                                        <span className={`font-mono text-sm ${dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                            ₹{dueAmount.toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Bottom Sticky Action Buttons */}
                        <div className="pt-4 border-t border-slate-100 space-y-2">
                            <button
                                type="button"
                                onClick={handleTriggerPrint}
                                disabled={isPrinting || isReloadingReport || (printType === 'report' && !reportUrl)}
                                className="w-full py-3 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-extrabold rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                            >
                                <Printer className="w-4 h-4" />
                                <span>
                                    {isPrinting
                                        ? 'Printing Document...'
                                        : printType === 'report'
                                        ? 'Print Clinical Report'
                                        : printType === 'barcode'
                                        ? 'Print Barcode Labels'
                                        : billFormat === 'thermal'
                                        ? 'Print Thermal Receipt'
                                        : 'Print Tax Invoice (A4)'}
                                </span>
                            </button>

                            {printType === 'report' && reportUrl && (
                                <button
                                    type="button"
                                    onClick={handleDownloadReport}
                                    disabled={isReloadingReport}
                                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    <Download className="w-4 h-4" />
                                    <span>Download PDF</span>
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                            >
                                Close Preview
                            </button>
                        </div>
                    </aside>
                </div>
            </div>
        </div>,
        document.body
    );
};
