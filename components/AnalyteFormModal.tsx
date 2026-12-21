import React, { useState, useEffect } from 'react';
import type { Analyte, Unit } from '../types';
import { addUnit } from '../services/api';

interface AnalyteFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (analyteData: any) => void;
    analyte: Analyte | null;
    analyteOptions?: Analyte[];
    units?: Unit[];
    organizationId?: number;
    onUnitCreated?: (unit: Unit) => void;
}

const AnalyteFormModal: React.FC<AnalyteFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    analyte,
    units = [],
    organizationId,
    onUnitCreated,
}) => {
    const [formState, setFormState] = useState({
        analyteId: '',
        name: '',
        code: '',
        bioReference: '',
        unitId: '',
        method: '',
        resultType: 'Numeric',
        decimalPlaces: '',
    });
    const [showNewUnitForm, setShowNewUnitForm] = useState(false);
    const [newUnitName, setNewUnitName] = useState('');
    const [newUnitUcum, setNewUnitUcum] = useState('');
    const [unitError, setUnitError] = useState('');
    const [isCreatingUnit, setIsCreatingUnit] = useState(false);

    useEffect(() => {
        if (isOpen && analyte) {
            setFormState({
                analyteId: analyte.id.toString(),
                name: analyte.name || '',
                code: analyte.code || '',
                bioReference: analyte.bioReference || '',
                unitId: analyte.unitId != null ? analyte.unitId.toString() : '',
                method: analyte.method || '',
                resultType: analyte.resultType || 'Numeric',
                decimalPlaces: analyte.decimalPlaces != null ? analyte.decimalPlaces.toString() : '',
            });
        } else {
            setFormState({
                analyteId: '',
                name: '',
                code: '',
                bioReference: '',
                unitId: '',
                method: '',
                resultType: 'Numeric',
                decimalPlaces: '',
            });
        }
        setShowNewUnitForm(false);
        setNewUnitName('');
        setNewUnitUcum('');
        setUnitError('');
    }, [analyte, isOpen]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prevState => ({ ...prevState, [name]: value }));
    };

    const handleCreateUnit = async () => {
        const trimmedName = newUnitName.trim();
        const trimmedUcum = newUnitUcum.trim() || trimmedName;
        if (!trimmedName) {
            setUnitError('Unit name is required.');
            return;
        }
        setUnitError('');
        setIsCreatingUnit(true);
        try {
            const created = await addUnit({
                organizationId: organizationId || undefined,
                name: trimmedName,
                ucumCode: trimmedUcum,
            });
            onUnitCreated?.(created);
            setFormState(prev => ({ ...prev, unitId: created.id.toString() }));
            setShowNewUnitForm(false);
            setNewUnitName('');
            setNewUnitUcum('');
        } catch (err: any) {
            setUnitError(err?.message || 'Failed to create unit.');
        } finally {
            setIsCreatingUnit(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            analyteId: formState.analyteId ? parseInt(formState.analyteId, 10) : undefined,
            name: formState.name.trim(),
            bioReference: formState.bioReference,
            unitId: formState.unitId ? parseInt(formState.unitId, 10) : null,
            method: formState.method.trim() || null,
            resultType: formState.resultType || 'Numeric',
            decimalPlaces: formState.decimalPlaces !== '' ? parseInt(formState.decimalPlaces, 10) : null,
        });
    };

    if (!isOpen) {
        return null;
    }

    const inputClass = "mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-cyan-500 focus:border-cyan-500 text-sm";
    const buttonClass = "px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-cyan-500";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white p-6 rounded-xl shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
                <h2 className="text-xl font-bold text-gray-800 mb-5">{analyte ? 'Edit Organization Analyte' : 'Add New Organization Analyte'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {analyte && (
                            <div>
                                <label htmlFor="analyteId" className="block text-sm font-medium text-gray-700">Analyte ID</label>
                                <input
                                    type="text"
                                    name="analyteId"
                                    id="analyteId"
                                    value={formState.analyteId}
                                    readOnly
                                    disabled
                                    className={`${inputClass} bg-gray-100`}
                                />
                            </div>
                        )}
                        <div className={analyte ? '' : 'sm:col-span-2'}>
                            <label htmlFor="code" className="block text-sm font-medium text-gray-700">Code (System Generated)</label>
                            <input
                                type="text"
                                name="code"
                                id="code"
                                value={analyte ? formState.code : 'Auto-generated (e.g. ANL-XXXX-001)'}
                                readOnly
                                disabled
                                className={`${inputClass} bg-gray-100 text-gray-500 cursor-not-allowed`}
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">Analyte Name</label>
                        <input
                            type="text"
                            name="name"
                            id="name"
                            value={formState.name}
                            onChange={handleInputChange}
                            required
                            className={inputClass}
                            placeholder="e.g., Glucose"
                        />
                    </div>
                    <div>
                        <div className="flex items-center justify-between">
                            <label htmlFor="unitId" className="block text-sm font-medium text-gray-700">Unit</label>
                            <button
                                type="button"
                                onClick={() => setShowNewUnitForm(v => !v)}
                                className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 cursor-pointer"
                            >
                                {showNewUnitForm ? 'Cancel' : '+ New Unit'}
                            </button>
                        </div>
                        <select
                            name="unitId"
                            id="unitId"
                            value={formState.unitId}
                            onChange={handleInputChange}
                            className={inputClass}
                        >
                            <option value="">— No Unit —</option>
                            {units.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.name}{u.ucumCode && u.ucumCode !== u.name ? ` (${u.ucumCode})` : ''}
                                </option>
                            ))}
                        </select>
                        {showNewUnitForm && (
                            <div className="mt-2 p-3 bg-cyan-50 border border-cyan-200 rounded-lg space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        placeholder="Unit name (e.g. mg/dL)"
                                        value={newUnitName}
                                        onChange={(e) => setNewUnitName(e.target.value)}
                                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                                    />
                                    <input
                                        type="text"
                                        placeholder="UCUM code (optional)"
                                        value={newUnitUcum}
                                        onChange={(e) => setNewUnitUcum(e.target.value)}
                                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                                    />
                                </div>
                                {unitError && <p className="text-[11px] text-rose-600">{unitError}</p>}
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleCreateUnit}
                                        disabled={isCreatingUnit}
                                        className="px-3 py-1 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold rounded-md disabled:opacity-50 cursor-pointer"
                                    >
                                        {isCreatingUnit ? 'Adding...' : 'Add & Select Unit'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                    <div>
                        <label htmlFor="method" className="block text-sm font-medium text-gray-700">Testing Method</label>
                        <input
                            type="text"
                            name="method"
                            id="method"
                            value={formState.method}
                            onChange={handleInputChange}
                            className={inputClass}
                            placeholder="e.g., GOD-POD, Hexokinase, CLIA"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="resultType" className="block text-sm font-medium text-gray-700">Result Type</label>
                            <select
                                name="resultType"
                                id="resultType"
                                value={formState.resultType}
                                onChange={handleInputChange}
                                className={inputClass}
                            >
                                <option value="Numeric">Numeric</option>
                                <option value="Text">Text</option>
                                <option value="Coded">Coded</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="decimalPlaces" className="block text-sm font-medium text-gray-700">Decimal Places</label>
                            <input
                                type="number"
                                name="decimalPlaces"
                                id="decimalPlaces"
                                min={0}
                                max={6}
                                value={formState.decimalPlaces}
                                onChange={handleInputChange}
                                className={inputClass}
                                placeholder="e.g., 2"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="bioReference" className="block text-sm font-medium text-gray-700">Bio. Reference</label>
                        <input
                            type="text"
                            name="bioReference"
                            id="bioReference"
                            value={formState.bioReference}
                            onChange={handleInputChange}
                            className={inputClass}
                            placeholder="e.g., 70-110 mg/dL"
                        />
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 cursor-pointer">Cancel</button>
                        <button type="submit" className={`${buttonClass} cursor-pointer`}>
                            {analyte ? 'Update Analyte' : 'Add Analyte'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AnalyteFormModal;
