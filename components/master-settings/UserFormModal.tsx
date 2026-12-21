import React from 'react';
import { Users } from 'lucide-react';
import type { Organization, User } from '../../types';
import { Modal } from '../common';

export interface UserFormState {
    practitionerFirstName: string;
    practitionerLastName: string;
    practitionerGender: 'male' | 'female' | 'other' | 'unknown';
    practitionerDateOfBirth: string;
    practitionerDesignation: string;
    practitionerDegrees: string;
    username: string;
    password: string;
    role: string;
    organizationId: string;
    isActive: boolean;
}

interface UserFormModalProps {
    isOpen: boolean;
    isEditMode: boolean;
    isSubmitting: boolean;
    selectedUser: User | null;
    organizations: Organization[];
    form: UserFormState;
    onChange: (next: UserFormState) => void;
    onSubmit: (e: React.FormEvent) => void;
    onClose: () => void;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
    isOpen,
    isEditMode,
    isSubmitting,
    selectedUser,
    organizations,
    form,
    onChange,
    onSubmit,
    onClose,
}) => (
    <Modal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-600" />
                <h4 className="text-sm font-bold text-slate-900">
                    {isEditMode ? `Edit Staff Member (${selectedUser?.username})` : 'Register New Staff Member'}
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
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                    <input
                        type="text"
                        placeholder="Dr. Rajesh"
                        value={form.practitionerFirstName}
                        onChange={(e) => onChange({ ...form, practitionerFirstName: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                    <input
                        type="text"
                        placeholder="Sharma"
                        value={form.practitionerLastName}
                        onChange={(e) => onChange({ ...form, practitionerLastName: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Username <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        disabled={isEditMode}
                        placeholder="dr.rajesh"
                        value={form.username}
                        onChange={(e) => onChange({ ...form, username: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isEditMode ? 'New Password (leave blank to keep)' : 'Password *'}
                    </label>
                    <input
                        type="password"
                        required={!isEditMode}
                        placeholder="••••••••"
                        value={form.password}
                        onChange={(e) => onChange({ ...form, password: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Functional Role <span className="text-red-500">*</span>
                    </label>
                    <select
                        disabled={isEditMode && selectedUser?.roles?.includes('ADMIN')}
                        value={form.role}
                        onChange={(e) => onChange({ ...form, role: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    >
                        <option value="ADMIN">ADMIN (Full Admin Access)</option>
                        <option value="PATHOLOGIST">PATHOLOGIST (Sign & Approve Reports)</option>
                        <option value="TECHNICIAN">TECHNICIAN (Result Entry & Accessioning)</option>
                        <option value="RECEPTIONIST">RECEPTIONIST (Billing & Registration)</option>
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Organization / Branch</label>
                    <select
                        value={form.organizationId}
                        onChange={(e) => onChange({ ...form, organizationId: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-cyan-500 outline-none"
                    >
                        {organizations.map((org) => (
                            <option key={org.id} value={org.id}>
                                {org.organizationName} {org.parentLab ? '(Collection Centre)' : '(Main Lab)'}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {(form.role === 'PATHOLOGIST' || form.role === 'DOCTOR') && (
                <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-3">
                    <p className="text-[11px] font-bold text-purple-900 uppercase tracking-wider">
                        Report Signatory Credentials
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Dr. Designation</label>
                            <input
                                type="text"
                                placeholder="e.g., Consultant Pathologist"
                                value={form.practitionerDesignation}
                                onChange={(e) => onChange({ ...form, practitionerDesignation: e.target.value })}
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-purple-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Degrees / Qualifications</label>
                            <input
                                type="text"
                                placeholder="e.g., MBBS, MD (Pathology)"
                                value={form.practitionerDegrees}
                                onChange={(e) => onChange({ ...form, practitionerDegrees: e.target.value })}
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-purple-500 outline-none"
                            />
                        </div>
                    </div>
                    <p className="text-[10px] text-purple-700">
                        Displayed beneath the doctor&apos;s name and signature on generated diagnostic reports.
                    </p>
                </div>
            )}

            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                    <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => onChange({ ...form, isActive: e.target.checked })}
                        disabled={isEditMode && selectedUser?.roles?.includes('ADMIN')}
                        className="rounded text-cyan-600 focus:ring-cyan-500"
                    />
                    Allow login access to LIMS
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
                        {isSubmitting ? 'Saving...' : isEditMode ? 'Update Staff Member' : 'Create Account'}
                    </button>
                </div>
            </div>
        </form>
    </Modal>
);
