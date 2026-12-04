import React, { useMemo } from 'react';
import { generateCode128SvgString, getBarcodeImageDataUri } from '../../utils/barcodeUtils';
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
        barHeight: 40,
        moduleWidth: 1.25,
        desc: 'Standard blood tubes & serum vials',
    },
    '38x25': {
        label: '38 × 25 mm',
        widthMm: 38,
        heightMm: 25,
        barHeight: 36,
        moduleWidth: 1.05,
        desc: 'Compact micro-vials & cryo tubes',
    },
    '50x38': {
        label: '50 × 38 mm',
        widthMm: 50,
        heightMm: 38,
        barHeight: 64,
        moduleWidth: 1.35,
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
    const barcodeImageSrc = useMemo(() => getBarcodeImageDataUri(item.barcode), [item.barcode]);

    const svgHtml = useMemo(
        () =>
            barcodeImageSrc
                ? ''
                : generateCode128SvgString(item.barcode, {
                      height: barHeight,
                      width: moduleWidth,
                      lineColor: '#000000',
                  }),
        [barcodeImageSrc, item.barcode, barHeight, moduleWidth]
    );

    const displayCode = barcodeImageSrc ? (item.specimenLabel || '').trim() : (item.barcode || '').trim();
    const isCompactWidth = widthMm <= 40;
    const isTall = heightMm >= 35;
    const imgHeightMm = isTall
        ? displayCode ? 19 : 22
        : heightMm >= 25
        ? displayCode ? 11 : 13.5
        : displayCode ? 10.5 : 13;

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

            {/* Center: Crisp Barcode (Backend PNG or Code128 Vector SVG) + Human-Readable Code */}
            <div className="flex flex-col items-center justify-center my-auto py-[0.3mm] w-full overflow-hidden">
                {barcodeImageSrc ? (
                    <img
                        src={barcodeImageSrc}
                        alt={item.testName || 'Specimen Barcode'}
                        className="w-full max-w-full object-contain block mx-auto"
                        style={{
                            height: `${imgHeightMm}mm`,
                            imageRendering: 'pixelated',
                        }}
                    />
                ) : (
                    <div
                        className="w-full flex items-center justify-center overflow-hidden"
                        dangerouslySetInnerHTML={{ __html: svgHtml }}
                    />
                )}
                {displayCode && (
                    <span
                        className={`font-mono font-bold tracking-[0.8px] leading-none text-black mt-[0.5mm] truncate max-w-full ${
                            isCompactWidth ? 'text-[6pt]' : 'text-[7pt]'
                        }`}
                    >
                        {displayCode}
                    </span>
                )}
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
                            barHeight={38}
                            moduleWidth={1.15}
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
