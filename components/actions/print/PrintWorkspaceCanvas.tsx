import React from 'react';
import { FileText, Loader2 } from 'lucide-react';
import type { Organization } from '../../../types';
import { PrintableInvoice } from '../PrintableInvoice';
import {
    BarcodeLabelSheet,
    type BarcodePrintMode,
    type ThermalRollPreset,
} from '../BarcodeLabelSheet';
import type { BarcodeItem, BillPrintFormat, PrintType } from '../UnifiedPrintModal';

interface PrintWorkspaceCanvasProps {
    printType: PrintType;
    zoom: number;
    bill: any;
    organization: Organization | null;
    billFormat: BillPrintFormat;
    includeHeader: boolean;
    topClearanceMm: number;
    bottomClearanceMm?: number;
    barcodes: BarcodeItem[];
    barcodeMode: BarcodePrintMode;
    rollPreset: ThermalRollPreset;
    startPosition: number;
    reportUrl: string | null;
    reportTitle: string;
    isReloadingReport: boolean;
    reportIframeRef: React.RefObject<HTMLIFrameElement | null>;
    customContent?: React.ReactNode;
}

export const PrintWorkspaceCanvas: React.FC<PrintWorkspaceCanvasProps> = ({
    printType,
    zoom,
    bill,
    organization,
    billFormat,
    includeHeader,
    topClearanceMm,
    bottomClearanceMm = 25,
    barcodes,
    barcodeMode,
    rollPreset,
    startPosition,
    reportUrl,
    reportTitle,
    isReloadingReport,
    reportIframeRef,
    customContent,
}) => (
    <div
        className={`flex-1 bg-slate-200/80 ${
            printType === 'report'
                ? 'p-2 sm:p-4 overflow-hidden flex flex-col'
                : 'p-4 sm:p-8 overflow-y-auto overflow-x-auto flex justify-center items-start'
        }`}
    >
        {printType === 'report' ? (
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
                {printType === 'bill' && (
                    <PrintableInvoice
                        bill={bill}
                        organization={organization}
                        format={billFormat}
                        includeHeader={includeHeader}
                        topMarginMm={topClearanceMm}
                        bottomMarginMm={bottomClearanceMm}
                    />
                )}

                {printType === 'barcode' && (
                    <BarcodeLabelSheet
                        barcodes={barcodes}
                        barcodeMode={barcodeMode}
                        rollPreset={rollPreset}
                        startPosition={startPosition}
                    />
                )}

                {printType === 'banner' && customContent}
            </div>
        )}
    </div>
);
