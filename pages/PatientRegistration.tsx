import React, { useState, useEffect, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerPatient, updatePatient, searchPatients, fetchPhrUser } from '../services/api';
import type { PatientRegistrationResponse, PatientUpdateRequest, PhrProfileSummary } from '../types';
import { useNotifications } from '../services/NotificationContext';
import { WorkflowStepper } from '../components/WorkflowStepper';
import {
    INITIAL_PATIENT_FORM,
    PatientFormData,
    PatientRegistrationForm,
    PatientSearchPanel,
    PhrFetchPanel,
    SearchFilter,
    SearchHistory,
} from '../components/patient-registration';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PatientRegistration: React.FC = () => {
    const navigate = useNavigate();
    const { addNotification } = useNotifications();

    const [form, setForm] = useState<PatientFormData>(INITIAL_PATIENT_FORM);
    const [selectedPatient, setSelectedPatient] = useState<PatientRegistrationResponse | null>(null);
    const [isFormDirty, setIsFormDirty] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [searchFilter, setSearchFilter] = useState<SearchFilter>('all');
    const [searchResults, setSearchResults] = useState<PatientRegistrationResponse[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([]);
    const [selectedResultIndex, setSelectedResultIndex] = useState(-1);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const pageSize = 5;

    // PHR fetch state
    const [phrMobile, setPhrMobile] = useState('');
    const [phrAccessCode, setPhrAccessCode] = useState('');
    const [isPhrFetching, setIsPhrFetching] = useState(false);
    const [phrBaseData, setPhrBaseData] = useState<any | null>(null);
    const [phrProfiles, setPhrProfiles] = useState<PhrProfileSummary[]>([]);
    const [selectedPhrProfileId, setSelectedPhrProfileId] = useState<string | null>(null);

    useEffect(() => {
        const savedHistory = localStorage.getItem('patientSearchHistory');
        if (savedHistory) {
            setSearchHistory(JSON.parse(savedHistory));
        }
    }, []);

    useEffect(() => {
        if (searchHistory.length > 0) {
            localStorage.setItem('patientSearchHistory', JSON.stringify(searchHistory.slice(0, 10)));
        }
    }, [searchHistory]);

    const handleFieldChange = <K extends keyof PatientFormData>(field: K, value: PatientFormData[K]) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setIsFormDirty(true);
        if (field === 'phone' && typeof value === 'string') {
            setPhrMobile(value);
        }
    };

    const clearForm = () => {
        setForm(INITIAL_PATIENT_FORM);
        setSelectedPatient(null);
        setIsFormDirty(false);
        setSearchQuery('');
        setSearchResults([]);
        setSearchError(null);
        setCurrentPage(1);
        setTotalPages(0);
        setPhrBaseData(null);
        setPhrProfiles([]);
        setSelectedPhrProfileId(null);
    };

    const normalizeValidGender = (rawGender?: string | null): PatientFormData['gender'] => {
        const normalized = String(rawGender || '').toLowerCase();
        return normalized === 'male' || normalized === 'female' || normalized === 'other'
            ? normalized
            : '';
    };

    const splitFullName = (fullName?: string | null): { firstName: string; lastName: string } => {
        const trimmed = (fullName || '').trim();
        if (!trimmed) {
            return { firstName: '', lastName: '' };
        }
        const parts = trimmed.split(/\s+/);
        if (parts.length === 1) {
            return { firstName: parts[0], lastName: '' };
        }
        return {
            firstName: parts[0],
            lastName: parts.slice(1).join(' '),
        };
    };

    const applyPhrProfileToForm = (baseData: any, profile: PhrProfileSummary | null, fallbackMobile: string) => {
        const isDependent = profile ? !profile.isPrimary : false;
        const relationship = profile
            ? (profile.isPrimary ? 'self' : (profile.relationship || 'other').toLowerCase())
            : 'self';

        const nameParts = profile
            ? splitFullName(profile.fullName)
            : {
                firstName: baseData?.firstName || baseData?.givenName || '',
                lastName: baseData?.lastName || baseData?.familyName || '',
            };

        const rawGender = profile?.gender ?? baseData?.gender;
        const rawDob = profile?.dateOfBirth ?? baseData?.dateOfBirth;

        setForm((prev) => ({
            ...prev,
            firstName: nameParts.firstName,
            lastName: nameParts.lastName,
            gender: normalizeValidGender(rawGender),
            dateOfBirth: rawDob ? String(rawDob).split('T')[0] : '',
            phone: baseData?.contactPhone || fallbackMobile || '',
            email: baseData?.contactEmail || '',
            address: baseData?.addressLine1 || '',
            city: baseData?.city || '',
            state: baseData?.state || '',
            postalCode: baseData?.postalCode || '',
            isDependent,
            relationship,
        }));
    };

    const handleSelectPhrProfile = (profile: PhrProfileSummary) => {
        setSelectedPhrProfileId(profile.id);
        setSelectedPatient(null);
        setIsFormDirty(false);
        applyPhrProfileToForm(phrBaseData, profile, phrMobile.replace(/\D/g, ''));
    };

    const handleFetchFromPhr = async () => {
        const normalizedMobile = phrMobile.replace(/\D/g, '');
        const accessCode = phrAccessCode.trim();

        if (!accessCode || normalizedMobile.length !== 10) {
            addNotification({
                type: 'error',
                title: 'Missing Required Fields',
                message: 'Please enter both a 10-digit mobile number and the 6-digit PHR Access Code.',
                persist: false,
            });
            return;
        }

        try {
            setIsPhrFetching(true);
            const phrData = await fetchPhrUser(normalizedMobile, undefined, accessCode);
            const profiles: PhrProfileSummary[] = Array.isArray(phrData?.profiles)
                ? [...phrData.profiles].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)))
                : [];
            const defaultProfile = profiles.find((p) => p.isPrimary) || profiles[0] || null;

            const hadSelectedPatient = Boolean(selectedPatient);
            setSelectedPatient(null);
            setIsFormDirty(false);
            setSearchQuery('');
            setSearchResults([]);
            setTotalPages(0);
            setPhrBaseData(phrData);
            setPhrProfiles(profiles);
            setSelectedPhrProfileId(defaultProfile?.id ?? null);

            applyPhrProfileToForm(phrData, defaultProfile, normalizedMobile);

            const hasDependents = profiles.length > 1;
            addNotification({
                type: 'success',
                title: 'PHR Data Loaded',
                message: hadSelectedPatient
                    ? 'PHR data loaded as a new registration. Previously selected patient was cleared to prevent overwriting.'
                    : hasDependents
                        ? `Loaded primary profile. ${profiles.length} profiles found—select a card in Fetch from PHR to switch.`
                        : 'Patient details fetched successfully. Please review and proceed.',
                persist: false,
            });
        } catch (error) {
            addNotification({
                type: 'error',
                title: 'PHR Fetch Failed',
                message: error instanceof Error ? error.message : 'Could not fetch patient details from PHR.',
                persist: true,
            });
        } finally {
            setIsPhrFetching(false);
        }
    };

    const handlePatientSelect = (patient: PatientRegistrationResponse) => {
        setSelectedPatient(patient);
        setIsFormDirty(false);
        const normalizedGender = String(patient.gender || '').toLowerCase();
        setForm({
            firstName: patient.firstName || '',
            lastName: patient.lastName || '',
            gender:
                normalizedGender === 'male' || normalizedGender === 'female' || normalizedGender === 'other'
                    ? normalizedGender
                    : '',
            dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.split('T')[0] : '',
            phone: patient.contactPhone || '',
            email: patient.contactEmail || '',
            address: patient.addressLine1 || '',
            city: patient.city || '',
            state: patient.state || '',
            postalCode: patient.postalCode || '',
            isDependent: patient.isDependent || false,
            relationship: patient.relationship || 'self',
        });
        setSearchResults([]);
        setTotalPages(0);
        setSearchQuery(`${patient.firstName} ${patient.lastName} (${patient.localMrnValue})`);
    };

    const performSearch = async (query: string, filter: SearchFilter, page: number) => {
        if (query.length < 2) {
            setSearchResults([]);
            setTotalPages(0);
            setSearchError(null);
            setIsSearching(false);
            return;
        }
        setIsSearching(true);
        setSearchError(null);

        try {
            const orgId = localStorage.getItem('organizationId');
            if (!orgId) {
                throw new Error('Organization ID not found');
            }

            const response = await searchPatients(orgId, query, page - 1, pageSize);

            if (response.content.length > 0) {
                const newHistoryEntry: SearchHistory = { query, filter, timestamp: Date.now() };
                setSearchHistory((prev) => [
                    newHistoryEntry,
                    ...prev.filter((h) => h.query !== query || h.filter !== filter).slice(0, 9),
                ]);
            }

            setSearchResults(response.content);
            setTotalPages(response.totalPages);
            setCurrentPage(page);
            setSelectedResultIndex(-1);

            if (response.content.length === 0) {
                setSearchError('No patients found. Try adjusting your search criteria.');
            }
        } catch (error) {
            console.error('Patient search failed:', error);
            setSearchResults([]);
            setTotalPages(0);
            setSearchError(error instanceof Error ? error.message : 'Search failed. Please try again.');
        } finally {
            setIsSearching(false);
        }
    };

    useEffect(() => {
        if (searchQuery.length === 0) {
            setSearchResults([]);
            setTotalPages(0);
            setIsSearching(false);
            return;
        }
        if (searchQuery.length < 2) return;
        if (
            selectedPatient &&
            searchQuery === `${selectedPatient.firstName} ${selectedPatient.lastName} (${selectedPatient.localMrnValue})`
        ) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            void performSearch(searchQuery, searchFilter, 1);
        }, 300);
        return () => window.clearTimeout(timeoutId);
    }, [searchFilter, searchQuery, selectedPatient]);

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (searchResults.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedResultIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedResultIndex((prev) => (prev > 0 ? prev - 1 : -1));
        } else if (e.key === 'Enter' && selectedResultIndex >= 0 && searchResults[selectedResultIndex]) {
            e.preventDefault();
            handlePatientSelect(searchResults[selectedResultIndex]);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSearchResults([]);
            setSelectedResultIndex(-1);
        }
    };

    const validateForm = (): string | null => {
        const missing: string[] = [];
        if (!form.firstName.trim()) missing.push('First Name');
        if (!form.lastName.trim()) missing.push('Last Name');
        if (!form.dateOfBirth) missing.push('Date of Birth');
        if (!form.gender) missing.push('Gender');
        if (!form.phone.trim()) missing.push('Phone Number');

        if (missing.length > 0) {
            return `Missing required fields: ${missing.join(', ')}`;
        }
        if (!/^\d{10}$/.test(form.phone.trim())) {
            return 'Phone number must be exactly 10 digits.';
        }
        const today = new Date().toISOString().split('T')[0];
        if (form.dateOfBirth > today) {
            return 'Date of birth cannot be in the future.';
        }
        if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
            return 'Please enter a valid Email ID.';
        }
        if (form.postalCode.trim() && !/^\d{6}$/.test(form.postalCode.trim())) {
            return 'Postal code must be exactly 6 digits if provided.';
        }
        return null;
    };

    const handleSubmit = async (e: React.FormEvent, goToEncounter = false) => {
        e.preventDefault();

        const validationError = validateForm();
        if (validationError) {
            addNotification({ type: 'error', title: 'Validation Error', message: validationError, persist: false });
            return;
        }

        const orgId = localStorage.getItem('organizationId');
        if (!orgId || Number.isNaN(Number(orgId))) {
            addNotification({
                type: 'error',
                title: 'Authentication Error',
                message: 'Organization ID not found. Please log in again.',
                persist: false,
            });
            return;
        }

        if (selectedPatient && !isFormDirty) {
            if (goToEncounter) {
                navigate('/encounter', { state: { patient: selectedPatient } });
                clearForm();
            } else {
                addNotification({
                    type: 'info',
                    title: 'No Changes',
                    message: 'No patient details were modified.',
                    persist: false,
                });
            }
            return;
        }

        if (selectedPatient && isFormDirty) {
            const origDob = selectedPatient.dateOfBirth ? selectedPatient.dateOfBirth.split('T')[0] : '';
            const identityChanged =
                form.firstName.trim() !== (selectedPatient.firstName || '').trim() ||
                form.lastName.trim() !== (selectedPatient.lastName || '').trim() ||
                form.dateOfBirth !== origDob;
            if (identityChanged) {
                const confirmed = window.confirm(
                    `You changed core identity fields (Name or Date of Birth) for ${selectedPatient.firstName} ${selectedPatient.lastName} (${selectedPatient.localMrnValue}).\n\nThis will update the existing patient record across all past encounters. Continue?`
                );
                if (!confirmed) {
                    return;
                }
            }
        }

        const patientData = {
            id: null,
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            gender: form.gender,
            dateOfBirth: form.dateOfBirth,
            contactPhone: form.phone.trim(),
            contactEmail: form.email.trim() || null,
            addressLine1: form.address.trim() || null,
            city: form.city.trim() || null,
            state: form.state.trim() || null,
            postalCode: form.postalCode.trim() || null,
            organizationId: Number(orgId),
            isDependent: form.isDependent,
            relationship: form.isDependent ? (form.relationship === 'self' ? 'child' : form.relationship) : 'self',
        };

        try {
            setIsSubmitting(true);
            let response: PatientRegistrationResponse;
            if (selectedPatient) {
                const updatePayload: PatientUpdateRequest = {
                    firstName: form.firstName.trim(),
                    lastName: form.lastName.trim(),
                    gender: (form.gender || 'unknown') as PatientUpdateRequest['gender'],
                    dateOfBirth: form.dateOfBirth,
                    contactPhone: form.phone.trim(),
                    contactEmail: form.email.trim() || undefined,
                    addressLine1: form.address.trim() || undefined,
                    city: form.city.trim() || undefined,
                    state: form.state.trim() || undefined,
                    postalCode: form.postalCode.trim() || undefined,
                };
                response = await updatePatient(selectedPatient.id, updatePayload);
            } else {
                response = await registerPatient(patientData);
            }
            addNotification({
                type: 'success',
                title: selectedPatient ? 'Patient Updated' : 'Registration Successful',
                message: `${selectedPatient ? 'Patient updated' : 'Patient registered'} successfully! MRN: ${response.localMrnValue}`,
                persist: true,
            });
            if (goToEncounter) {
                navigate('/encounter', { state: { patient: response } });
            }
            clearForm();
        } catch (error) {
            console.error('Failed to register patient:', error);
            addNotification({
                type: 'error',
                title: 'Registration Failed',
                message: error instanceof Error ? error.message : 'Unknown error occurred',
                persist: true,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="w-full max-w-full space-y-6">
            {/* Header */}
            <div
                className="p-6 rounded-2xl shadow-lg border border-cyan-500/30"
                style={{ background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)' }}
            >
                <div className="mb-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                        {selectedPatient ? 'Update Patient Information' : 'Register New Patient'}
                    </h2>
                    <p className="text-cyan-100 text-sm font-medium mt-0.5">
                        {selectedPatient
                            ? 'Review or update existing patient details'
                            : 'Search an existing patient, fetch from PHR, or register manually'}
                    </p>
                </div>
                <div className="bg-black/15 rounded-xl p-3 sm:p-4 backdrop-blur-md border border-white/20 shadow-inner">
                    <WorkflowStepper status="registration" hasTests={false} theme="dark" />
                </div>
            </div>

            {/* Compact Search & PHR Fetch Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7">
                    <PatientSearchPanel
                        searchQuery={searchQuery}
                        searchFilter={searchFilter}
                        searchResults={searchResults}
                        isSearching={isSearching}
                        searchHistory={searchHistory}
                        selectedResultIndex={selectedResultIndex}
                        searchError={searchError}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onSearchChange={(val) => {
                            setSearchQuery(val);
                            setSearchError(null);
                            if (!val) {
                                setSearchResults([]);
                                setTotalPages(0);
                                setIsSearching(false);
                            }
                        }}
                        onClearSearch={() => {
                            setSearchQuery('');
                            setSearchResults([]);
                            setSearchError(null);
                        }}
                        onFilterChange={(filter) => {
                            setSearchFilter(filter);
                            setSearchError(null);
                            if (searchQuery.length >= 2) {
                                void performSearch(searchQuery, filter, 1);
                            }
                        }}
                        onKeyDown={handleKeyDown}
                        onSelectPatient={handlePatientSelect}
                        onHoverResult={setSelectedResultIndex}
                        onHistoryClick={(item) => {
                            setSearchQuery(item.query);
                            setSearchFilter(item.filter);
                            void performSearch(item.query, item.filter, 1);
                        }}
                        onClearHistory={() => {
                            setSearchHistory([]);
                            localStorage.removeItem('patientSearchHistory');
                        }}
                        onPreviousPage={() => currentPage > 1 && void performSearch(searchQuery, searchFilter, currentPage - 1)}
                        onNextPage={() => currentPage < totalPages && void performSearch(searchQuery, searchFilter, currentPage + 1)}
                    />
                </div>
                <div className="lg:col-span-5">
                    <PhrFetchPanel
                        phrMobile={phrMobile}
                        phrAccessCode={phrAccessCode}
                        isPhrFetching={isPhrFetching}
                        phrProfiles={phrProfiles}
                        selectedPhrProfileId={selectedPhrProfileId}
                        onPhrMobileChange={setPhrMobile}
                        onPhrAccessCodeChange={setPhrAccessCode}
                        onFetchFromPhr={handleFetchFromPhr}
                        onSelectPhrProfile={handleSelectPhrProfile}
                    />
                </div>
            </div>

            {/* Registration Form Card */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <PatientRegistrationForm
                    form={form}
                    isEditing={Boolean(selectedPatient)}
                    isDirty={isFormDirty}
                    isSubmitting={isSubmitting}
                    onFieldChange={handleFieldChange}
                    onClear={clearForm}
                    onSubmit={handleSubmit}
                />
            </div>
        </div>
    );
};

export default PatientRegistration;
