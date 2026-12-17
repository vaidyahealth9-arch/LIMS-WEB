import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Analyte, RangeTier, RangeType, ReferenceRange } from '../../types';
import {
    getReferenceRangesByAnalyte,
    addReferenceRange,
    updateReferenceRange,
    deleteReferenceRange,
} from '../../services/api';
import { useAuth } from '../../services/AuthContext';
import { useNotifications } from '../../services/NotificationContext';
import { X, Plus, Trash2, Edit2, SlidersHorizontal, Loader2 } from 'lucide-react';
import {
    RANGE_TYPE_OPTIONS,
    DEFAULT_MULTI_TIER_ROWS,
    DEFAULT_SEMI_QUANT_GRADES,
    MultiTierEditor,
    RangeSimulatorPanel,
} from './ranges';

interface ReferenceRangesModalProps {
    isOpen: boolean;
    onClose: () => void;
    analyte: Analyte | null;
    organizationId?: number;
}

const emptyForm = {
    rangeType: 'NUMERIC_RANGE' as RangeType,
    conditionLabel: '',
    gender: 'all',
    minAgeYears: '',
    maxAgeYears: '',
    lowValue: '',
    highValue: '',
    criticalLow: '',
    criticalHigh: '',
    titerThreshold: '',
    expectedText: '',
    textRange: '',
};

export const ReferenceRangesModal: React.FC<ReferenceRangesModalProps> = ({
    isOpen,
    onClose,
    analyte,
    organizationId,
}) => {
    const { user } = useAuth();
    const { addNotification } = useNotifications();
    const [ranges, setRanges] = useState<ReferenceRange[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [customizingGlobal, setCustomizingGlobal] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [tiers, setTiers] = useState<RangeTier[]>(DEFAULT_MULTI_TIER_ROWS);

    const loadRanges = async () => {
        if (!analyte?.id) return;
        setIsLoading(true);
        try {
            const data = await getReferenceRangesByAnalyte(analyte.id, organizationId);
            setRanges(Array.isArray(data) ? data : []);
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Failed to Load Ranges', message: err?.message || 'Unable to load ranges.' });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && analyte?.id) {
            setEditingId(null);
            setCustomizingGlobal(false);
            setForm(emptyForm);
            setTiers(DEFAULT_MULTI_TIER_ROWS);
            loadRanges();
        }
    }, [isOpen, analyte?.id, organizationId]);

    if (!isOpen || !analyte) return null;

    const handleRangeTypeChange = (nextType: RangeType) => {
        setForm((p) => ({ ...p, rangeType: nextType }));
        if (nextType === 'SEMI_QUANTITATIVE') setTiers(DEFAULT_SEMI_QUANT_GRADES);
        else if (nextType === 'MULTI_TIER') setTiers(DEFAULT_MULTI_TIER_ROWS);
    };

    const handleEdit = (r: ReferenceRange) => {
        const isGlobal = r.rangeSource === 'Global' || !r.organizationId;
        const canEditGlobalDirectly = isGlobal && user?.role === 'SUPER_ADMIN';
        setEditingId(isGlobal && !canEditGlobalDirectly ? null : r.id);
        setCustomizingGlobal(isGlobal && !canEditGlobalDirectly);
        const rType = (r.rangeType || 'NUMERIC_RANGE') as RangeType;
        setForm({
            rangeType: rType,
            conditionLabel: r.conditionLabel || '',
            gender: r.gender || 'all',
            minAgeYears: r.minAgeYears != null ? String(r.minAgeYears) : '',
            maxAgeYears: r.maxAgeYears != null ? String(r.maxAgeYears) : '',
            lowValue: r.lowValue != null ? String(r.lowValue) : '',
            highValue: r.highValue != null ? String(r.highValue) : '',
            criticalLow: r.criticalLow != null ? String(r.criticalLow) : '',
            criticalHigh: r.criticalHigh != null ? String(r.criticalHigh) : '',
            titerThreshold: r.titerThreshold != null ? String(r.titerThreshold) : '',
            expectedText: r.expectedText || '',
            textRange: r.textRange || '',
        });
        if (r.tiers && r.tiers.length > 0) setTiers(r.tiers);
        else if (rType === 'SEMI_QUANTITATIVE') setTiers(DEFAULT_SEMI_QUANT_GRADES);
        else setTiers(DEFAULT_MULTI_TIER_ROWS);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const payload = {
            analyteId: analyte.id,
            organizationId: customizingGlobal || (editingId && ranges.find((r) => r.id === editingId)?.organizationId)
                ? organizationId
                : (user?.role === 'SUPER_ADMIN' ? null : organizationId),
            rangeType: form.rangeType,
            conditionLabel: form.conditionLabel.trim() || null,
            gender: form.gender === 'all' ? null : form.gender,
            minAgeYears: form.minAgeYears !== '' ? Number(form.minAgeYears) : null,
            maxAgeYears: form.maxAgeYears !== '' ? Number(form.maxAgeYears) : null,
            lowValue: form.lowValue !== '' ? Number(form.lowValue) : null,
            highValue: form.highValue !== '' ? Number(form.highValue) : null,
            criticalLow: form.criticalLow !== '' ? Number(form.criticalLow) : null,
            criticalHigh: form.criticalHigh !== '' ? Number(form.criticalHigh) : null,
            tiers: form.rangeType === 'MULTI_TIER' || form.rangeType === 'SEMI_QUANTITATIVE' ? tiers : null,
            titerThreshold: form.rangeType === 'TITER' && form.titerThreshold !== '' ? Number(form.titerThreshold) : null,
            expectedText: (form.rangeType === 'QUALITATIVE' || form.rangeType === 'SEMI_QUANTITATIVE') ? (form.expectedText.trim() || null) : null,
            textRange: form.textRange.trim() || null,
        };
        try {
            if (editingId) await updateReferenceRange(editingId, payload);
            else await addReferenceRange(payload);
            addNotification({
                type: 'success',
                title: editingId ? 'Range Updated' : customizingGlobal ? 'Lab Override Saved' : 'Range Added',
                message: `Reference range saved for ${analyte.name}.`,
            });
            setEditingId(null);
            setCustomizingGlobal(false);
            setForm(emptyForm);
            await loadRanges();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Save Failed', message: err?.message || 'Unable to save range.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteReferenceRange(id);
            addNotification({ type: 'success', title: 'Range Deleted', message: 'Reference range removed.' });
            await loadRanges();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Delete Failed', message: err?.message || 'Unable to delete range.' });
        }
    };

    const activeOpt = RANGE_TYPE_OPTIONS.find((o) => o.value === form.rangeType);

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <SlidersHorizontal className="w-5 h-5 text-teal-400" />
                        <div>
                            <h3 className="text-sm font-bold">Standardized Reference Ranges — {analyte.name}</h3>
                            <p className="text-[11px] text-slate-400">Choose a range type, configure bounds/tiers, and test live before saving</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-5">
                    <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                {editingId ? 'Edit Range' : customizingGlobal ? 'Customize Global Range for Lab' : 'Add Reference Range'}
                            </span>
                            {(editingId || customizingGlobal) && (
                                <button type="button" onClick={() => { setEditingId(null); setCustomizingGlobal(false); setForm(emptyForm); }} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
                                    Cancel Edit
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            {RANGE_TYPE_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleRangeTypeChange(opt.value)}
                                    className={`text-left p-2 rounded-xl border transition-all cursor-pointer ${
                                        form.rangeType === opt.value
                                            ? 'bg-teal-50 border-teal-600 ring-1 ring-teal-600'
                                            : 'bg-white border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="text-[11px] font-bold text-slate-900 leading-tight">{opt.label}</div>
                                    <div className="text-[10px] text-slate-500 truncate mt-0.5">{opt.example}</div>
                                </button>
                            ))}
                        </div>
                        {activeOpt && <p className="text-[11px] text-slate-600">{activeOpt.description}</p>}

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gender</label>
                                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg">
                                    <option value="all">All Genders</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Min Age (Yrs)</label>
                                <input type="number" min="0" value={form.minAgeYears} onChange={(e) => setForm({ ...form, minAgeYears: e.target.value })} placeholder="0" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Max Age (Yrs)</label>
                                <input type="number" min="0" value={form.maxAgeYears} onChange={(e) => setForm({ ...form, maxAgeYears: e.target.value })} placeholder="120" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            {form.rangeType === 'PHASE_BASED' ? (
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phase / Condition</label>
                                    <input type="text" value={form.conditionLabel} onChange={(e) => setForm({ ...form, conditionLabel: e.target.value })} placeholder="Follicular / 1st Trim / Fasting" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Display Text (Auto if blank)</label>
                                    <input type="text" value={form.textRange} onChange={(e) => setForm({ ...form, textRange: e.target.value })} placeholder="Auto-generated" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                            )}
                        </div>

                        {(form.rangeType === 'NUMERIC_RANGE' || form.rangeType === 'THRESHOLD' || form.rangeType === 'PHASE_BASED') && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Normal Low</label>
                                    <input type="number" step="any" value={form.lowValue} onChange={(e) => setForm({ ...form, lowValue: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Normal High</label>
                                    <input type="number" step="any" value={form.highValue} onChange={(e) => setForm({ ...form, highValue: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Critical Low</label>
                                    <input type="number" step="any" value={form.criticalLow} onChange={(e) => setForm({ ...form, criticalLow: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Critical High</label>
                                    <input type="number" step="any" value={form.criticalHigh} onChange={(e) => setForm({ ...form, criticalHigh: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                            </div>
                        )}

                        {form.rangeType === 'TITER' && (
                            <div className="max-w-xs">
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Significant Titer Cutoff (1 : N)</label>
                                <input type="number" min="1" value={form.titerThreshold} onChange={(e) => setForm({ ...form, titerThreshold: e.target.value })} placeholder="e.g. 80 for ≥ 1:80" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                        )}

                        {(form.rangeType === 'QUALITATIVE' || form.rangeType === 'SEMI_QUANTITATIVE') && (
                            <div className="max-w-sm">
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    {form.rangeType === 'SEMI_QUANTITATIVE' ? 'Max Normal Grade (e.g. Negative or Trace)' : 'Expected Normal Outcome'}
                                </label>
                                <input type="text" value={form.expectedText} onChange={(e) => setForm({ ...form, expectedText: e.target.value })} placeholder={form.rangeType === 'SEMI_QUANTITATIVE' ? 'Trace' : 'Negative / Clear / Absent'} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                        )}

                        {(form.rangeType === 'MULTI_TIER' || form.rangeType === 'SEMI_QUANTITATIVE') && (
                            <MultiTierEditor tiers={tiers} onChange={setTiers} mode={form.rangeType} />
                        )}

                        <RangeSimulatorPanel
                            analyteId={analyte.id}
                            organizationId={organizationId}
                            rangeType={form.rangeType}
                            lowValue={form.lowValue}
                            highValue={form.highValue}
                            criticalLow={form.criticalLow}
                            criticalHigh={form.criticalHigh}
                            tiers={tiers}
                            titerThreshold={form.titerThreshold}
                            expectedText={form.expectedText}
                            textRange={form.textRange}
                        />

                        <div className="flex justify-end">
                            <button type="submit" disabled={isSaving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50">
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                {editingId ? 'Update Range' : customizingGlobal ? 'Save Lab Override' : 'Add Range'}
                            </button>
                        </div>
                    </form>

                    {isLoading ? (
                        <div className="py-6 text-center text-xs text-slate-500">Loading reference ranges...</div>
                    ) : ranges.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">No reference ranges configured yet.</div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                                    <th className="px-3 py-2">Type</th>
                                    <th className="px-3 py-2">Demographics / Phase</th>
                                    <th className="px-3 py-2">Bounds / Display</th>
                                    <th className="px-3 py-2">Source</th>
                                    <th className="px-3 py-2 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {ranges.map((r) => {
                                    const isGlobal = r.rangeSource === 'Global' || !r.organizationId;
                                    return (
                                        <tr key={r.id} className="hover:bg-slate-50">
                                            <td className="px-3 py-2 font-semibold text-slate-800">{r.rangeType || 'NUMERIC_RANGE'}</td>
                                            <td className="px-3 py-2 text-slate-600">
                                                {(r.gender || 'All').toUpperCase()} • {r.minAgeYears ?? 0}–{r.maxAgeYears ?? 120}y
                                                {r.conditionLabel ? ` • ${r.conditionLabel}` : ''}
                                            </td>
                                            <td className="px-3 py-2 text-slate-700 max-w-sm truncate">{r.textRange || `${r.lowValue ?? '—'} – ${r.highValue ?? '—'}`}</td>
                                            <td className="px-3 py-2">
                                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${isGlobal ? 'bg-indigo-50 text-indigo-700' : 'bg-teal-50 text-teal-700'}`}>
                                                    {isGlobal ? 'Global' : 'Lab'}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                                                <button type="button" onClick={() => handleEdit(r)} className="p-1.5 rounded-lg text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 cursor-pointer" title={isGlobal ? 'Customize for Lab' : 'Edit'}>
                                                    <Edit2 className="w-3.5 h-3.5" />
                                                </button>
                                                {(!isGlobal || user?.role === 'SUPER_ADMIN') && (
                                                    <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ReferenceRangesModal;
