import React, { useEffect, useState } from 'react';
import { Plus, Trash2, MessageSquareText, Loader2, Edit2 } from 'lucide-react';
import {
    getRemarkPresets,
    createRemarkPreset,
    updateRemarkPreset,
    deleteRemarkPreset,
    type OrganizationRemarkPreset,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';

const CATEGORIES = ['CLINICAL', 'SAMPLE_QUALITY', 'REPEAT', 'METHODOLOGY'];

const RemarkPresetsSettingsTab: React.FC = () => {
    const { addNotification } = useNotifications();
    const [presets, setPresets] = useState<OrganizationRemarkPreset[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [category, setCategory] = useState('CLINICAL');
    const [label, setLabel] = useState('');
    const [remarkText, setRemarkText] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);

    const loadPresets = async () => {
        setLoading(true);
        try {
            const data = await getRemarkPresets(false);
            setPresets(data);
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Could not load preset remarks.' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPresets();
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setCategory('CLINICAL');
        setLabel('');
        setRemarkText('');
    };

    const handleStartEdit = (preset: OrganizationRemarkPreset) => {
        setEditingId(preset.id);
        setCategory(preset.category || 'CLINICAL');
        setLabel(preset.label || '');
        setRemarkText(preset.remarkText || '');
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!label.trim() || !remarkText.trim()) {
            addNotification({ type: 'error', title: 'Validation', message: 'Chip label and remark text are required.' });
            return;
        }
        setSaving(true);
        try {
            if (editingId != null) {
                await updateRemarkPreset(editingId, { category, label: label.trim(), remarkText: remarkText.trim() });
                addNotification({ type: 'success', title: 'Updated', message: 'Quick preset remark updated.' });
            } else {
                await createRemarkPreset({ category, label: label.trim(), remarkText: remarkText.trim() });
                addNotification({ type: 'success', title: 'Saved', message: 'Quick preset remark added.' });
            }
            resetForm();
            await loadPresets();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Failed', message: err?.message || 'Could not save preset.' });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (preset: OrganizationRemarkPreset) => {
        try {
            await updateRemarkPreset(preset.id, { isActive: !preset.isActive });
            await loadPresets();
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Could not update preset status.' });
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteRemarkPreset(id);
            addNotification({ type: 'success', title: 'Deleted', message: 'Preset remark removed.' });
            await loadPresets();
        } catch {
            addNotification({ type: 'error', title: 'Error', message: 'Could not delete preset.' });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2.5">
                <MessageSquareText className="w-5 h-5 text-cyan-600" />
                <div>
                    <h2 className="text-base font-bold text-slate-900">Quick Preset Remarks</h2>
                    <p className="text-xs text-slate-500">
                        1-click remark chips available to technicians and pathologists during result verification.
                    </p>
                </div>
            </div>

            <form onSubmit={handleCreate} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>{c.replace('_', ' ')}</option>
                            ))}
                        </select>
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Short Chip Label (e.g. Correlate Clinically)</label>
                        <input
                            type="text"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            placeholder="Correlate Clinically"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Remark Text Inserted on Report</label>
                    <textarea
                        rows={2}
                        value={remarkText}
                        onChange={(e) => setRemarkText(e.target.value)}
                        placeholder="Please correlate findings with patient symptoms and current medications."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                </div>
                <div className="flex justify-end gap-2">
                    {editingId != null && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : editingId != null ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        {editingId != null ? 'Update Preset Remark' : 'Add Preset Remark'}
                    </button>
                </div>
            </form>

            {loading ? (
                <div className="py-8 text-center text-xs text-slate-500">Loading presets...</div>
            ) : presets.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    No quick preset remarks configured yet. Add your first chip above.
                </div>
            ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
                    {presets.map((p) => (
                        <div key={p.id} className="p-3.5 flex items-start justify-between gap-4 hover:bg-slate-50">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                                        {p.label}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-400 uppercase">{p.category}</span>
                                </div>
                                <p className="text-xs text-slate-700">{p.remarkText}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => handleToggleActive(p)}
                                    className={`px-2 py-0.5 text-[11px] font-semibold rounded ${p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                                >
                                    {p.isActive ? 'Active' : 'Disabled'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleStartEdit(p)}
                                    className="p-1.5 text-cyan-700 hover:bg-cyan-50 rounded-lg cursor-pointer"
                                    title="Edit"
                                >
                                    <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(p.id)}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                    title="Delete"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default RemarkPresetsSettingsTab;
