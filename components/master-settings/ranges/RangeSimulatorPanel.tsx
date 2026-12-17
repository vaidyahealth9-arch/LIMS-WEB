import React, { useState } from 'react';
import type { RangeTier, RangeType, ReferenceRangeSimulateResponse } from '../../../types';
import { simulateReferenceRange } from '../../../services/api';
import { FlaskConical, Loader2 } from 'lucide-react';

interface RangeSimulatorPanelProps {
    analyteId: number;
    organizationId?: number;
    rangeType: RangeType;
    lowValue: string;
    highValue: string;
    criticalLow: string;
    criticalHigh: string;
    tiers: RangeTier[];
    titerThreshold: string;
    expectedText: string;
    textRange: string;
}

export const RangeSimulatorPanel: React.FC<RangeSimulatorPanelProps> = ({
    analyteId,
    organizationId,
    rangeType,
    lowValue,
    highValue,
    criticalLow,
    criticalHigh,
    tiers,
    titerThreshold,
    expectedText,
    textRange,
}) => {
    const [sampleValue, setSampleValue] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReferenceRangeSimulateResponse | null>(null);

    const handleTest = async () => {
        if (!sampleValue.trim()) return;
        setLoading(true);
        try {
            const res = await simulateReferenceRange({
                analyteId,
                organizationId,
                sampleValue: sampleValue.trim(),
                rangeType,
                lowValue: lowValue !== '' ? Number(lowValue) : null,
                highValue: highValue !== '' ? Number(highValue) : null,
                criticalLow: criticalLow !== '' ? Number(criticalLow) : null,
                criticalHigh: criticalHigh !== '' ? Number(criticalHigh) : null,
                tiers,
                titerThreshold: titerThreshold !== '' ? Number(titerThreshold) : null,
                expectedText: expectedText.trim() || null,
                textRange: textRange.trim() || null,
            });
            setResult(res);
        } finally {
            setLoading(false);
        }
    };

    const flagStyle = result?.flag === 'HH' || result?.flag === 'LL'
        ? 'bg-rose-100 text-rose-800 border-rose-300'
        : result?.abnormal
            ? 'bg-amber-100 text-amber-800 border-amber-300'
            : 'bg-emerald-100 text-emerald-800 border-emerald-300';

    return (
        <div className="bg-slate-900 text-white rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-teal-400" />
                    <span className="text-xs font-bold tracking-wide uppercase">Live Range Simulator</span>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={sampleValue}
                        onChange={(e) => setSampleValue(e.target.value)}
                        placeholder="Sample value (e.g. 6.2, 1:160, 2+)"
                        className="px-2.5 py-1 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white placeholder:text-slate-400 w-52"
                    />
                    <button
                        type="button"
                        onClick={handleTest}
                        disabled={loading || !sampleValue.trim()}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                        Test Value
                    </button>
                </div>
            </div>

            {result && (
                <div className="bg-slate-800/90 rounded-lg p-2.5 flex items-center justify-between gap-4 flex-wrap text-xs">
                    <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full border font-bold text-[11px] ${flagStyle}`}>
                            {result.flag} • {result.categoryLabel}
                        </span>
                        {result.matchedRangeText && (
                            <span className="text-slate-300">Ref: {result.matchedRangeText}</span>
                        )}
                    </div>
                    {result.autoComment && (
                        <p className="text-slate-200 text-[11px] w-full border-t border-slate-700 pt-1.5 mt-1">
                            {result.autoComment}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};
