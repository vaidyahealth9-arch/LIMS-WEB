import React from 'react';
import { Grid, Tag, RotateCcw, AlertTriangle, CheckSquare, Square } from 'lucide-react';
import {
    BarcodeItem,
} from './UnifiedPrintModal';
import {
    BarcodePrintMode,
    ROLL_PRESET_SPECS,
    ThermalRollPreset,
} from './BarcodeLabelSheet';

interface BarcodePrintSettingsProps {
    barcodeMode: BarcodePrintMode;
    onChangeMode: (mode: BarcodePrintMode) => void;
    rollPreset: ThermalRollPreset;
    onChangeRollPreset: (preset: ThermalRollPreset) => void;
    startPosition: number;
    onChangeStartPosition: (slot: number) => void;
    onResetSlot: () => void;
    barcodeCount: number;
    sheetMemoryNotice: string | null;
    barcodes?: BarcodeItem[];
    selectedIndices?: number[];
    onToggleIndex?: (index: number) => void;
    onSelectOnlyIndex?: (index: number) => void;
    onSelectAllBarcodes?: () => void;
}

/**
 * Sidebar print settings panel for Specimen Barcode Labels:
 * - Thermal Roll sizes (50x25mm, 38x25mm, 50x38mm)
 * - Desmat 48 A4 Sticker Sheet (4x12) with starting slot (#1-#48) picker
 */
export const BarcodePrintSettings: React.FC<BarcodePrintSettingsProps> = ({
    barcodeMode,
    onChangeMode,
    rollPreset,
    onChangeRollPreset,
    startPosition,
    onChangeStartPosition,
    onResetSlot,
    barcodeCount,
    sheetMemoryNotice,
    barcodes = [],
    selectedIndices = [],
    onToggleIndex,
    onSelectOnlyIndex,
    onSelectAllBarcodes,
}) => {
    const endSlot = Math.min(48, startPosition + barcodeCount - 1);
    const isOverflowing = barcodeMode === 'desmat48' && startPosition + barcodeCount - 1 > 48;

    return (
        <div className="space-y-4">
            {/* Mode Switcher */}
            <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Label Media</label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                        type="button"
                        onClick={() => onChangeMode('roll')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            barcodeMode === 'roll'
                                ? 'bg-white text-cyan-950 shadow-xs border border-slate-200'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Tag className="w-3.5 h-3.5" />
                        <span>Thermal Roll</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeMode('desmat48')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            barcodeMode === 'desmat48'
                                ? 'bg-white text-cyan-950 shadow-xs border border-slate-200'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Grid className="w-3.5 h-3.5" />
                        <span>Desmat 48 A4</span>
                    </button>
                </div>
            </div>

            {/* Thermal Roll Size Presets */}
            {barcodeMode === 'roll' && (
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">Sticker Size</label>
                    <div className="space-y-1.5">
                        {(Object.keys(ROLL_PRESET_SPECS) as ThermalRollPreset[]).map((key) => {
                            const spec = ROLL_PRESET_SPECS[key];
                            const active = rollPreset === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => onChangeRollPreset(key)}
                                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                                        active
                                            ? 'bg-cyan-50/70 border-cyan-500 text-cyan-950 shadow-2xs'
                                            : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold">{spec.label}</span>
                                        {active && (
                                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-600 text-white">
                                                Active
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-0.5">{spec.desc}</p>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Desmat 48 A4 Sheet Slot Picker */}
            {barcodeMode === 'desmat48' && (
                <div className="space-y-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800">
                            Starting Slot (#1–48)
                        </label>
                        <button
                            type="button"
                            onClick={onResetSlot}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 hover:text-cyan-900 cursor-pointer"
                            title="Reset to fresh A4 sheet (Slot #1)"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset #1</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="number"
                            min={1}
                            max={48}
                            value={startPosition}
                            onChange={(e) => {
                                const val = Math.max(1, Math.min(48, Number(e.target.value) || 1));
                                onChangeStartPosition(val);
                            }}
                            className="w-20 h-8 px-2.5 text-xs font-mono font-bold border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                        />
                        <span className="text-[11px] text-slate-600">
                            Prints slots <strong>#{startPosition}</strong> to <strong>#{endSlot}</strong>
                        </span>
                    </div>

                    {sheetMemoryNotice && (
                        <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1.5 leading-tight">
                            {sheetMemoryNotice}
                        </p>
                    )}

                    {isOverflowing && (
                        <div className="flex items-start gap-1.5 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 leading-tight">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 mt-0.5" />
                            <span>
                                {startPosition + barcodeCount - 1 - 48} label(s) exceed slot #48. Lower the starting slot or print remaining labels on a fresh sheet.
                            </span>
                        </div>
                    )}

                    <p className="text-[10px] text-slate-400 leading-tight">
                        4 × 12 A4 sticker sheet (48.5 × 24 mm). Remaining slots are remembered automatically after printing.
                    </p>
                </div>
            )}

            {/* Selective Label Picker (for single-label reprint or subset printing) */}
            {barcodes.length > 1 && onToggleIndex && (
                <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800">
                            Labels to Print ({selectedIndices.length}/{barcodes.length})
                        </label>
                        {selectedIndices.length < barcodes.length && onSelectAllBarcodes && (
                            <button
                                type="button"
                                onClick={onSelectAllBarcodes}
                                className="text-[11px] font-semibold text-cyan-700 hover:text-cyan-900 cursor-pointer"
                            >
                                Select All
                            </button>
                        )}
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                        {barcodes.map((item, idx) => {
                            const isSelected = selectedIndices.includes(idx);
                            return (
                                <div
                                    key={idx}
                                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-xs transition-colors ${
                                        isSelected
                                            ? 'bg-white border-cyan-200 text-slate-800'
                                            : 'bg-slate-100/70 border-transparent text-slate-400'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onToggleIndex(idx)}
                                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                                    >
                                        {isSelected ? (
                                            <CheckSquare className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                                        ) : (
                                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        )}
                                        <span className="truncate font-medium">
                                            {item.testName || item.specimenLabel || `Label #${idx + 1}`}
                                        </span>
                                    </button>
                                    {onSelectOnlyIndex && (
                                        <button
                                            type="button"
                                            onClick={() => onSelectOnlyIndex(idx)}
                                            className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 hover:bg-cyan-100 shrink-0 cursor-pointer"
                                            title="Print only this barcode"
                                        >
                                            Only
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BarcodePrintSettings;
