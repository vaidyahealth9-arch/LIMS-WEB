import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Analyte, InterpretationRule, OrganizationTest } from '../../types';
import {
    getInterpretationRules,
    createInterpretationRule,
    updateInterpretationRule,
    deleteInterpretationRule,
} from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { X, Plus, Trash2, Edit2, Sparkles, Loader2 } from 'lucide-react';

interface InterpretationRulesModalProps {
    isOpen: boolean;
    onClose: () => void;
    organizationId: number;
    orgTest?: OrganizationTest | null;
    analyte?: Analyte | null;
    analytes: Analyte[];
}

const emptyForm = {
    analyteId: '',
    conditionExpression: '',
    classification: '',
    autoComment: '',
    reflexActionText: '',
    priority: 'Routine',
};

export const InterpretationRulesModal: React.FC<InterpretationRulesModalProps> = ({
    isOpen,
    onClose,
    organizationId,
    orgTest,
    analyte,
    analytes,
}) => {
    const { addNotification } = useNotifications();
    const [rules, setRules] = useState<InterpretationRule[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    const testId = orgTest?.test?.id || orgTest?.testId;
    const analyteId = analyte?.id;

    const loadRules = async () => {
        if (!testId && !analyteId) return;
        setIsLoading(true);
        try {
            const data = await getInterpretationRules(
                String(organizationId),
                testId ? String(testId) : undefined,
                analyteId ? String(analyteId) : undefined
            );
            setRules(Array.isArray(data) ? data.filter((r) => !!r.conditionExpression || !!r.id) : []);
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Load Rules',
                message: err?.message || 'Could not fetch interpretation rules.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && (testId || analyteId)) {
            setEditingId(null);
            const defaultAnalyte = analyteId || orgTest?.test?.testAnalytes?.[0]?.analyte?.id || analytes[0]?.id || '';
            setForm({ ...emptyForm, analyteId: defaultAnalyte ? String(defaultAnalyte) : '' });
            loadRules();
        }
    }, [isOpen, testId, analyteId]);

    if (!isOpen || (!orgTest && !analyte)) return null;

    const handleEdit = (rule: InterpretationRule) => {
        setEditingId(rule.id || null);
        setForm({
            analyteId: rule.analyteId ? String(rule.analyteId) : '',
            conditionExpression: rule.conditionExpression || '',
            classification: rule.classification || '',
            autoComment: rule.autoComment || '',
            reflexActionText: rule.reflexActionText || '',
            priority: rule.priority || 'Routine',
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.analyteId || !form.conditionExpression.trim()) {
            addNotification({ type: 'error', title: 'Validation', message: 'Analyte and Condition Expression are required.' });
            return;
        }
        setIsSaving(true);
        try {
            if (editingId) {
                await updateInterpretationRule(editingId, {
                    classification: form.classification.trim(),
                    autoComment: form.autoComment.trim(),
                    reflexActionText: form.reflexActionText.trim(),
                    priority: form.priority,
                });
            } else {
                await createInterpretationRule({
                    organizationId,
                    analyteId: Number(form.analyteId),
                    conditionExpression: form.conditionExpression.trim(),
                    classification: form.classification.trim(),
                    autoComment: form.autoComment.trim(),
                    reflexActionText: form.reflexActionText.trim(),
                    priority: form.priority,
                });
            }
            addNotification({
                type: 'success',
                title: editingId ? 'Rule Updated' : 'Rule Added',
                message: 'Clinical interpretation rule saved.',
            });
            setEditingId(null);
            setForm((prev) => ({ ...emptyForm, analyteId: prev.analyteId }));
            await loadRules();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Save Failed', message: err?.message || 'Unable to save rule.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (ruleId?: number) => {
        if (!ruleId) return;
        try {
            await deleteInterpretationRule(ruleId);
            addNotification({ type: 'success', title: 'Rule Deleted', message: 'Interpretation rule removed.' });
            await loadRules();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Delete Failed', message: err?.message || 'Unable to delete rule.' });
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <Sparkles className="w-5 h-5 text-teal-400" />
                        <div>
                            <h3 className="text-sm font-bold">Interpretation Rules — {orgTest.test?.testName}</h3>
                            <p className="text-[11px] text-slate-400">Auto-comment &amp; reflex suggestions evaluated during result entry</p>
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
                                {editingId ? 'Edit Organization Rule' : 'Add Interpretation Rule'}
                            </span>
                            {editingId && (
                                <button type="button" onClick={() => { setEditingId(null); setForm((p) => ({ ...emptyForm, analyteId: p.analyteId })); }} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Analyte</label>
                                <select value={form.analyteId} disabled={!!editingId} onChange={(e) => setForm({ ...form, analyteId: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg disabled:opacity-60">
                                    <option value="">Select Analyte</option>
                                    {analytes.map((a) => (
                                        <option key={a.id} value={a.id}>{a.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Condition (e.g. &gt; 6.5, H, BETWEEN 4 AND 6)</label>
                                <input type="text" value={form.conditionExpression} disabled={!!editingId} onChange={(e) => setForm({ ...form, conditionExpression: e.target.value })} placeholder="> 6.5 or H" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg disabled:opacity-60" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Classification</label>
                                <input type="text" value={form.classification} onChange={(e) => setForm({ ...form, classification: e.target.value })} placeholder="Diabetic Range" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Priority</label>
                                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg">
                                    <option value="Info">Info</option>
                                    <option value="Routine">Routine</option>
                                    <option value="Priority">Priority</option>
                                    <option value="STAT">STAT</option>
                                    <option value="Critical">Critical</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Auto Comment</label>
                                <input type="text" value={form.autoComment} onChange={(e) => setForm({ ...form, autoComment: e.target.value })} placeholder="Suggests elevated glycemic control..." className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reflex Action (Optional)</label>
                                <input type="text" value={form.reflexActionText} onChange={(e) => setForm({ ...form, reflexActionText: e.target.value })} placeholder="Repeat fasting glucose / HbA1c" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <button type="submit" disabled={isSaving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50">
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                {editingId ? 'Update Rule' : 'Add Rule'}
                            </button>
                        </div>
                    </form>

                    {isLoading ? (
                        <div className="py-8 text-center text-xs text-slate-500">Loading interpretation rules...</div>
                    ) : rules.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                            No interpretation rules configured for this test yet.
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                                    <th className="px-3 py-2.5">Analyte</th>
                                    <th className="px-3 py-2.5">Condition</th>
                                    <th className="px-3 py-2.5">Classification</th>
                                    <th className="px-3 py-2.5">Auto Comment</th>
                                    <th className="px-3 py-2.5">Priority</th>
                                    <th className="px-3 py-2.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rules.map((r, idx) => (
                                    <tr key={r.id || idx} className="hover:bg-slate-50">
                                        <td className="px-3 py-2.5 font-semibold text-slate-900">{r.analyteName || `Analyte #${r.analyteId}`}</td>
                                        <td className="px-3 py-2.5 font-mono text-cyan-800">{r.conditionExpression || '—'}</td>
                                        <td className="px-3 py-2.5">{r.classification || '—'}</td>
                                        <td className="px-3 py-2.5 text-slate-600 max-w-xs truncate">{r.autoComment || '—'}</td>
                                        <td className="px-3 py-2.5"><span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-[10px]">{r.priority || 'Routine'}</span></td>
                                        <td className="px-3 py-2.5 text-right space-x-1">
                                            {r.id && r.ruleSource !== 'Global' && (
                                                <>
                                                    <button type="button" onClick={() => handleEdit(r)} className="p-1.5 rounded-lg text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 cursor-pointer" title="Edit">
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </>
                                            )}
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

export default InterpretationRulesModal;
