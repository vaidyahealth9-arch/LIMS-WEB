import React from 'react';
import { INDIA_STATES_AND_UTS, PatientFormData } from './constants';

interface PatientRegistrationFormProps {
    form: PatientFormData;
    isEditing: boolean;
    isDirty?: boolean;
    isSubmitting: boolean;
    onFieldChange: <K extends keyof PatientFormData>(field: K, value: PatientFormData[K]) => void;
    onClear: () => void;
    onSubmit: (e: React.FormEvent, goToEncounter: boolean) => void;
}

const INPUT_CLASS =
    'w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg shadow-xs focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors hover:border-gray-400 bg-white';

const LABEL_CLASS = 'block text-sm font-semibold text-gray-700 mb-1.5';

export const PatientRegistrationForm: React.FC<PatientRegistrationFormProps> = ({
    form,
    isEditing,
    isDirty = true,
    isSubmitting,
    onFieldChange,
    onClear,
    onSubmit,
}) => {
    const today = new Date().toISOString().split('T')[0];

    return (
        <form onSubmit={(e) => onSubmit(e, false)} className="space-y-7" noValidate>
            {/* Section 1: Demographics */}
            <section>
                <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-2.5">
                    <div className="flex items-center gap-2">
                        <div className="w-1 h-5 bg-gradient-to-b from-cyan-500 to-teal-500 rounded-full" />
                        <h3 className="text-base font-bold text-gray-800">Demographics</h3>
                    </div>
                    <span className="text-xs text-gray-500">
                        <span className="text-red-500 font-semibold">*</span> Required fields
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label htmlFor="first-name" className={LABEL_CLASS}>
                            First Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="first-name"
                            required
                            value={form.firstName}
                            onChange={(e) => onFieldChange('firstName', e.target.value)}
                            placeholder="Enter first name"
                            className={INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <label htmlFor="last-name" className={LABEL_CLASS}>
                            Last Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="last-name"
                            required
                            value={form.lastName}
                            onChange={(e) => onFieldChange('lastName', e.target.value)}
                            placeholder="Enter last name"
                            className={INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <label htmlFor="dob" className={LABEL_CLASS}>
                            Date of Birth <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            id="dob"
                            required
                            max={today}
                            value={form.dateOfBirth}
                            onChange={(e) => onFieldChange('dateOfBirth', e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <span className={LABEL_CLASS}>
                            Gender <span className="text-red-500">*</span>
                        </span>
                        <div className="grid grid-cols-3 gap-2.5">
                            {(['male', 'female', 'other'] as const).map((option) => {
                                const isSelected = form.gender === option;
                                return (
                                    <label
                                        key={option}
                                        className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-lg border cursor-pointer transition-all ${
                                            isSelected
                                                ? 'border-cyan-600 bg-cyan-50 text-cyan-800 ring-1 ring-cyan-500'
                                                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="gender"
                                            value={option}
                                            checked={isSelected}
                                            onChange={() => onFieldChange('gender', option)}
                                            className="sr-only"
                                        />
                                        <span className="capitalize">{option}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 2: Contact & Dependent Profile */}
            <section>
                <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-2.5">
                    <div className="w-1 h-5 bg-gradient-to-b from-cyan-500 to-teal-500 rounded-full" />
                    <h3 className="text-base font-bold text-gray-800">Contact Details</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label htmlFor="phone" className={LABEL_CLASS}>
                            Phone Number <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="tel"
                            id="phone"
                            required
                            value={form.phone}
                            onChange={(e) => onFieldChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="10-digit mobile number"
                            maxLength={10}
                            inputMode="numeric"
                            className={INPUT_CLASS}
                        />
                        {form.phone && form.phone.length < 10 && (
                            <p className="text-xs text-red-500 mt-1">Phone number must be 10 digits</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="email" className={LABEL_CLASS}>
                            Email ID <span className="text-xs font-normal text-gray-400">(Optional)</span>
                        </label>
                        <input
                            type="email"
                            id="email"
                            value={form.email}
                            onChange={(e) => onFieldChange('email', e.target.value)}
                            placeholder="example@email.com"
                            className={INPUT_CLASS}
                        />
                    </div>

                    <div className="md:col-span-2 p-4 bg-cyan-50/60 rounded-xl border border-cyan-100">
                        <div className="flex flex-wrap items-center gap-4">
                            <label className="flex items-center cursor-pointer">
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={form.isDependent}
                                        onChange={(e) => onFieldChange('isDependent', e.target.checked)}
                                    />
                                    <div className={`block w-11 h-6 rounded-full transition-colors ${form.isDependent ? 'bg-cyan-600' : 'bg-gray-300'}`} />
                                    <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${form.isDependent ? 'translate-x-5' : ''}`} />
                                </div>
                                <span className="ml-3 text-sm font-semibold text-gray-700">Register as Dependent Profile</span>
                            </label>

                            {form.isDependent && (
                                <div className="flex-1 min-w-[200px] max-w-xs">
                                    <select
                                        id="relationship"
                                        value={form.relationship === 'self' ? 'child' : form.relationship}
                                        onChange={(e) => onFieldChange('relationship', e.target.value)}
                                        className="block w-full py-2 px-3 border border-cyan-300 bg-white rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                                    >
                                        <option value="spouse">Spouse</option>
                                        <option value="child">Child</option>
                                        <option value="father">Father</option>
                                        <option value="mother">Mother</option>
                                        <option value="parent">Parent</option>
                                        <option value="sibling">Sibling</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                            )}
                        </div>
                        <p className="text-xs text-cyan-800 mt-1.5">
                            {form.isDependent
                                ? 'Linked to the primary mobile number for PHR synchronization.'
                                : 'Mobile number will be treated as the primary identifier for this profile.'}
                        </p>
                    </div>
                </div>
            </section>

            {/* Section 3: Address (Optional) */}
            <section>
                <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-2.5">
                    <div className="w-1 h-5 bg-gradient-to-b from-cyan-500 to-teal-500 rounded-full" />
                    <h3 className="text-base font-bold text-gray-800">
                        Address <span className="text-xs font-normal text-gray-400">(Optional)</span>
                    </h3>
                </div>

                <div className="space-y-4">
                    <div>
                        <label htmlFor="address" className={LABEL_CLASS}>
                            Street / Area Address
                        </label>
                        <textarea
                            id="address"
                            rows={2}
                            value={form.address}
                            onChange={(e) => onFieldChange('address', e.target.value)}
                            placeholder="House/Flat No., Street, Locality"
                            className={`${INPUT_CLASS} resize-none`}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div>
                            <label htmlFor="city" className={LABEL_CLASS}>
                                City
                            </label>
                            <input
                                type="text"
                                id="city"
                                value={form.city}
                                onChange={(e) => onFieldChange('city', e.target.value)}
                                placeholder="Enter city"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label htmlFor="state" className={LABEL_CLASS}>
                                State
                            </label>
                            <select
                                id="state"
                                value={form.state}
                                onChange={(e) => onFieldChange('state', e.target.value)}
                                className={INPUT_CLASS}
                            >
                                <option value="">Select state</option>
                                {INDIA_STATES_AND_UTS.map((stateName) => (
                                    <option key={stateName} value={stateName}>
                                        {stateName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="postalCode" className={LABEL_CLASS}>
                                Postal Code
                            </label>
                            <input
                                type="text"
                                id="postalCode"
                                value={form.postalCode}
                                onChange={(e) => onFieldChange('postalCode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="6-digit PIN"
                                inputMode="numeric"
                                maxLength={6}
                                className={INPUT_CLASS}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Action Buttons */}
            <div className="pt-5 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={onClear}
                    disabled={isSubmitting}
                    className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-700 font-semibold hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                    Clear Form
                </button>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="submit"
                        disabled={isSubmitting || (isEditing && !isDirty)}
                        title={isEditing && !isDirty ? 'No changes made to update' : undefined}
                        className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:from-cyan-600 hover:to-teal-700 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Saving...' : isEditing ? 'Update Patient' : 'Register Patient'}
                    </button>
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={(e) => onSubmit(e, true)}
                        className="px-6 py-2.5 bg-gradient-to-r from-teal-600 to-cyan-700 text-white text-sm font-semibold rounded-lg shadow-sm hover:from-teal-700 hover:to-cyan-800 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                        <span>
                            {isEditing
                                ? isDirty
                                    ? 'Update & Create Encounter'
                                    : 'Create Encounter'
                                : 'Register & Create Encounter'}
                        </span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                    </button>
                </div>
            </div>
        </form>
    );
};
