import { API_BASE_URL, fetchApi } from '../httpClient';
import type {
    Unit, SpecimenType, TestAnalyte, ReferenceRange, TestInterpretationRule,
    Analyte, InterpretationRule, TestPackage, ReferringDoctor,
    ReferralLedgerResponse, ReferralPayout, ReferralPayoutRequest, TransitManifest,
} from '../../types';

// --- Master Data ---

export const getAllUnits = (): Promise<Unit[]> => {
    return fetchApi<Unit[]>(`${API_BASE_URL}/units`);
};

export const addUnit = (data: any): Promise<Unit> => {
    return fetchApi<Unit>(`${API_BASE_URL}/units`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const addSpecimenType = (data: any): Promise<SpecimenType> => {
    return fetchApi<SpecimenType>(`${API_BASE_URL}/specimen-types`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getAllSpecimenTypes = (): Promise<SpecimenType[]> => {
    return fetchApi<SpecimenType[]>(`${API_BASE_URL}/specimen-types`);
};

export const addTestAnalyte = (data: any): Promise<TestAnalyte> => {
    return fetchApi<TestAnalyte>(`${API_BASE_URL}/test-analytes`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getReferenceRangesByAnalyte = (analyteId: number, organizationId?: number): Promise<ReferenceRange[]> => {
    const query = organizationId ? `?organizationId=${organizationId}` : '';
    return fetchApi<ReferenceRange[]>(`${API_BASE_URL}/reference-ranges/by-analyte/${analyteId}${query}`);
};

export const simulateReferenceRange = (data: Record<string, any>): Promise<import('../../types').ReferenceRangeSimulateResponse> => {
    return fetchApi<import('../../types').ReferenceRangeSimulateResponse>(`${API_BASE_URL}/reference-ranges/simulate`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const addReferenceRange = (data: any): Promise<ReferenceRange> => {
    return fetchApi<ReferenceRange>(`${API_BASE_URL}/reference-ranges`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateReferenceRange = (id: number, data: any): Promise<ReferenceRange> => {
    return fetchApi<ReferenceRange>(`${API_BASE_URL}/reference-ranges/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const deleteReferenceRange = (id: number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/reference-ranges/${id}`, {
        method: 'DELETE',
    });
};

export const addTestInterpretationRule = (data: any): Promise<TestInterpretationRule> => {
    return fetchApi<TestInterpretationRule>(`${API_BASE_URL}/test-interpretation-rules`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};
 
export const getAnalytesForOrganization = (organizationId: string): Promise<Analyte[]> => {
    return fetchApi<Analyte[]>(`${API_BASE_URL}/organizations/${organizationId}/analytes`);
};

export const addOrUpdateAnalyteForOrganization = (organizationId: string, analyteData: any): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/organizations/${organizationId}/analytes`, {
        method: 'POST',
        body: JSON.stringify(analyteData),
    });
};

export const createOrUpdateOrganizationTest = (organizationId: string, testData: any): Promise<OrganizationTest> => {
    return fetchApi<OrganizationTest>(`${API_BASE_URL}/organizations/${organizationId}/tests`, {
        method: 'POST',
        body: JSON.stringify(testData),
    });
};

export const bulkUpdateOrganizationTestPrices = (
    organizationId: string,
    testIds: number[],
    price: number
): Promise<OrganizationTest[]> => {
    return fetchApi<OrganizationTest[]>(`${API_BASE_URL}/organizations/${organizationId}/tests/prices`, {
        method: 'PUT',
        body: JSON.stringify({ testIds, price }),
    });
};

export const setAnalytesForOrganizationTest = (organizationId: string, testId: string, analyteIds: string[]): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/organization-test-analytes/organization/${organizationId}/test/${testId}`, {
        method: 'PUT',
        body: JSON.stringify({ analyteIds }),
    });
};


export const getInterpretationRules = (organizationId: string, testId?: string, analyteId?: string): Promise<InterpretationRule[]> => {
    const params = new URLSearchParams({ organizationId });
    if (testId) params.set('testId', testId);
    if (analyteId) params.set('analyteId', analyteId);
    return fetchApi<InterpretationRule[]>(`${API_BASE_URL}/interpretation-rules?${params.toString()}`);
};

export const createInterpretationRule = (data: Partial<InterpretationRule>): Promise<InterpretationRule> => {
    return fetchApi<InterpretationRule>(`${API_BASE_URL}/interpretation-rules`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateInterpretationRule = (ruleId: number, data: Partial<InterpretationRule>): Promise<InterpretationRule> => {
    return fetchApi<InterpretationRule>(`${API_BASE_URL}/interpretation-rules/${ruleId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const deleteInterpretationRule = (ruleId: number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/interpretation-rules/${ruleId}`, {
        method: 'DELETE',
    });
};

export const deleteGlobalInterpretationRule = (ruleId: number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/test-interpretation-rules/${ruleId}`, {
        method: 'DELETE',
    });
};



// ==================== PACKAGES API ====================

export const getPackages = (organizationId: string | number): Promise<TestPackage[]> => {
    return fetchApi<TestPackage[]>(`${API_BASE_URL}/packages?organizationId=${organizationId}`);
};

export const getPackageById = (id: string | number): Promise<TestPackage> => {
    return fetchApi<TestPackage>(`${API_BASE_URL}/packages/${id}`);
};

export const createPackage = (organizationId: string | number, data: Partial<TestPackage> & { testIds: number[] }): Promise<TestPackage> => {
    return fetchApi<TestPackage>(`${API_BASE_URL}/packages?organizationId=${organizationId}`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updatePackage = (id: string | number, data: Partial<TestPackage> & { testIds?: number[] }): Promise<TestPackage> => {
    return fetchApi<TestPackage>(`${API_BASE_URL}/packages/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const deletePackage = (id: string | number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/packages/${id}`, {
        method: 'DELETE',
    });
};


// ==================== REFERRING DOCTORS API ====================

export const getReferringDoctors = (
    organizationId: string | number,
    fromDate?: string,
    toDate?: string
): Promise<ReferringDoctor[]> => {
    const params = new URLSearchParams({ organizationId: String(organizationId) });
    if (fromDate) params.append('fromDate', fromDate);
    if (toDate) params.append('toDate', toDate);
    return fetchApi<ReferringDoctor[]>(`${API_BASE_URL}/referring-doctors?${params.toString()}`);
};

export const getReferringDoctorLedger = (
    organizationId: string | number,
    doctorId: number,
    fromDate?: string,
    toDate?: string
): Promise<ReferralLedgerResponse> => {
    const params = new URLSearchParams({ organizationId: String(organizationId) });
    if (fromDate) params.append('fromDate', fromDate);
    if (toDate) params.append('toDate', toDate);
    return fetchApi<ReferralLedgerResponse>(`${API_BASE_URL}/referring-doctors/${doctorId}/ledger?${params.toString()}`);
};

export const recordReferringDoctorPayout = (
    organizationId: string | number,
    doctorId: number,
    data: ReferralPayoutRequest
): Promise<ReferralPayout> => {
    return fetchApi<ReferralPayout>(`${API_BASE_URL}/referring-doctors/${doctorId}/payouts?organizationId=${organizationId}`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const createReferringDoctor = (organizationId: string | number, data: Partial<ReferringDoctor>): Promise<ReferringDoctor> => {
    return fetchApi<ReferringDoctor>(`${API_BASE_URL}/referring-doctors?organizationId=${organizationId}`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateReferringDoctor = (id: string | number, data: Partial<ReferringDoctor>): Promise<ReferringDoctor> => {
    return fetchApi<ReferringDoctor>(`${API_BASE_URL}/referring-doctors/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const deleteReferringDoctor = (id: string | number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/referring-doctors/${id}`, {
        method: 'DELETE',
    });
};

// ==================== TRANSIT MANIFESTS API ====================

export const getTransitManifests = (branchId: string | number, direction: 'all' | 'outgoing' | 'incoming' = 'all'): Promise<TransitManifest[]> => {
    return fetchApi<TransitManifest[]>(`${API_BASE_URL}/transit-manifests?branchId=${branchId}&direction=${direction}`);
};

export const createTransitManifest = (data: {
    originBranchId: number;
    destinationHubId: number;
    courierName?: string;
    trackingPhone?: string;
    notes?: string;
    items: Array<{ barcode: string; tubeType: string }>;
}): Promise<TransitManifest> => {
    return fetchApi<TransitManifest>(`${API_BASE_URL}/transit-manifests`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const receiveTransitManifest = (manifestId: string | number, data: any = {}): Promise<TransitManifest> => {
    return fetchApi<TransitManifest>(`${API_BASE_URL}/transit-manifests/${manifestId}/receive`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

// ==================== RATE CARDS API ====================

export interface RateCardDto {
    id: number;
    organizationId: number;
    cardName: string;
    cardType: 'WALK_IN' | 'B2B_CLINIC' | 'CORPORATE' | 'REFERRAL_DOCTOR' | 'CAMP_PROMO';
    discountPercentage: number;
    isActive: boolean;
}

export const getRateCards = (organizationId: string | number): Promise<RateCardDto[]> => {
    return fetchApi<RateCardDto[]>(`${API_BASE_URL}/rate-cards?organizationId=${organizationId}`);
};

export const createRateCard = (organizationId: string | number, data: Partial<RateCardDto>): Promise<RateCardDto> => {
    return fetchApi<RateCardDto>(`${API_BASE_URL}/rate-cards?organizationId=${organizationId}`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateRateCard = (id: number, data: Partial<RateCardDto>): Promise<RateCardDto> => {
    return fetchApi<RateCardDto>(`${API_BASE_URL}/rate-cards/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const deleteRateCard = (id: number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/rate-cards/${id}`, {
        method: 'DELETE',
    });
};
