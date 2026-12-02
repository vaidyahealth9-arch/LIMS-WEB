import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Analyte, ReferenceRange } from '../../types';
import {
    getReferenceRangesByAnalyte,
    addReferenceRange,
    updateReferenceRange,
    deleteReferenceRange,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { X, Plus, Trash2, Edit2, SlidersHorizontal, Loader2 } from 'lucide-react';

interface ReferenceRangesModalProps {
    isOpen: boolean;
    onClose: () => void;
    analyte: Analyte | null;
}

const emptyForm = {
    gender: 'all',
    minAgeYears: '',
    maxAgeYears: '',
    minAgeDays: '',
    maxAgeDays: '',
    lowValue: '',
    highValue: '',
    criticalLow: '',
    criticalHigh: '',
    textRange: '',
};

export const ReferenceRangesModal: React.FC<ReferenceRangesModalProps> = ({
    isOpen,
    onClose,
    analyte,
}) => {
    const { addNotification } = useNotifications();
    const [ranges, setRanges] = useState<ReferenceRange[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    const loadRanges = async () => {
        if (!analyte?.id) return;
        setIsLoading(true);
        try {
            const data = await getReferenceRangesByAnalyte(analyte.id);
            setRanges(Array.isArray(data) ? data : []);
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Load Ranges',
                message: err?.message || 'Could not fetch structured reference ranges.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && analyte?.id) {
            setEditingId(null);
            setForm(emptyForm);
            loadRanges();
        }
    }, [isOpen, analyte?.id]);

    if (!isOpen || !analyte) return null;

    const handleEdit = (r: ReferenceRange) => {
        setEditingId(r.id);
        setForm({
            gender: r.gender || 'all',
            minAgeYears: r.minAgeYears !== undefined && r.minAgeYears !== null ? String(r.minAgeYears) : '',
            maxAgeYears: r.maxAgeYears !== undefined && r.maxAgeYears !== null ? String(r.maxAgeYears) : '',
            minAgeDays: r.minAgeDays !== undefined && r.minAgeDays !== null ? String(r.minAgeDays) : '',
            maxAgeDays: r.maxAgeDays !== undefined && r.maxAgeDays !== null ? String(r.maxAgeDays) : '',
            lowValue: r.lowValue !== undefined && r.lowValue !== null ? String(r.lowValue) : '',
            highValue: r.highValue !== undefined && r.highValue !== null ? String(r.highValue) : '',
            criticalLow: r.criticalLow !== undefined && r.criticalLow !== null ? String(r.criticalLow) : '',
            criticalHigh: r.criticalHigh !== undefined && r.criticalHigh !== null ? String(r.criticalHigh) : '',
            textRange: r.textRange || '',
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const payload = {
            analyteId: analyte.id,
            gender: form.gender === 'all' ? null : form.gender,
            minAgeYears: form.minAgeYears !== '' ? Number(form.minAgeYears) : null,
            maxAgeYears: form.maxAgeYears !== '' ? Number(form.maxAgeYears) : null,
            minAgeDays: form.minAgeDays !== '' ? Number(form.minAgeDays) : null,
            maxAgeDays: form.maxAgeDays !== '' ? Number(form.maxAgeDays) : null,
            lowValue: form.lowValue !== '' ? Number(form.lowValue) : null,
            highValue: form.highValue !== '' ? Number(form.highValue) : null,
            criticalLow: form.criticalLow !== '' ? Number(form.criticalLow) : null,
            criticalHigh: form.criticalHigh !== '' ? Number(form.criticalHigh) : null,
            textRange: form.textRange.trim() || null,
        };
        try {
            if (editingId) {
                await updateReferenceRange(editingId, payload);
            } else {
                await addReferenceRange(payload);
            }
            addNotification({
                type: 'success',
                title: editingId ? 'Range Updated' : 'Range Added',
                message: `Reference interval saved for ${analyte.name}.`,
            });
            setEditingId(null);
            setForm(emptyForm);
            await loadRanges();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Save Failed',
                message: err?.message || 'Unable to save reference range.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteReferenceRange(id);
            addNotification({ type: 'success', title: 'Range Deleted', message: 'Reference interval removed.' });
            await loadRanges();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Delete Failed', message: err?.message || 'Unable to delete range.' });
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <SlidersHorizontal className="w-5 h-5 text-cyan-400" />
                        <div>
                            <h3 className="text-sm font-bold">Biological Reference Ranges — {analyte.name}</h3>
                            <p className="text-[11px] text-slate-400">Age &amp; gender-specific intervals evaluated automatically during result entry</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-6">
                    <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                {editingId ? 'Edit Reference Interval' : 'Add Reference Interval'}
                            </span>
                            {editingId && (
                                <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gender</label>
                                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg">
                                    <option value="all">All</option>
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
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Low</label>
                                <input type="number" step="any" value={form.lowValue} onChange={(e) => setForm({ ...form, lowValue: e.target.value })} placeholder="12.0" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">High</label>
                                <input type="number" step="any" value={form.highValue} onChange={(e) => setForm({ ...form, highValue: e.target.value })} placeholder="16.0" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Display Text</label>
                                <input type="text" value={form.textRange} onChange={(e) => setForm({ ...form, textRange: e.target.value })} placeholder="12.0 - 16.0 g/dL" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Min Age (Days, Neonatal)</label>
                                <input type="number" min="0" value={form.minAgeDays} onChange={(e) => setForm({ ...form, minAgeDays: e.target.value })} placeholder="Optional" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Max Age (Days, Neonatal)</label>
                                <input type="number" min="0" value={form.maxAgeDays} onChange={(e) => setForm({ ...form, maxAgeDays: e.target.value })} placeholder="Optional" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-rose-700 mb-1">Critical Low (LL)</label>
                                <input type="number" step="any" value={form.criticalLow} onChange={(e) => setForm({ ...form, criticalLow: e.target.value })} placeholder="Panic Low" className="w-full px-2.5 py-1.5 text-xs bg-white border border-rose-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-rose-700 mb-1">Critical High (HH)</label>
                                <input type="number" step="any" value={form.criticalHigh} onChange={(e) => setForm({ ...form, criticalHigh: e.target.value })} placeholder="Panic High" className="w-full px-2.5 py-1.5 text-xs bg-white border border-rose-200 rounded-lg" />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <button type="submit" disabled={isSaving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50">
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                {editingId ? 'Update Range' : 'Add Range'}
                            </button>
                        </div>
                    </form>

                    {isLoading ? (
                        <div className="py-8 text-center text-xs text-slate-500">Loading reference intervals...</div>
                    ) : ranges.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                            No structured age/gender reference ranges configured yet. Add one above.
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                                    <th className="px-3 py-2.5">Gender</th>
                                    <th className="px-3 py-2.5">Age</th>
                                    <th className="px-3 py-2.5">Normal (L–H)</th>
                                    <th className="px-3 py-2.5">Critical (LL–HH)</th>
                                    <th className="px-3 py-2.5">Display Text</th>
                                    <th className="px-3 py-2.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {ranges.map((r) => (
                                    <tr key={r.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2.5 capitalize font-medium">{r.gender || 'All'}</td>
                                        <td className="px-3 py-2.5 font-mono">
                                            {r.minAgeDays != null || r.maxAgeDays != null
                                                ? `${r.minAgeDays ?? 0}–${r.maxAgeDays ?? '∞'} d`
                                                : `${r.minAgeYears ?? 0}–${r.maxAgeYears ?? '∞'} y`}
                                        </td>
                                        <td className="px-3 py-2.5 font-mono">{r.lowValue ?? '—'} – {r.highValue ?? '—'}</td>
                                        <td className="px-3 py-2.5 font-mono text-rose-700">{r.criticalLow ?? '—'} / {r.criticalHigh ?? '—'}</td>
                                        <td className="px-3 py-2.5 text-slate-600">{r.textRange || '—'}</td>
                                        <td className="px-3 py-2.5 text-right space-x-1.5">
                                            <button type="button" onClick={() => handleEdit(r)} className="p-1.5 rounded-lg text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 cursor-pointer" title="Edit">
                                                <Edit2 className="w-3.5 h-3.5" />
                                            </button>
                                            <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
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
