import React, { useState } from 'react';
import type { RangeTier } from '../../../types';
import { Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface MultiTierEditorProps {
    tiers: RangeTier[];
    onChange: (tiers: RangeTier[]) => void;
    mode: 'MULTI_TIER' | 'SEMI_QUANTITATIVE';
}

export const MultiTierEditor: React.FC<MultiTierEditorProps> = ({ tiers, onChange, mode }) => {
    const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

    const updateTier = (idx: number, patch: Partial<RangeTier>) => {
        const next = tiers.map((t, i) => (i === idx ? { ...t, ...patch } : t));
        onChange(next);
    };

    const addTier = () => {
        onChange([
            ...tiers,
            mode === 'SEMI_QUANTITATIVE'
                ? { operator: 'EQ', label: '', flag: 'H' }
                : { operator: 'BETWEEN', min: null, max: null, label: '', flag: 'H', priority: 'Priority' },
        ]);
    };

    const removeTier = (idx: number) => {
        onChange(tiers.filter((_, i) => i !== idx));
        if (expandedIdx === idx) setExpandedIdx(null);
    };

    return (
        <div className="space-y-2 bg-white border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    {mode === 'SEMI_QUANTITATIVE' ? 'Ordered Grade Scale' : 'Decision Tiers & Auto-Synced Rules'}
                </span>
                <button
                    type="button"
                    onClick={addTier}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                >
                    <Plus className="w-3.5 h-3.5" /> Add {mode === 'SEMI_QUANTITATIVE' ? 'Grade' : 'Tier'}
                </button>
            </div>

            {tiers.map((tier, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg p-2 bg-slate-50/70 space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                        {mode === 'MULTI_TIER' && (
                            <>
                                <select
                                    value={tier.operator}
                                    onChange={(e) => updateTier(idx, { operator: e.target.value as RangeTier['operator'] })}
                                    className="col-span-2 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                                >
                                    <option value="BETWEEN">Between</option>
                                    <option value="LT">&lt;</option>
                                    <option value="LTE">≤</option>
                                    <option value="GT">&gt;</option>
                                    <option value="GTE">≥</option>
                                </select>
                                {(tier.operator === 'BETWEEN' || tier.operator === 'GT' || tier.operator === 'GTE') && (
                                    <input
                                        type="number"
                                        step="any"
                                        value={tier.min ?? ''}
                                        onChange={(e) => updateTier(idx, { min: e.target.value === '' ? null : Number(e.target.value) })}
                                        placeholder="Min"
                                        className="col-span-2 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                                    />
                                )}
                                {(tier.operator === 'BETWEEN' || tier.operator === 'LT' || tier.operator === 'LTE') && (
                                    <input
                                        type="number"
                                        step="any"
                                        value={tier.max ?? ''}
                                        onChange={(e) => updateTier(idx, { max: e.target.value === '' ? null : Number(e.target.value) })}
                                        placeholder="Max"
                                        className="col-span-2 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                                    />
                                )}
                            </>
                        )}
                        <input
                            type="text"
                            value={tier.label}
                            onChange={(e) => updateTier(idx, { label: e.target.value })}
                            placeholder={mode === 'SEMI_QUANTITATIVE' ? 'Grade (e.g. Trace, 1+)' : 'Category (e.g. Pre-Diabetic)'}
                            className={`${mode === 'SEMI_QUANTITATIVE' ? 'col-span-7' : 'col-span-3'} px-2 py-1 text-xs bg-white border border-slate-200 rounded-md`}
                        />
                        <select
                            value={tier.flag}
                            onChange={(e) => updateTier(idx, { flag: e.target.value as RangeTier['flag'] })}
                            className="col-span-2 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md font-semibold"
                        >
                            <option value="N">Normal (N)</option>
                            <option value="L">Low (L)</option>
                            <option value="H">High (H)</option>
                            <option value="LL">Crit Low (LL)</option>
                            <option value="HH">Crit High (HH)</option>
                        </select>
                        <div className="col-span-1 flex items-center justify-end gap-1">
                            {mode === 'MULTI_TIER' && tier.flag !== 'N' && (
                                <button
                                    type="button"
                                    onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                                    title="Attach Clinical Interpretation"
                                    className="p-1 rounded text-cyan-700 hover:bg-cyan-50 cursor-pointer"
                                >
                                    {expandedIdx === idx ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => removeTier(idx)}
                                className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Remove"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    {mode === 'MULTI_TIER' && expandedIdx === idx && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
                            <input
                                type="text"
                                value={tier.autoComment || ''}
                                onChange={(e) => updateTier(idx, { autoComment: e.target.value })}
                                placeholder="Key Finding (auto-synced to rule)"
                                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                            />
                            <input
                                type="text"
                                value={tier.clinicalContext || ''}
                                onChange={(e) => updateTier(idx, { clinicalContext: e.target.value })}
                                placeholder="Possible Reasons (optional)"
                                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                            />
                            <input
                                type="text"
                                value={tier.reflexActionText || ''}
                                onChange={(e) => updateTier(idx, { reflexActionText: e.target.value })}
                                placeholder="Next Steps / Reflex Action"
                                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                            />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
