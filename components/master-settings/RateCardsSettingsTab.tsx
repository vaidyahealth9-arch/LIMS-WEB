import React, { useEffect, useState } from 'react';
import { getRateCards, createRateCard, updateRateCard, deleteRateCard, type RateCardDto } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import { Tag, Plus, Trash2, Loader2, Edit2 } from 'lucide-react';

interface RateCardsSettingsTabProps {
    organizationId: number | string;
}

const CARD_TYPES: RateCardDto['cardType'][] = [
    'WALK_IN',
    'B2B_CLINIC',
    'CORPORATE',
    'REFERRAL_DOCTOR',
    'CAMP_PROMO',
];

export const RateCardsSettingsTab: React.FC<RateCardsSettingsTabProps> = ({ organizationId }) => {
    const { addNotification } = useNotifications();
    const [cards, setCards] = useState<RateCardDto[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [cardName, setCardName] = useState('');
    const [cardType, setCardType] = useState<RateCardDto['cardType']>('B2B_CLINIC');
    const [discountPercentage, setDiscountPercentage] = useState('10');
    const [editingId, setEditingId] = useState<number | null>(null);

    const loadCards = async () => {
        setIsLoading(true);
        try {
            const data = await getRateCards(organizationId);
            setCards(Array.isArray(data) ? data : []);
        } catch {
            setCards([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCards();
    }, [organizationId]);

    const resetForm = () => {
        setEditingId(null);
        setCardName('');
        setCardType('B2B_CLINIC');
        setDiscountPercentage('10');
    };

    const handleStartEdit = (card: RateCardDto) => {
        setEditingId(card.id);
        setCardName(card.cardName);
        setCardType(card.cardType);
        setDiscountPercentage(String(card.discountPercentage ?? 0));
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!cardName.trim()) return;
        setIsSaving(true);
        try {
            if (editingId != null) {
                await updateRateCard(editingId, {
                    cardName: cardName.trim(),
                    cardType,
                    discountPercentage: Number(discountPercentage || 0),
                });
                addNotification({ type: 'success', title: 'Rate Card Updated', message: `${cardName} updated.` });
            } else {
                await createRateCard(organizationId, {
                    cardName: cardName.trim(),
                    cardType,
                    discountPercentage: Number(discountPercentage || 0),
                    isActive: true,
                });
                addNotification({ type: 'success', title: 'Rate Card Added', message: `${cardName} created.` });
            }
            resetForm();
            await loadCards();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Failed to Save Rate Card', message: err?.message || 'Error saving rate card.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleToggleActive = async (card: RateCardDto) => {
        try {
            await updateRateCard(card.id, { isActive: !card.isActive });
            await loadCards();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Update Failed', message: err?.message || 'Could not update status.' });
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteRateCard(id);
            addNotification({ type: 'success', title: 'Rate Card Deleted', message: 'Rate card removed.' });
            await loadCards();
        } catch (err: any) {
            addNotification({ type: 'error', title: 'Delete Failed', message: err?.message || 'Could not delete rate card.' });
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900">B2B, Corporate &amp; Referral Rate Cards</h3>
                    <p className="text-xs text-slate-500 mt-1">
                        Define tiered pricing &amp; partner discount cards while preserving immutable line-item price snapshots on every bill.
                    </p>
                </div>

                <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Rate Card Name</label>
                        <input type="text" required value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="e.g. Corporate Partner 15%" className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
                    </div>
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tier Type</label>
                        <select value={cardType} onChange={(e) => setCardType(e.target.value as RateCardDto['cardType'])} className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                            {CARD_TYPES.map((t) => (
                                <option key={t} value={t}>{t.replace('_', ' ')}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Discount (%)</label>
                        <input type="number" min="0" max="100" step="0.5" value={discountPercentage} onChange={(e) => setDiscountPercentage(e.target.value)} className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
                    </div>
                    <div className="flex items-end gap-2">
                        <button type="submit" disabled={isSaving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 cursor-pointer disabled:opacity-50">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId != null ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                            {editingId != null ? 'Update' : 'Add Rate Card'}
                        </button>
                        {editingId != null && (
                            <button type="button" onClick={resetForm} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100 cursor-pointer">
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                {isLoading ? (
                    <div className="py-8 text-center text-xs text-slate-500">Loading rate cards...</div>
                ) : cards.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                        <Tag className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        No B2B or referral rate cards configured yet.
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                                <th className="px-4 py-3">Card Name</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Discount</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {cards.map((c) => (
                                <tr key={c.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-semibold text-slate-900">{c.cardName}</td>
                                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 font-medium text-[11px]">{c.cardType.replace('_', ' ')}</span></td>
                                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">{c.discountPercentage}%</td>
                                    <td className="px-4 py-3">
                                        <button type="button" onClick={() => handleToggleActive(c)} className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer ${c.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                            {c.isActive ? 'Active' : 'Inactive'}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <button type="button" onClick={() => handleStartEdit(c)} className="p-1.5 rounded-lg text-cyan-700 hover:bg-cyan-50 cursor-pointer mr-1" title="Edit">
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button type="button" onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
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
    );
};

export default RateCardsSettingsTab;
