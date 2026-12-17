import React, { useEffect, useState } from 'react';
import { Loader2, Lock, Save, UserCheck } from 'lucide-react';
import type { Encounter, PatientRegistrationResponse } from '../../types';
import { getEncounterById, getPatientById, updateEncounterReferringDoctor, updatePatient } from '../../services/api';
import { useNotifications } from '../../services/NotificationContext';
import ReferringDoctorSelect from '../common/ReferringDoctorSelect';

interface EncounterDetailsTabProps {
    encounter: Encounter;
    canEdit: boolean;
    onDetailsSaved: () => Promise<void> | void;
}

interface DetailsFormState {
    firstName: string;
    middleName: string;
    lastName: string;
    gender: 'male' | 'female' | 'other' | 'unknown';
    dateOfBirth: string;
    contactPhone: string;
    contactEmail: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    postalCode: string;
    referenceDoctor: string;
    referringDoctorId: number | null;
}

const buildInitialForm = (encounter: Encounter, patient?: PatientRegistrationResponse | null): DetailsFormState => ({
    firstName: patient?.firstName || '',
    middleName: patient?.middleName || '',
    lastName: patient?.lastName || '',
    gender: (patient?.gender as DetailsFormState['gender']) || 'male',
    dateOfBirth: patient?.dateOfBirth || '',
    contactPhone: patient?.contactPhone || '',
    contactEmail: patient?.contactEmail || '',
    addressLine1: patient?.addressLine1 || '',
    addressLine2: patient?.addressLine2 || '',
    city: patient?.city || '',
    state: patient?.state || '',
    postalCode: patient?.postalCode || '',
    referenceDoctor: encounter.referenceDoctor || '',
    referringDoctorId: encounter.referringDoctorId ?? null,
});

const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed';

export const EncounterDetailsTab: React.FC<EncounterDetailsTabProps> = ({
    encounter,
    canEdit,
    onDetailsSaved,
}) => {
    const { addNotification } = useNotifications();
    const [patient, setPatient] = useState<PatientRegistrationResponse | null>(null);
    const [resolvedPatientId, setResolvedPatientId] = useState<number | null>(encounter.patientId ?? null);
    const [form, setForm] = useState<DetailsFormState>(() => buildInitialForm(encounter));
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const organizationId = patient?.organizationId || Number(localStorage.getItem('organizationId') || 0);

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        const loadDetails = async () => {
            try {
                let targetPatientId = encounter.patientId;
                if (!targetPatientId) {
                    const detail = await getEncounterById(String(encounter.id));
                    targetPatientId = detail.patientId;
                }
                if (!targetPatientId) {
                    throw new Error('Unable to resolve patient ID for this encounter.');
                }
                if (!cancelled) {
                    setResolvedPatientId(targetPatientId);
                }
                const data = await getPatientById(targetPatientId);
                if (!cancelled) {
                    setPatient(data);
                    setForm(buildInitialForm(encounter, data));
                }
            } catch (err) {
                if (!cancelled) {
                    addNotification({
                        type: 'error',
                        title: 'Failed to Load Patient Details',
                        message: err instanceof Error ? err.message : 'Unable to fetch patient record',
                        persist: false,
                    });
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        void loadDetails();
        return () => {
            cancelled = true;
        };
    }, [encounter.id, encounter.patientId, encounter.referenceDoctor, encounter.referringDoctorId, addNotification]);

    const handleField = <K extends keyof DetailsFormState>(key: K, value: DetailsFormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canEdit || isSaving) return;

        if (!form.firstName.trim()) {
            addNotification({ type: 'error', title: 'Validation Error', message: 'First name is required.', persist: false });
            return;
        }
        if (!form.dateOfBirth) {
            addNotification({ type: 'error', title: 'Validation Error', message: 'Date of birth is required.', persist: false });
            return;
        }
        if (form.contactPhone.trim() && !/^[0-9]{10}$/.test(form.contactPhone.trim())) {
            addNotification({ type: 'error', title: 'Validation Error', message: 'Phone number must be 10 digits.', persist: false });
            return;
        }
        if (!form.referenceDoctor.trim()) {
            addNotification({ type: 'error', title: 'Validation Error', message: 'Referring doctor is required.', persist: false });
            return;
        }

        if (!resolvedPatientId) {
            addNotification({ type: 'error', title: 'Update Failed', message: 'Patient ID is not available for this encounter.', persist: false });
            return;
        }

        setIsSaving(true);
        try {
            const updatedPatient = await updatePatient(resolvedPatientId, {
                firstName: form.firstName.trim(),
                middleName: form.middleName.trim() || undefined,
                lastName: form.lastName.trim() || undefined,
                gender: form.gender,
                dateOfBirth: form.dateOfBirth,
                contactPhone: form.contactPhone.trim() || undefined,
                contactEmail: form.contactEmail.trim() || undefined,
                addressLine1: form.addressLine1.trim() || undefined,
                addressLine2: form.addressLine2.trim() || undefined,
                city: form.city.trim() || undefined,
                state: form.state.trim() || undefined,
                postalCode: form.postalCode.trim() || undefined,
            });
            setPatient(updatedPatient);

            const doctorChanged =
                form.referenceDoctor.trim() !== (encounter.referenceDoctor || '').trim() ||
                form.referringDoctorId !== (encounter.referringDoctorId ?? null);

            if (doctorChanged) {
                await updateEncounterReferringDoctor(encounter.id, {
                    referenceDoctor: form.referenceDoctor.trim(),
                    referringDoctorId: form.referringDoctorId,
                });
            }

            await onDetailsSaved();
            addNotification({
                type: 'success',
                title: 'Details Updated',
                message: 'Patient demographics and referring doctor details have been saved.',
                persist: false,
            });
        } catch (err) {
            addNotification({
                type: 'error',
                title: 'Update Failed',
                message: err instanceof Error ? err.message : 'Unable to save details',
                persist: false,
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-8 flex items-center justify-center gap-2 text-sm text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
                Loading patient details...
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {!canEdit && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                    <Lock className="w-4 h-4 shrink-0" />
                    Read-only view — only Admin or Receptionist can edit patient and referring doctor details.
                </div>
            )}

            {/* Read-only Identifiers */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Identifiers (Read-Only)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200">
                        <span className="block text-[11px] font-semibold text-slate-500">MRN / Patient ID</span>
                        <span className="font-mono font-semibold text-cyan-700">{patient?.localMrnValue || encounter.mrnId}</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200">
                        <span className="block text-[11px] font-semibold text-slate-500">ABHA ID</span>
                        <span className="font-mono text-slate-700">{patient?.abhaId || 'Not Linked'}</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-200">
                        <span className="block text-[11px] font-semibold text-slate-500">ABDM Status</span>
                        <span className="text-slate-700">{patient?.abdmLinkStatus || 'NOT_LINKED'}</span>
                    </div>
                </div>
            </div>

            {/* Encounter Referring Doctor */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Referring Doctor <span className="text-red-500">*</span>
                </label>
                {canEdit && organizationId > 0 ? (
                    <ReferringDoctorSelect
                        organizationId={organizationId}
                        value={form.referenceDoctor}
                        selectedDoctorId={form.referringDoctorId}
                        onChange={(name, doctorId) => {
                            setForm((prev) => ({ ...prev, referenceDoctor: name, referringDoctorId: doctorId }));
                        }}
                        required
                    />
                ) : (
                    <input type="text" value={form.referenceDoctor} disabled className={inputClass} />
                )}
            </div>

            {/* Patient Demographics */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-cyan-600" />
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Patient Demographics</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">First Name *</label>
                        <input type="text" value={form.firstName} onChange={(e) => handleField('firstName', e.target.value)} disabled={!canEdit} required className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Middle Name</label>
                        <input type="text" value={form.middleName} onChange={(e) => handleField('middleName', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Last Name</label>
                        <input type="text" value={form.lastName} onChange={(e) => handleField('lastName', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Gender *</label>
                        <select value={form.gender} onChange={(e) => handleField('gender', e.target.value as DetailsFormState['gender'])} disabled={!canEdit} className={inputClass}>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                            <option value="unknown">Unknown</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Date of Birth *</label>
                        <input type="date" max={new Date().toISOString().split('T')[0]} value={form.dateOfBirth} onChange={(e) => handleField('dateOfBirth', e.target.value)} disabled={!canEdit} required className={inputClass} />
                    </div>
                </div>
            </div>

            {/* Contact & Address */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Contact & Address</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Phone (10 digits)</label>
                        <input type="tel" maxLength={10} value={form.contactPhone} onChange={(e) => handleField('contactPhone', e.target.value.replace(/\D/g, ''))} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                        <input type="email" value={form.contactEmail} onChange={(e) => handleField('contactEmail', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Address Line 1</label>
                        <input type="text" value={form.addressLine1} onChange={(e) => handleField('addressLine1', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Address Line 2</label>
                        <input type="text" value={form.addressLine2} onChange={(e) => handleField('addressLine2', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
                        <input type="text" value={form.city} onChange={(e) => handleField('city', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
                        <input type="text" value={form.state} onChange={(e) => handleField('state', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Postal Code</label>
                        <input type="text" value={form.postalCode} onChange={(e) => handleField('postalCode', e.target.value)} disabled={!canEdit} className={inputClass} />
                    </div>
                </div>
            </div>

            {canEdit && (
                <div className="flex justify-end pt-1">
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-cyan-700 hover:to-teal-700 disabled:opacity-60 cursor-pointer"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            )}
        </form>
    );
};
