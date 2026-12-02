import React, { useMemo } from 'react';
import { generateCode128SvgString } from '../../utils/barcodeUtils';
import type { BarcodeItem } from './UnifiedPrintModal';

export type BarcodePrintMode = 'roll' | 'desmat48';
export type ThermalRollPreset = '50x25' | '38x25' | '50x38';

export const ROLL_PRESET_SPECS: Record<
    ThermalRollPreset,
    { label: string; widthMm: number; heightMm: number; barHeight: number; moduleWidth: number; desc: string }
> = {
    '50x25': {
        label: '50 × 25 mm',
        widthMm: 50,
        heightMm: 25,
        barHeight: 30,
        moduleWidth: 1.15,
        desc: 'Standard blood tubes & serum vials',
    },
    '38x25': {
        label: '38 × 25 mm',
        widthMm: 38,
        heightMm: 25,
        barHeight: 26,
        moduleWidth: 0.95,
        desc: 'Compact micro-vials & cryo tubes',
    },
    '50x38': {
        label: '50 × 38 mm',
        widthMm: 50,
        heightMm: 38,
        barHeight: 46,
        moduleWidth: 1.25,
        desc: 'Large specimen jars & file labels',
    },
};

interface StickerCardProps {
    item: BarcodeItem;
    widthMm: number;
    heightMm: number;
    barHeight: number;
    moduleWidth: number;
    className?: string;
}

const StickerCard: React.FC<StickerCardProps> = ({
    item,
    widthMm,
    heightMm,
    barHeight,
    moduleWidth,
    className = '',
}) => {
    const svgHtml = useMemo(
        () =>
            generateCode128SvgString(item.barcode, {
                height: barHeight,
                width: moduleWidth,
                lineColor: '#000000',
            }),
        [item.barcode, barHeight, moduleWidth]
    );

    const isCompactWidth = widthMm <= 40;
    const isTall = heightMm >= 35;

    return (
        <div
            className={`bg-white text-black font-sans flex flex-col justify-between overflow-hidden select-none ${className}`}
            style={{
                width: `${widthMm}mm`,
                height: `${heightMm}mm`,
                padding: isTall ? '2mm 2.5mm' : '1.2mm 1.8mm',
                boxSizing: 'border-box',
            }}
        >
            {/* Top Row: Patient Name + MRN */}
            <div className="flex justify-between items-center gap-1 border-b border-black/20 pb-[0.4mm] leading-none">
                <span
                    className={`font-bold uppercase tracking-tight truncate text-black ${
                        isCompactWidth ? 'text-[6.5pt] max-w-[20mm]' : 'text-[7.5pt] max-w-[28mm]'
                    }`}
                >
                    {item.patientName || 'PATIENT'}
                </span>
                <span
                    className={`font-mono font-semibold text-black/80 shrink-0 ${
                        isCompactWidth ? 'text-[6pt]' : 'text-[6.5pt]'
                    }`}
                >
                    {item.mrn || ''}
                </span>
            </div>

            {/* Center: Crisp Code128 Vector SVG + Barcode Value */}
            <div className="flex flex-col items-center justify-center my-auto py-[0.3mm] w-full overflow-hidden">
                <div
                    className="w-full flex items-center justify-center overflow-hidden"
                    dangerouslySetInnerHTML={{ __html: svgHtml }}
                />
                <span
                    className={`font-mono font-bold tracking-[0.8px] leading-none text-black mt-[0.5mm] truncate max-w-full ${
                        isCompactWidth ? 'text-[6pt]' : 'text-[7pt]'
                    }`}
                >
                    {item.barcode}
                </span>
            </div>

            {/* Bottom Row: High-Contrast Specimen Type Badge + Test Name */}
            <div className="flex justify-between items-center gap-1 border-t border-black/20 pt-[0.4mm] leading-none">
                <span
                    className={`font-mono font-extrabold uppercase bg-black text-white px-[1.2mm] py-[0.3mm] rounded-[0.5mm] shrink-0 ${
                        isCompactWidth ? 'text-[5.5pt]' : 'text-[6pt]'
                    }`}
                >
                    {item.specimenType || 'SERUM'}
                </span>
                <span
                    className={`truncate text-right font-medium text-black/85 ${
                        isCompactWidth ? 'text-[5.5pt] max-w-[18mm]' : 'text-[6.5pt] max-w-[28mm]'
                    }`}
                >
                    {item.testName || ''}
                </span>
            </div>
        </div>
    );
};

interface BarcodeLabelSheetProps {
    barcodes: BarcodeItem[];
    barcodeMode: BarcodePrintMode;
    rollPreset: ThermalRollPreset;
    startPosition: number;
}

/**
 * Renders specimen barcode labels either as individual Thermal Roll stickers
 * or positioned onto a standard Desmat 48 (4x12) A4 sticker sheet.
 */
export const BarcodeLabelSheet: React.FC<BarcodeLabelSheetProps> = ({
    barcodes,
    barcodeMode,
    rollPreset,
    startPosition,
}) => {
    const spec = ROLL_PRESET_SPECS[rollPreset];

    if (barcodeMode === 'desmat48') {
        const offset = Math.max(0, Math.min(47, startPosition - 1));
        const totalSlots = 48;
        const slots = Array.from({ length: totalSlots }, (_, idx) => {
            const barcodeIdx = idx - offset;
            return barcodeIdx >= 0 && barcodeIdx < barcodes.length ? barcodes[barcodeIdx] : null;
        });

        return (
            <div
                className="print-desmat48-sheet bg-white shadow-lg border border-slate-300"
                style={{
                    width: '210mm',
                    minHeight: '297mm',
                    paddingTop: '4.5mm',
                    paddingLeft: '8mm',
                    boxSizing: 'border-box',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 48.5mm)',
                    gridAutoRows: '24mm',
                    columnGap: '0mm',
                    rowGap: '0mm',
                }}
            >
                {slots.map((item, idx) =>
                    item ? (
                        <StickerCard
                            key={idx}
                            item={item}
                            widthMm={48.5}
                            heightMm={24}
                            barHeight={24}
                            moduleWidth={1.05}
                            className="print-desmat48-slot border border-dashed border-slate-300"
                        />
                    ) : (
                        <div
                            key={idx}
                            className="print-desmat48-empty border border-dashed border-slate-200/80 flex items-center justify-center text-[8px] font-mono text-slate-300 select-none"
                            style={{ width: '48.5mm', height: '24mm', boxSizing: 'border-box' }}
                        >
                            #{idx + 1}
                        </div>
                    )
                )}
            </div>
        );
    }

    return (
        <div className="print-barcode-list flex flex-wrap justify-center gap-4 max-w-[540px]">
            {barcodes.map((item, idx) => (
                <StickerCard
                    key={idx}
                    item={item}
                    widthMm={spec.widthMm}
                    heightMm={spec.heightMm}
                    barHeight={spec.barHeight}
                    moduleWidth={spec.moduleWidth}
                    className="print-barcode-sticker border border-slate-300 rounded-xs shadow-xs"
                />
            ))}
        </div>
    );
};

export default BarcodeLabelSheet;
