import React from 'react';
import { Users } from 'lucide-react';
import { Modal } from '../common';

export interface ReferringDoctorFormState {
    doctorName: string;
    clinicName: string;
    contactPhone: string;
    contactEmail: string;
    mciRegNo: string;
    commissionPercent: number;
    isActive: boolean;
}

interface ReferringDoctorFormModalProps {
    isOpen: boolean;
    isEditMode: boolean;
    isSubmitting: boolean;
    form: ReferringDoctorFormState;
    onChange: (next: ReferringDoctorFormState) => void;
    onSubmit: (e: React.FormEvent) => void;
    onClose: () => void;
}

export const ReferringDoctorFormModal: React.FC<ReferringDoctorFormModalProps> = ({
    isOpen,
    isEditMode,
    isSubmitting,
    form,
    onChange,
    onSubmit,
    onClose,
}) => (
    <Modal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-600" />
                <h4 className="text-sm font-bold text-slate-900">
                    {isEditMode ? `Edit Doctor (${form.doctorName})` : 'Register Referring Practitioner'}
                </h4>
            </div>
            <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
                ✕
            </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Full Name <span className="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Ramesh Kumar, MBBS, MD"
                    value={form.doctorName}
                    onChange={(e) => onChange({ ...form, doctorName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                />
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital / Clinic / Nursing Home</label>
                <input
                    type="text"
                    placeholder="e.g. City Health Clinic"
                    value={form.clinicName}
                    onChange={(e) => onChange({ ...form, clinicName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                    <input
                        type="text"
                        placeholder="+91 98765 43210"
                        value={form.contactPhone}
                        onChange={(e) => onChange({ ...form, contactPhone: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">MCI / SMC Reg. No.</label>
                    <input
                        type="text"
                        placeholder="KMC-12345"
                        value={form.mciRegNo}
                        onChange={(e) => onChange({ ...form, mciRegNo: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none font-mono"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                    <input
                        type="email"
                        placeholder="dr.ramesh@clinic.com"
                        value={form.contactEmail}
                        onChange={(e) => onChange({ ...form, contactEmail: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Commission Rate (%)</label>
                    <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="15"
                        value={form.commissionPercent}
                        onChange={(e) => onChange({ ...form, commissionPercent: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none font-bold text-emerald-700"
                    />
                </div>
            </div>

            <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                    <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => onChange({ ...form, isActive: e.target.checked })}
                        className="rounded text-cyan-600"
                    />
                    Active Referral Partner
                </label>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-5 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-xl hover:bg-cyan-700 disabled:opacity-50 transition-colors shadow-sm"
                    >
                        {isSubmitting ? 'Saving...' : isEditMode ? 'Update Doctor' : 'Register Doctor'}
                    </button>
                </div>
            </div>
        </form>
    </Modal>
);
