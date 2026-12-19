import React from 'react';
import { Printer, FileText, Receipt, Sliders, Download } from 'lucide-react';
import { formatINR } from '../../../utils/formatters';
import { BarcodePrintSettings } from '../BarcodePrintSettings';
import type { BarcodePrintMode, ThermalRollPreset } from '../BarcodeLabelSheet';
import type { BarcodeItem, BillPrintFormat, PrintType } from '../UnifiedPrintModal';

interface PrintSettingsSidebarProps {
    printType: PrintType;
    bill: any;
    billStatus: string;
    billFormat: BillPrintFormat;
    onChangeBillFormat: (format: BillPrintFormat) => void;
    includeHeader: boolean;
    onToggleHeader: (withHeader: boolean) => void;
    hasReportHeaderToggle: boolean;
    isReloadingReport: boolean;
    topClearanceMm: number;
    bottomClearanceMm?: number;
    onChangeTopClearanceMm: (mm: number) => void;
    zoom: number;
    onChangeZoom: (z: number) => void;
    barcodeMode: BarcodePrintMode;
    onChangeBarcodeMode: (mode: BarcodePrintMode) => void;
    rollPreset: ThermalRollPreset;
    onChangeRollPreset: (preset: ThermalRollPreset) => void;
    startPosition: number;
    onChangeStartPosition: (pos: number) => void;
    onResetSlot: () => void;
    barcodeCount: number;
    sheetMemoryNotice: string | null;
    barcodes?: BarcodeItem[];
    selectedBarcodeIndices?: number[];
    onToggleBarcodeIndex?: (index: number) => void;
    onSelectOnlyBarcodeIndex?: (index: number) => void;
    onSelectAllBarcodes?: () => void;
    netAmount: number;
    paidAmount: number;
    dueAmount: number;
    isPrinting: boolean;
    reportUrl: string | null;
    onTriggerPrint: () => void;
    onDownloadReport: () => void;
    onClose: () => void;
}

export const PrintSettingsSidebar: React.FC<PrintSettingsSidebarProps> = ({
    printType,
    bill,
    billStatus,
    billFormat,
    onChangeBillFormat,
    includeHeader,
    onToggleHeader,
    hasReportHeaderToggle,
    isReloadingReport,
    topClearanceMm,
    bottomClearanceMm,
    onChangeTopClearanceMm,
    zoom,
    onChangeZoom,
    barcodeMode,
    onChangeBarcodeMode,
    rollPreset,
    onChangeRollPreset,
    startPosition,
    onChangeStartPosition,
    onResetSlot,
    barcodeCount,
    sheetMemoryNotice,
    barcodes = [],
    selectedBarcodeIndices = [],
    onToggleBarcodeIndex,
    onSelectOnlyBarcodeIndex,
    onSelectAllBarcodes,
    netAmount,
    paidAmount,
    dueAmount,
    isPrinting,
    reportUrl,
    onTriggerPrint,
    onDownloadReport,
    onClose,
}) => (
    <aside className="w-full md:w-72 lg:w-80 shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-between overflow-y-auto p-5 space-y-6 shadow-sm">
        <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-cyan-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Print Settings</h4>
                </div>
                {printType === 'bill' && (
                    <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                            billStatus === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : billStatus === 'PARTIALLY_PAID'
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}
                    >
                        {billStatus.replace(/_/g, ' ')}
                    </span>
                )}
            </div>

            {printType === 'bill' && (
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">Print Format</label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                        <button
                            type="button"
                            onClick={() => onChangeBillFormat('a4')}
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
                            onClick={() => onChangeBillFormat('thermal')}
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
                        {billFormat === 'a4'
                            ? 'Detailed tax invoice with branding & tariffs'
                            : 'Compact receipt for POS thermal roll printers'}
                    </p>
                </div>
            )}

            {printType === 'barcode' && (
                <BarcodePrintSettings
                    barcodeMode={barcodeMode}
                    onChangeMode={onChangeBarcodeMode}
                    rollPreset={rollPreset}
                    onChangeRollPreset={onChangeRollPreset}
                    startPosition={startPosition}
                    onChangeStartPosition={onChangeStartPosition}
                    onResetSlot={onResetSlot}
                    barcodeCount={barcodeCount}
                    sheetMemoryNotice={sheetMemoryNotice}
                    barcodes={barcodes}
                    selectedIndices={selectedBarcodeIndices}
                    onToggleIndex={onToggleBarcodeIndex}
                    onSelectOnlyIndex={onSelectOnlyBarcodeIndex}
                    onSelectAllBarcodes={onSelectAllBarcodes}
                />
            )}

            {(printType === 'bill' || (printType === 'report' && hasReportHeaderToggle)) && (
                <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-700 block">Stationery & Header</label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                        <button
                            type="button"
                            disabled={isReloadingReport}
                            onClick={() => onToggleHeader(true)}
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
                            onClick={() => onToggleHeader(false)}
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
                                onChange={(e) => onChangeTopClearanceMm(Number(e.target.value))}
                                className="w-full accent-amber-600 cursor-pointer"
                            />
                            <p className="text-[10px] text-amber-700 leading-tight">
                                Adjusts the blank top clearance so print starts directly beneath your pre-printed clinic letterhead.
                            </p>
                        </div>
                    )}

                    {!includeHeader && printType === 'report' && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-tight space-y-1.5">
                            <p>
                                Header &amp; footer images are omitted for pre-printed lab stationery.
                            </p>
                            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-amber-200/70">
                                <span>Top margin: <strong className="font-mono">{topClearanceMm} mm</strong></span>
                                <span>Bottom margin: <strong className="font-mono">{bottomClearanceMm ?? 0} mm</strong></span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {printType !== 'report' && (
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">Preview Zoom</label>
                    <div className="grid grid-cols-4 gap-1.5 text-xs">
                        {[85, 100, 115, 125].map((z) => (
                            <button
                                key={z}
                                type="button"
                                onClick={() => onChangeZoom(z)}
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

            {printType === 'bill' && bill && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                    <div className="flex justify-between text-slate-500">
                        <span>Net Payable:</span>
                        <span className="font-mono font-medium">{formatINR(netAmount)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Paid Amount:</span>
                        <span className="font-mono">{formatINR(paidAmount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                        <span className={dueAmount > 0 ? 'text-rose-600' : 'text-slate-800'}>Balance Due:</span>
                        <span className={`font-mono text-sm ${dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                            {formatINR(dueAmount)}
                        </span>
                    </div>
                </div>
            )}
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-2">
            <button
                type="button"
                onClick={onTriggerPrint}
                disabled={
                    isPrinting ||
                    isReloadingReport ||
                    (printType === 'report' && !reportUrl) ||
                    (printType === 'barcode' && barcodeCount === 0)
                }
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
                    onClick={onDownloadReport}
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
);
