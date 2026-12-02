import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Plus, Stethoscope, X } from 'lucide-react';
import { createReferringDoctor, getReferringDoctors } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import type { ReferringDoctor } from '../../types';

interface ReferringDoctorSelectProps {
    organizationId: number;
    value: string;
    selectedDoctorId: number | null;
    onChange: (doctorName: string, doctorId: number | null) => void;
    required?: boolean;
    id?: string;
    placeholder?: string;
}

export const ReferringDoctorSelect: React.FC<ReferringDoctorSelectProps> = ({
    organizationId,
    value,
    selectedDoctorId,
    onChange,
    required = false,
    id = 'ref-doctor',
    placeholder = 'Type referring doctor name to search or create...',
}) => {
    const { addNotification } = useNotifications();
    const containerRef = useRef<HTMLDivElement>(null);

    const [doctors, setDoctors] = useState<ReferringDoctor[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!organizationId || organizationId <= 0) return;

        let cancelled = false;
        setIsLoading(true);
        getReferringDoctors(organizationId)
            .then((list) => {
                if (!cancelled) {
                    setDoctors((list || []).filter((d) => d.isActive !== false));
                }
            })
            .catch((err) => {
                console.error('Failed to load referring doctors:', err);
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [organizationId]);

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    const trimmedQuery = value.trim();

    const filteredDoctors = useMemo(() => {
        if (!trimmedQuery) return doctors;
        const q = trimmedQuery.toLowerCase();
        return doctors.filter(
            (doc) =>
                doc.doctorName.toLowerCase().includes(q) ||
                (doc.clinicName && doc.clinicName.toLowerCase().includes(q))
        );
    }, [doctors, trimmedQuery]);

    const exactMatch = useMemo(() => {
        if (!trimmedQuery) return null;
        const q = trimmedQuery.toLowerCase();
        return doctors.find((doc) => doc.doctorName.trim().toLowerCase() === q) || null;
    }, [doctors, trimmedQuery]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.value;
        const nextTrimmed = nextValue.trim().toLowerCase();
        const match = nextTrimmed
            ? doctors.find((doc) => doc.doctorName.trim().toLowerCase() === nextTrimmed)
            : undefined;
        onChange(nextValue, match ? match.id : null);
        setIsOpen(true);
    };

    const handleSelectDoctor = (doc: ReferringDoctor) => {
        onChange(doc.doctorName, doc.id);
        setIsOpen(false);
    };

    const handleCreateDoctor = async () => {
        if (!trimmedQuery || isCreating) return;
        setIsCreating(true);
        try {
            const created = await createReferringDoctor(organizationId, {
                doctorName: trimmedQuery,
                commissionPercent: 0,
                isActive: true,
            });
            setDoctors((prev) => {
                const exists = prev.some((d) => d.id === created.id);
                return exists ? prev : [created, ...prev];
            });
            onChange(created.doctorName, created.id);
            setIsOpen(false);
            addNotification({
                type: 'success',
                title: 'Referring Doctor Added',
                message: `${created.doctorName} saved to Master Settings.`,
                duration: 3500,
            });
        } catch (err: any) {
            addNotification({
                type: 'error',
                title: 'Failed to Add Doctor',
                message: err?.message || 'Could not create referring doctor.',
                duration: 4000,
            });
        } finally {
            setIsCreating(false);
        }
    };

    const handleClear = () => {
        onChange('', null);
        setIsOpen(true);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            setIsOpen(false);
        }
    };

    const hasError = required && trimmedQuery === '';

    return (
        <div ref={containerRef} className="relative">
            <div className="relative">
                <Stethoscope className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="text"
                    id={id}
                    value={value}
                    onChange={handleInputChange}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                    required={required}
                    placeholder={placeholder}
                    className={`w-full pl-10 pr-16 py-2.5 border-2 rounded-lg shadow-sm focus:ring-2 focus:ring-cyan-500 transition-all hover:border-gray-300 ${
                        hasError
                            ? 'border-red-300 focus:border-red-500'
                            : 'border-gray-200 focus:border-cyan-500'
                    }`}
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {isLoading && <Loader2 className="w-4 h-4 text-cyan-600 animate-spin" />}
                    {value && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Clear referring doctor"
                            className="p-1 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        aria-label="Toggle referring doctor list"
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
                    >
                        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto py-1">
                    {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => {
                            const isSelected = selectedDoctorId === doc.id;
                            return (
                                <button
                                    key={doc.id}
                                    type="button"
                                    onClick={() => handleSelectDoctor(doc)}
                                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-cyan-50/70 transition-colors ${
                                        isSelected ? 'bg-cyan-50 text-cyan-900' : 'text-slate-700'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold truncate">{doc.doctorName}</p>
                                        {doc.clinicName && (
                                            <p className="text-xs text-slate-500 truncate">{doc.clinicName}</p>
                                        )}
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 text-cyan-600 flex-shrink-0" />}
                                </button>
                            );
                        })
                    ) : (
                        <div className="px-3.5 py-2.5 text-xs text-slate-500">
                            {trimmedQuery
                                ? `No existing referring doctor matches "${trimmedQuery}".`
                                : 'No referring doctors registered yet. Type a name to create one.'}
                        </div>
                    )}

                    {trimmedQuery && !exactMatch && (
                        <button
                            type="button"
                            onClick={handleCreateDoctor}
                            disabled={isCreating}
                            className="w-full px-3.5 py-2.5 text-left flex items-center gap-2 border-t border-slate-100 bg-emerald-50/60 hover:bg-emerald-100/70 text-emerald-800 text-sm font-semibold transition-colors disabled:opacity-60"
                        >
                            {isCreating ? (
                                <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
                            ) : (
                                <Plus className="w-4 h-4 flex-shrink-0" />
                            )}
                            <span className="truncate">
                                {isCreating ? 'Creating...' : `Create "${trimmedQuery}" as new referring doctor`}
                            </span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default ReferringDoctorSelect;
