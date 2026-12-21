import React, { useState, useEffect } from 'react';
import type { Analyte, Unit } from '../../types';
import { addOrUpdateAnalyteForOrganization, getAllUnits } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import AnalyteFormModal from '../AnalyteFormModal';
import ReferenceRangesModal from './ReferenceRangesModal';
import InterpretationRulesModal from './InterpretationRulesModal';
import DataTable, { DataTableColumn } from '../common/DataTable';
import { Beaker, Search, Plus, Edit2, SlidersHorizontal, Sparkles } from 'lucide-react';

interface AnalytesSettingsTabProps {
    analytes: Analyte[];
    organizationId: number;
    onRefresh: () => void;
}

export const AnalytesSettingsTab: React.FC<AnalytesSettingsTabProps> = ({
    analytes,
    organizationId,
    onRefresh,
}) => {
    const { addNotification } = useNotifications();
    const [searchQuery, setSearchQuery] = useState('');
    const [isAnalyteModalOpen, setIsAnalyteModalOpen] = useState(false);
    const [editingAnalyte, setEditingAnalyte] = useState<Analyte | null>(null);
    const [rangesAnalyte, setRangesAnalyte] = useState<Analyte | null>(null);
    const [rulesAnalyte, setRulesAnalyte] = useState<Analyte | null>(null);
    const [units, setUnits] = useState<Unit[]>([]);

    useEffect(() => {
        getAllUnits()
            .then((data) => setUnits(Array.isArray(data) ? data : []))
            .catch(() => setUnits([]));
    }, []);

    const filteredAnalytes = analytes.filter((analyte) => {
        const query = searchQuery.toLowerCase();
        return (
            (analyte.name || '').toLowerCase().includes(query) ||
            (analyte.code || '').toLowerCase().includes(query) ||
            (analyte.bioReference || '').toLowerCase().includes(query)
        );
    });

    const handleOpenAddAnalyte = () => {
        setEditingAnalyte(null);
        setIsAnalyteModalOpen(true);
    };

    const handleOpenEditAnalyte = (analyte: Analyte) => {
        setEditingAnalyte(analyte);
        setIsAnalyteModalOpen(true);
    };

    const handleSaveAnalyte = async (analyteData: any) => {
        try {
            await addOrUpdateAnalyteForOrganization(String(organizationId), analyteData);
            const matchedAnalyte = analytes.find((c) => c.id === analyteData.analyteId);
            const analyteLabel = matchedAnalyte?.name || analyteData.name || `ID ${analyteData.analyteId}`;
            addNotification({
                type: 'success',
                title: 'Analyte Saved',
                message: `Analyte ${analyteLabel} has been saved.`,
            });
            setIsAnalyteModalOpen(false);
            setEditingAnalyte(null);
            onRefresh();
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Save Analyte',
                message: err?.message || 'Unable to save analyte configuration.',
            });
        }
    };

    return (
        <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">Analytes & Biological Reference Intervals</h3>
                            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-100 text-cyan-800">
                                {analytes.length} Analytes
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Add analytes, configure LOINC/test codes, biological reference intervals, and unit pricing for your lab.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenAddAnalyte}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-semibold rounded-xl hover:from-cyan-700 hover:to-teal-700 shadow-sm transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Analyte
                    </button>
                </div>

                <div className="relative mt-6">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Search analytes by name, code, or biological reference..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 outline-none transition-colors"
                    />
                </div>
            </div>

            {/* Analytes Table */}
            <DataTable
                className="rounded-2xl border-slate-200/80 shadow-xs"
                columns={[
                    {
                        key: 'name',
                        header: 'Analyte Name',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-semibold text-slate-900 text-xs',
                        filterValue: (analyte) => analyte.name,
                        render: (analyte) => analyte.name,
                    },
                    {
                        key: 'code',
                        header: 'Code',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 font-mono text-slate-600 text-xs',
                        filterValue: (analyte) => analyte.code || 'N/A',
                        render: (analyte) => analyte.code || 'N/A',
                    },
                    {
                        key: 'unitName',
                        header: 'Unit',
                        headerClassName: 'px-4 py-3.5',
                        cellClassName: 'px-4 py-4 font-mono text-slate-700 text-xs',
                        filterValue: (analyte) => analyte.unitName || '—',
                        render: (analyte) => analyte.unitName || '—',
                    },
                    {
                        key: 'method',
                        header: 'Method',
                        headerClassName: 'px-4 py-3.5',
                        cellClassName: 'px-4 py-4 text-slate-600 text-xs',
                        filterValue: (analyte) => analyte.method || '—',
                        render: (analyte) => analyte.method || '—',
                    },
                    {
                        key: 'bioReference',
                        header: 'Bio Reference',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4 text-slate-600 max-w-md text-xs',
                        filterValue: (analyte) => analyte.bioReference || '—',
                        render: (analyte) => analyte.bioReference || '—',
                    },
                    {
                        key: 'actions',
                        header: 'Actions',
                        align: 'right',
                        headerClassName: 'px-6 py-3.5',
                        cellClassName: 'px-6 py-4',
                        filterable: false,
                        sortable: false,
                        render: (analyte) => (
                            <div className="inline-flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRulesAnalyte(analyte)}
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold border border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
                                    title="Configure clinical interpretation rules"
                                >
                                    <Sparkles className="w-3 h-3" />
                                    Rules
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRangesAnalyte(analyte)}
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                                    title="Manage age & gender-specific reference intervals"
                                >
                                    <SlidersHorizontal className="w-3 h-3" />
                                    Ranges
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleOpenEditAnalyte(analyte)}
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-cyan-50 hover:text-cyan-800 hover:border-cyan-200 transition-colors cursor-pointer"
                                >
                                    <Edit2 className="w-3 h-3" />
                                    Edit
                                </button>
                            </div>
                        ),
                    },
                ] as DataTableColumn<Analyte>[]}
                rows={filteredAnalytes}
                rowKey={(analyte) => String(analyte.id)}
                emptyState={
                    <div className="text-center py-12 text-slate-400 text-xs">
                        <Beaker className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        No analytes match your search.
                    </div>
                }
            />

            <AnalyteFormModal
                isOpen={isAnalyteModalOpen}
                onClose={() => {
                    setIsAnalyteModalOpen(false);
                    setEditingAnalyte(null);
                }}
                onSave={handleSaveAnalyte}
                analyte={editingAnalyte}
                analyteOptions={[...analytes].sort((a, b) => a.name.localeCompare(b.name))}
                units={units}
                organizationId={organizationId}
                onUnitCreated={(created) => setUnits((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))}
            />

            <ReferenceRangesModal
                isOpen={!!rangesAnalyte}
                onClose={() => setRangesAnalyte(null)}
                analyte={rangesAnalyte}
                organizationId={organizationId}
            />

            <InterpretationRulesModal
                isOpen={!!rulesAnalyte}
                onClose={() => setRulesAnalyte(null)}
                organizationId={organizationId}
                analyte={rulesAnalyte}
                analytes={analytes}
            />
        </div>
    );
};

export default AnalytesSettingsTab;
