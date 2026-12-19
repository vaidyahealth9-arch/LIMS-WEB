import React from 'react';
import type { PhrProfileSummary } from '../../types';

interface PhrFetchPanelProps {
    phrMobile: string;
    phrAccessCode: string;
    isPhrFetching: boolean;
    phrProfiles?: PhrProfileSummary[];
    selectedPhrProfileId?: string | null;
    onPhrMobileChange: (value: string) => void;
    onPhrAccessCodeChange: (value: string) => void;
    onFetchFromPhr: () => void;
    onSelectPhrProfile?: (profile: PhrProfileSummary) => void;
}

const formatRelationship = (relationship?: string, isPrimary?: boolean): string => {
    if (isPrimary) return 'Primary';
    const raw = (relationship || 'other').trim();
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

const formatAge = (dob?: string | null): string | null => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age -= 1;
    }
    return age >= 0 ? `${age}y` : null;
};

export const PhrFetchPanel: React.FC<PhrFetchPanelProps> = ({
    phrMobile,
    phrAccessCode,
    isPhrFetching,
    phrProfiles = [],
    selectedPhrProfileId = null,
    onPhrMobileChange,
    onPhrAccessCodeChange,
    onFetchFromPhr,
    onSelectPhrProfile,
}) => {
    const canFetch = !isPhrFetching && phrMobile.length === 10 && phrAccessCode.length === 6;
    const showProfilePicker = phrProfiles.length > 1 && Boolean(onSelectPhrProfile);

    return (
        <div className="h-full bg-gradient-to-br from-cyan-50 to-teal-50 p-5 rounded-xl shadow-sm border border-cyan-200 flex flex-col justify-between gap-3">
            <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-cyan-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <h3 className="text-sm font-bold text-cyan-950">Fetch from PHR</h3>
                    </div>
                    <span className="text-[10px] bg-cyan-200 text-cyan-900 font-bold px-2 py-0.5 rounded-full uppercase">
                        Consent Required
                    </span>
                </div>
                <p className="text-xs text-cyan-800">
                    Autofill using patient's PHR mobile number and 6-digit access code.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                    <label htmlFor="phrMobile" className="block text-xs font-semibold text-gray-700 mb-1">
                        Mobile Number
                    </label>
                    <input
                        type="tel"
                        id="phrMobile"
                        value={phrMobile}
                        onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                            onPhrMobileChange(digits);
                        }}
                        placeholder="10-digit mobile"
                        maxLength={10}
                        className="w-full px-3 py-2 text-sm border border-cyan-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 bg-white"
                    />
                </div>
                <div className="sm:col-span-4">
                    <label htmlFor="phrAccessCode" className="block text-xs font-semibold text-gray-700 mb-1">
                        Access Code
                    </label>
                    <input
                        type="text"
                        id="phrAccessCode"
                        value={phrAccessCode}
                        onChange={(e) => onPhrAccessCodeChange(e.target.value.toUpperCase().slice(0, 6))}
                        placeholder="XY92B7"
                        maxLength={6}
                        className="w-full px-3 py-2 text-sm border border-cyan-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 font-mono uppercase bg-white"
                    />
                </div>
                <div className="sm:col-span-3">
                    <button
                        type="button"
                        onClick={onFetchFromPhr}
                        disabled={!canFetch}
                        className="w-full px-3 py-2 text-sm bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        {isPhrFetching ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <span>Fetch</span>
                        )}
                    </button>
                </div>
            </div>

            {showProfilePicker && (
                <div className="pt-2.5 border-t border-cyan-200/80">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-semibold text-cyan-900">
                            Select Profile ({phrProfiles.length})
                        </span>
                        <span className="text-[10px] text-cyan-700">Click to autofill</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-0.5">
                        {phrProfiles.map((profile) => {
                            const isSelected = profile.id === selectedPhrProfileId;
                            const ageLabel = formatAge(profile.dateOfBirth);
                            const genderLabel = profile.gender
                                ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1).toLowerCase()
                                : null;
                            const meta = [genderLabel, ageLabel].filter(Boolean).join(' • ');

                            return (
                                <button
                                    key={profile.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => onSelectPhrProfile?.(profile)}
                                    className={`text-left px-2.5 py-2 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-1.5 ${
                                        isSelected
                                            ? 'bg-cyan-600 text-white border-cyan-700 shadow-sm'
                                            : 'bg-white text-gray-800 border-cyan-200 hover:border-cyan-400 hover:bg-cyan-50/70'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <p className={`text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                                            {profile.fullName}
                                        </p>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                            <span
                                                className={`text-[10px] font-medium px-1.5 py-0.2 rounded-full ${
                                                    isSelected
                                                        ? 'bg-white/20 text-white'
                                                        : profile.isPrimary
                                                            ? 'bg-cyan-100 text-cyan-800'
                                                            : 'bg-gray-100 text-gray-700'
                                                }`}
                                            >
                                                {formatRelationship(profile.relationship, profile.isPrimary)}
                                            </span>
                                            {meta && (
                                                <span className={`text-[10px] ${isSelected ? 'text-cyan-100' : 'text-gray-500'}`}>
                                                    {meta}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {isSelected && (
                                        <svg className="w-3.5 h-3.5 text-white shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                        </svg>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
