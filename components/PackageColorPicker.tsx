import React, { useState } from 'react';
import { Check, Palette, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
    DEFAULT_PACKAGE_COLOR,
    PACKAGE_COLOR_PRESETS,
    getPackageAccent,
    hexToRgb,
    normalizeHexColor,
    rgbToHex,
} from '../utils/packageColors';

interface PackageColorPickerProps {
    value: string;
    packageName?: string;
    onChange: (hex: string) => void;
}

export const PackageColorPicker: React.FC<PackageColorPickerProps> = ({
    value,
    packageName,
    onChange,
}) => {
    const activeHex = normalizeHexColor(value) || DEFAULT_PACKAGE_COLOR;
    const isPreset = PACKAGE_COLOR_PRESETS.some((p) => p.hex === activeHex);
    const [showRgbPanel, setShowRgbPanel] = useState(!isPreset);

    const accent = getPackageAccent(activeHex);
    const rgb = hexToRgb(activeHex);
    const isDefault = activeHex === DEFAULT_PACKAGE_COLOR;
    const previewLabel = packageName?.trim() || 'Sample Package';

    const handleRgbChange = (channel: 'r' | 'g' | 'b', rawValue: string) => {
        const parsed = rawValue === '' ? 0 : Number(rawValue);
        if (Number.isNaN(parsed)) return;
        const next = { ...rgb, [channel]: parsed };
        onChange(rgbToHex(next.r, next.g, next.b));
    };

    return (
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-slate-500" />
                    Highlight Colour
                    <span className="text-[11px] font-normal text-slate-400">
                        (Highlighted when selecting packages)
                    </span>
                </label>
                {!isDefault && (
                    <button
                        type="button"
                        onClick={() => onChange(DEFAULT_PACKAGE_COLOR)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 transition-colors"
                    >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                    </button>
                )}
            </div>

            {/* 10 Preset Color Dots + Custom RGB Toggle */}
            <div className="flex flex-wrap items-center gap-2">
                {PACKAGE_COLOR_PRESETS.map((preset) => {
                    const selected = activeHex === preset.hex;
                    const presetAccent = getPackageAccent(preset.hex);
                    return (
                        <button
                            key={preset.hex}
                            type="button"
                            title={preset.name}
                            aria-label={`Select ${preset.name} (${preset.hex})`}
                            aria-pressed={selected}
                            onClick={() => onChange(preset.hex)}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer border-2 ${
                                selected ? 'scale-110 border-slate-900 shadow-sm' : 'border-white hover:scale-105 shadow-xs'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                        >
                            {selected && (
                                <Check
                                    className="w-3.5 h-3.5 stroke-[3]"
                                    style={{ color: presetAccent.textOnAccent }}
                                />
                            )}
                        </button>
                    );
                })}

                <button
                    type="button"
                    onClick={() => setShowRgbPanel((prev) => !prev)}
                    aria-expanded={showRgbPanel}
                    className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                        showRgbPanel || !isPreset
                            ? 'border-slate-800 bg-white text-slate-800 shadow-xs'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                    title="Add custom colour using RGB"
                >
                    <span
                        className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: activeHex }}
                    />
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Custom RGB</span>
                </button>
            </div>

            {/* Custom RGB Inputs */}
            {showRgbPanel && (
                <div className="flex flex-wrap items-center gap-2.5 p-2.5 rounded-lg bg-white border border-slate-200">
                    <label
                        className="inline-flex items-center gap-1.5 cursor-pointer"
                        title="Pick colour visually"
                    >
                        <input
                            type="color"
                            value={activeHex}
                            onChange={(e) => onChange(e.target.value.toUpperCase())}
                            className="w-6 h-6 p-0 border-0 bg-transparent cursor-pointer rounded"
                        />
                    </label>

                    {(['r', 'g', 'b'] as const).map((ch) => (
                        <label key={ch} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                            <span className="uppercase text-slate-500">{ch}</span>
                            <input
                                type="number"
                                min={0}
                                max={255}
                                value={rgb[ch]}
                                onChange={(e) => handleRgbChange(ch, e.target.value)}
                                aria-label={`RGB ${ch.toUpperCase()} value`}
                                className="w-14 h-7 px-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                            />
                        </label>
                    ))}

                    <span className="ml-auto text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        rgb({rgb.r}, {rgb.g}, {rgb.b}) · {activeHex}
                    </span>
                </div>
            )}

            {/* Live Preview */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="text-slate-400 font-medium">Preview:</span>
                <span
                    className="px-2.5 py-1 rounded-lg font-semibold border bg-white inline-flex items-center gap-1.5"
                    style={{
                        borderColor: accent.softBorder,
                        color: '#1E293B',
                    }}
                >
                    <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: accent.hex }}
                    />
                    {previewLabel}
                </span>
                <span
                    className="px-2.5 py-1 rounded-lg font-semibold border inline-flex items-center gap-1.5 shadow-xs"
                    style={{
                        backgroundColor: accent.hex,
                        borderColor: accent.hex,
                        color: accent.textOnAccent,
                        boxShadow: accent.ringShadow,
                    }}
                >
                    <Check className="w-3 h-3 shrink-0" />
                    {previewLabel} (Selected)
                </span>
            </div>
        </div>
    );
};

export default PackageColorPicker;
