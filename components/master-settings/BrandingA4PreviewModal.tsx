import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, Maximize2, Eye, EyeOff, Check } from 'lucide-react';

interface BrandingA4PreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    labName?: string;
    headerImage: string;
    footerImage: string;
    showHeader: boolean;
    showFooter: boolean;
    headerHeightMm: number;
    footerHeightMm: number;
    topMarginMm: number;
    bottomMarginMm: number;
    onHeaderHeightChange: (val: number) => void;
    onFooterHeightChange: (val: number) => void;
    onTopMarginChange: (val: number) => void;
    onBottomMarginChange: (val: number) => void;
    recommendedHeaderHeightMm?: number | null;
    recommendedFooterHeightMm?: number | null;
    onApplyRecommendedHeader?: () => void;
    onApplyRecommendedFooter?: () => void;
}

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const BODY_SIDE_MARGIN_MM = 10;

const pctY = (mm: number) => `${Math.max(0, Math.min(100, (mm / A4_HEIGHT_MM) * 100))}%`;
const pctX = (mm: number) => `${Math.max(0, Math.min(100, (mm / A4_WIDTH_MM) * 100))}%`;

const MOCK_ROWS = [
    { name: 'Hemoglobin (Hb)', value: '13.8', unit: 'g/dL', ref: '12.0 - 15.5' },
    { name: 'Total Leukocyte Count (WBC)', value: '7.4', unit: '10³/µL', ref: '4.0 - 11.0' },
    { name: 'Platelet Count', value: '248', unit: '10³/µL', ref: '150 - 450' },
    { name: 'Fasting Blood Glucose', value: '94', unit: 'mg/dL', ref: '70 - 100' },
    { name: 'HbA1c (Glycated Hemoglobin)', value: '5.4', unit: '%', ref: '< 5.7' },
    { name: 'Total Cholesterol', value: '182', unit: 'mg/dL', ref: '< 200' },
    { name: 'TSH (Thyroid Stimulating Hormone)', value: '2.1', unit: 'µIU/mL', ref: '0.4 - 4.0' },
];

export const BrandingA4PreviewModal: React.FC<BrandingA4PreviewModalProps> = ({
    isOpen,
    onClose,
    labName = 'Diagnostic Laboratory',
    headerImage,
    footerImage,
    showHeader,
    showFooter,
    headerHeightMm,
    footerHeightMm,
    topMarginMm,
    bottomMarginMm,
    onHeaderHeightChange,
    onFooterHeightChange,
    onTopMarginChange,
    onBottomMarginChange,
    recommendedHeaderHeightMm,
    recommendedFooterHeightMm,
    onApplyRecommendedHeader,
    onApplyRecommendedFooter,
}) => {
    const [showGuides, setShowGuides] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const headerOverlap = showHeader && topMarginMm < headerHeightMm;
    const footerOverlap = showFooter && bottomMarginMm < footerHeightMm;

    return (
        <div
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col lg:flex-row overflow-hidden"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {/* Main A4 Stage (scaled to screen height) */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-0 min-w-0 relative">
                {/* Top floating bar */}
                <div className="w-full max-w-[900px] flex items-center justify-between gap-3 mb-2 text-white">
                    <div className="flex items-center gap-2 min-w-0">
                        <Maximize2 className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span className="text-sm font-bold truncate">A4 Report Preview</span>
                        <span className="hidden sm:inline-block text-[11px] text-slate-300 bg-white/10 px-2 py-0.5 rounded-full">
                            210 × 297 mm · Scaled to screen
                        </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowGuides((v) => !v)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                                showGuides
                                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                                    : 'bg-white/10 text-slate-200 border border-white/15 hover:bg-white/15'
                            }`}
                        >
                            {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            Guides
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                            aria-label="Close preview"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Proper A4 Sheet */}
                <div
                    className="relative bg-white shadow-2xl rounded-[2px] overflow-hidden select-none shrink-0"
                    style={{
                        height: 'calc(100vh - 68px)',
                        maxHeight: 'calc(100vh - 68px)',
                        aspectRatio: `${A4_WIDTH_MM} / ${A4_HEIGHT_MM}`,
                        maxWidth: 'calc(100% - 8px)',
                    }}
                >
                    {/* Header Region */}
                    {showHeader && (
                        <div
                            className={`absolute inset-x-0 top-0 flex items-center justify-center ${
                                showGuides ? 'border-b border-dashed border-cyan-500/80 bg-cyan-50/20' : ''
                            }`}
                            style={{ height: pctY(headerHeightMm) }}
                        >
                            {headerImage ? (
                                <img
                                    src={headerImage}
                                    alt="Header Preview"
                                    className="w-full h-full object-contain block"
                                />
                            ) : (
                                <div className="w-full h-full flex flex-col justify-center px-[7%] bg-slate-50 border-b border-slate-200">
                                    <div className="text-[clamp(10px,1.8vh,18px)] font-extrabold text-slate-800 truncate">
                                        {labName}
                                    </div>
                                    <div className="text-[clamp(7px,1vh,10px)] text-slate-500">
                                        No header banner uploaded — default text header
                                    </div>
                                </div>
                            )}
                            {showGuides && (
                                <span className="absolute right-1.5 bottom-1 px-1.5 py-0.5 text-[9px] font-bold bg-cyan-600/90 text-white rounded">
                                    Header {headerHeightMm} mm
                                </span>
                            )}
                        </div>
                    )}

                    {/* Body Content Safe Area */}
                    <div
                        className={`absolute overflow-hidden ${
                            showGuides
                                ? headerOverlap || footerOverlap
                                    ? 'border border-dashed border-rose-500 bg-rose-50/10'
                                    : 'border border-dashed border-emerald-500/70'
                                : ''
                        }`}
                        style={{
                            top: pctY(topMarginMm),
                            bottom: pctY(bottomMarginMm),
                            left: pctX(BODY_SIDE_MARGIN_MM),
                            right: pctX(BODY_SIDE_MARGIN_MM),
                        }}
                    >
                        {showGuides && (
                            <div className="flex items-center justify-between px-2 py-0.5 text-[9px] font-bold">
                                <span className={headerOverlap ? 'text-rose-600' : 'text-emerald-700'}>
                                    Top Margin {topMarginMm} mm {headerOverlap ? '(overlaps header!)' : ''}
                                </span>
                                <span className={footerOverlap ? 'text-rose-600' : 'text-emerald-700'}>
                                    Bottom Margin {bottomMarginMm} mm {footerOverlap ? '(overlaps footer!)' : ''}
                                </span>
                            </div>
                        )}

                        {/* Mock Patient Details & Results */}
                        <div className="p-[2.5%] space-y-[2.2%] opacity-85">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 p-[2.2%] rounded border border-slate-200 bg-slate-50 text-[clamp(7px,1.05vh,10px)] text-slate-700">
                                <div>
                                    <span className="text-slate-400">Patient:</span> <strong>Sample Patient</strong>
                                </div>
                                <div>
                                    <span className="text-slate-400">Order ID:</span> <strong>ORD-2026-001</strong>
                                </div>
                                <div>
                                    <span className="text-slate-400">Age / Gender:</span> 34 Y / Female
                                </div>
                                <div>
                                    <span className="text-slate-400">Reported:</span> Today, 02:30 PM
                                </div>
                            </div>

                            <div className="border-t border-b border-slate-200 py-1">
                                <div className="grid grid-cols-12 text-[clamp(6px,0.95vh,9px)] font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-200">
                                    <div className="col-span-6">Investigation</div>
                                    <div className="col-span-2 text-right">Result</div>
                                    <div className="col-span-2 text-center">Unit</div>
                                    <div className="col-span-2 text-right">Ref. Range</div>
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {MOCK_ROWS.map((row) => (
                                        <div
                                            key={row.name}
                                            className="grid grid-cols-12 py-[1.1%] text-[clamp(6.5px,1vh,9.5px)] text-slate-700"
                                        >
                                            <div className="col-span-6 font-medium truncate">{row.name}</div>
                                            <div className="col-span-2 text-right font-bold text-slate-900">{row.value}</div>
                                            <div className="col-span-2 text-center text-slate-500">{row.unit}</div>
                                            <div className="col-span-2 text-right text-slate-500">{row.ref}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-[2%] flex justify-end">
                                <div className="text-right text-[clamp(6.5px,0.95vh,9px)] text-slate-500">
                                    <div className="h-5 w-24 border-b border-slate-300 ml-auto mb-0.5" />
                                    <div className="font-bold text-slate-700">Authorized Pathologist</div>
                                    <div>MD (Pathology)</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Region */}
                    {showFooter && (
                        <div
                            className={`absolute inset-x-0 bottom-0 flex items-center justify-center ${
                                showGuides ? 'border-t border-dashed border-indigo-500/80 bg-indigo-50/20' : ''
                            }`}
                            style={{ height: pctY(footerHeightMm) }}
                        >
                            {footerImage ? (
                                <img
                                    src={footerImage}
                                    alt="Footer Preview"
                                    className="w-full h-full object-contain block"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-end px-[6%] text-[clamp(7px,1vh,9px)] text-slate-400">
                                    No footer banner uploaded — default timestamp footer
                                </div>
                            )}
                            {showGuides && (
                                <span className="absolute right-1.5 top-1 px-1.5 py-0.5 text-[9px] font-bold bg-indigo-600/90 text-white rounded">
                                    Footer {footerHeightMm} mm
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Side Control Panel */}
            <div className="w-full lg:w-72 bg-slate-900 text-slate-100 border-t lg:border-t-0 lg:border-l border-slate-800 p-4 flex flex-col gap-4 overflow-y-auto shrink-0">
                <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Live Layout Controls</h4>
                    <button
                        type="button"
                        onClick={onClose}
                        className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        aria-label="Close preview"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {(headerOverlap || footerOverlap) && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-[11px] flex gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                        <span>
                            {headerOverlap && 'Top margin is smaller than header height. '}
                            {footerOverlap && 'Bottom margin is smaller than footer height. '}
                            Report text may overlap your banner.
                        </span>
                    </div>
                )}

                {/* Header Sliders */}
                <div className="space-y-3 p-3 rounded-xl bg-slate-800/70 border border-slate-700/80">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-cyan-300">Header</span>
                        {recommendedHeaderHeightMm && onApplyRecommendedHeader && (
                            <button
                                type="button"
                                onClick={onApplyRecommendedHeader}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30"
                            >
                                Fit ({recommendedHeaderHeightMm} mm)
                            </button>
                        )}
                    </div>
                    <SliderRow
                        label="Header Height"
                        value={headerHeightMm}
                        min={10}
                        max={100}
                        onChange={onHeaderHeightChange}
                    />
                    <SliderRow
                        label="Top Margin Clearance"
                        value={topMarginMm}
                        min={0}
                        max={120}
                        onChange={onTopMarginChange}
                    />
                </div>

                {/* Footer Sliders */}
                <div className="space-y-3 p-3 rounded-xl bg-slate-800/70 border border-slate-700/80">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-300">Footer</span>
                        {recommendedFooterHeightMm && onApplyRecommendedFooter && (
                            <button
                                type="button"
                                onClick={onApplyRecommendedFooter}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30"
                            >
                                Fit ({recommendedFooterHeightMm} mm)
                            </button>
                        )}
                    </div>
                    <SliderRow
                        label="Footer Height"
                        value={footerHeightMm}
                        min={10}
                        max={80}
                        onChange={onFooterHeightChange}
                    />
                    <SliderRow
                        label="Bottom Margin Clearance"
                        value={bottomMarginMm}
                        min={0}
                        max={100}
                        onChange={onBottomMarginChange}
                    />
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                    Images use proportional <strong className="text-slate-200">contain</strong> scaling in the PDF so logos and text are never stretched.
                </p>

                <button
                    type="button"
                    onClick={onClose}
                    className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
                >
                    <Check className="w-4 h-4" />
                    Done Previewing
                </button>
            </div>
        </div>
    );
};

interface SliderRowProps {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({ label, value, min, max, onChange }) => (
    <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300">{label}</span>
            <span className="font-mono font-semibold text-white">{value} mm</span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
        />
    </div>
);

export default BrandingA4PreviewModal;
