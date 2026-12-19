import { API_BASE_URL, fetchApi, fetchWithTimeout, getAuthHeaders, type Paginated } from '../httpClient';
import type {
    Encounter, ServiceRequest, ServiceRequestAnalyte, GroupedAnalyte,
    Observation, Specimen, DashboardData, ReportApprovalStatus,
} from '../../types';

export const searchServiceRequests = (
  orgId: string,
  startDate: string,
  endDate: string,
  query: string,
  testIds: string[],
  page: number,
  size: number,
  includeClosed: boolean = false,
  sortBy?: string,
  sortDir?: string
): Promise<Paginated<ServiceRequest>> => {
  const params = new URLSearchParams({
    orgId,
    startDate,
    endDate,
    page: page.toString(),
    size: size.toString(),
  });
  if (sortBy) {
    params.append('sortBy', sortBy);
  }
  if (sortDir) {
    params.append('sortDir', sortDir);
  }
    if (includeClosed) {
        params.append('includeClosed', 'true');
    }
  if (query) {
    params.append('query', query);
  }
  if (testIds && testIds.length > 0) {
    testIds.forEach(id => params.append('testIds', id));
  }

  return fetchApi<Paginated<ServiceRequest>>(`${API_BASE_URL}/service-requests/search?${params.toString()}`);
};

export const searchEncounters = (
    organizationId: string, 
    startDate: string, 
    endDate: string, 
    query: string, 
    tests: string[], 
    page: number, 
    size: number,
    sortBy?: string,
    sortDir?: string
): Promise<Paginated<Encounter>> => {
    return searchEncountersWithFilters(organizationId, startDate, endDate, query, tests, page, size, {}, sortBy, sortDir);
};

export const searchEncountersWithFilters = (
    organizationId: string,
    startDate: string,
    endDate: string,
    query: string,
    tests: string[],
    page: number,
    size: number,
    filters: {
        department?: string;
        sampleCollector?: string;
        referringDoctor?: string;
        hospital?: string;
    },
    sortBy?: string,
    sortDir?: string
): Promise<Paginated<Encounter>> => {
    const params = new URLSearchParams();
    if (organizationId) params.append('organizationId', organizationId);
    if (startDate && startDate.trim()) params.append('startDate', startDate.trim());
    if (endDate && endDate.trim()) params.append('endDate', endDate.trim());
    if (query && query.trim()) params.append('query', query.trim());
    params.append('page', String(page));
    params.append('size', String(size));

    if (sortBy) {
        params.append('sortBy', sortBy);
    }
    if (sortDir) {
        params.append('sortDir', sortDir);
    }

    tests.forEach((testId) => params.append('tests', testId));

    if (filters.department?.trim()) {
        params.append('department', filters.department.trim());
    }
    if (filters.sampleCollector?.trim()) {
        params.append('sampleCollector', filters.sampleCollector.trim());
    }
    if (filters.referringDoctor?.trim()) {
        params.append('referringDoctor', filters.referringDoctor.trim());
    }
    if (filters.hospital?.trim()) {
        params.append('hospital', filters.hospital.trim());
    }

    return fetchApi<Paginated<Encounter>>(`${API_BASE_URL}/encounters/search?${params.toString()}`);
};

// --- Encounters & Service Requests ---

export const createEncounter = (data: any): Promise<Encounter> => {
    return fetchApi<Encounter>(`${API_BASE_URL}/encounters`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const downloadReport = async (
    serviceRequestId: string,
    withHeader: boolean = true,
    reportType: 'regular' | 'smart' = 'regular'
): Promise<Blob> => {
    const url = `${API_BASE_URL}/reports/pdf/${serviceRequestId}?withHeader=${withHeader}&reportType=${encodeURIComponent(reportType)}`;
    const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        let message = errorText || `HTTP error! status: ${response.status}`;
        try {
            const parsed = errorText ? JSON.parse(errorText) : null;
            if (parsed?.message || parsed?.error) {
                message = parsed.message || parsed.error;
            }
        } catch {
            // Non-JSON error response; keep fallback message
        }
        throw new Error(message);
    }

    return response.blob();
};

export const getReportPdfUrl = (
    serviceRequestId: string,
    withHeader: boolean = true,
    reportType: 'regular' | 'smart' = 'regular'
): string => {
    return `${API_BASE_URL}/reports/pdf/${encodeURIComponent(serviceRequestId)}?withHeader=${withHeader}&reportType=${encodeURIComponent(reportType)}`;
};

export const downloadReportByLocalValue = async (
    localReportValue: string,
    withHeader: boolean = true,
    reportType: 'regular' | 'smart' = 'regular'
): Promise<Blob> => {
    const url = `${API_BASE_URL}/reports/pdf/by-value/${encodeURIComponent(localReportValue)}?withHeader=${withHeader}&reportType=${encodeURIComponent(reportType)}`;
    const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        let message = errorText || `HTTP error! status: ${response.status}`;
        try {
            const parsed = errorText ? JSON.parse(errorText) : null;
            if (parsed?.message || parsed?.error) {
                message = parsed.message || parsed.error;
            }
        } catch {
            // Non-JSON error response; keep fallback message
        }
        throw new Error(message);
    }

    return response.blob();
};

export const getReportApprovalStatus = (serviceRequestId: string): Promise<ReportApprovalStatus> => {
    return fetchApi<ReportApprovalStatus>(`${API_BASE_URL}/reports/approval-status/${serviceRequestId}`);
};

export const createServiceRequest = (data: any): Promise<ServiceRequest> => {
    return fetchApi<ServiceRequest>(`${API_BASE_URL}/service-requests`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateServiceRequest = (serviceRequestId: string | number, data: any): Promise<ServiceRequest> => {
    return fetchApi<ServiceRequest>(`${API_BASE_URL}/service-requests/${serviceRequestId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const getEncounterById = (encounterId: string): Promise<Encounter> => {
    return fetchApi<Encounter>(`${API_BASE_URL}/encounters/${encounterId}/details`);
};

export const updateEncounterStatus = (encounterId: string, data: any): Promise<Encounter> => {
    return fetchApi<Encounter>(`${API_BASE_URL}/encounters/${encounterId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const updateEncounterWorkflowStatus = (encounterId: string, status: string): Promise<Encounter> => {
    return fetchApi<Encounter>(`${API_BASE_URL}/encounters/${encounterId}/workflow-status?status=${encodeURIComponent(status)}`, {
        method: 'PUT'
    });
};

export const getServiceRequestById = (serviceRequestId: string): Promise<ServiceRequest> => {
    return fetchApi<ServiceRequest>(`${API_BASE_URL}/service-requests/${serviceRequestId}`);
};

export const getServiceRequestAnalytes = (serviceRequestId: number): Promise<GroupedAnalyte[]> => {
    return fetchApi<GroupedAnalyte[]>(`${API_BASE_URL}/service-requests/${serviceRequestId}/analytes`);
};

export const updateServiceRequestStatus = (serviceRequestId: string, data: any): Promise<ServiceRequest> => {
    return fetchApi<ServiceRequest>(`${API_BASE_URL}/service-requests/${serviceRequestId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

// --- Observations (Test Results) ---

export const createObservationForServiceRequest = (serviceRequestId: number, observationData: any): Promise<Observation> => {
    return fetchApi<Observation>(`${API_BASE_URL}/service-requests/${serviceRequestId}/observations`, {
        method: 'POST',
        body: JSON.stringify(observationData),
    });
};

export const getObservationsForServiceRequest = (serviceRequestId: string): Promise<Observation[]> => {
    return fetchApi<Observation[]>(`${API_BASE_URL}/service-requests/${serviceRequestId}/observations`);
};

export const getHistoricalObservationSeriesForServiceRequest = (
    serviceRequestId: string,
    limitPerAnalyte: number = 6
): Promise<Record<string, Array<{ value: number; effectiveDateTime: string; observationId: number }>>> => {
    return fetchApi<Record<string, Array<{ value: number; effectiveDateTime: string; observationId: number }>>>(
        `${API_BASE_URL}/service-requests/${serviceRequestId}/observations/history?limitPerAnalyte=${encodeURIComponent(limitPerAnalyte)}`
    );
};

export const addObservation = (data: any): Promise<Observation> => {
    return fetchApi<Observation>(`${API_BASE_URL}/observations`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const sendObservationsForVerification = (data: any): Promise<any> => {
    return fetchApi<any>(`${API_BASE_URL}/observations/send-for-verification`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const approveObservations = (data: any): Promise<any> => {
    return fetchApi<any>(`${API_BASE_URL}/observations/approve`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

const normalizeNumericId = (id: string | number): number => {
    if (typeof id === 'number') {
        return id;
    }

    const match = String(id).match(/(\d+)$/);
    if (!match) {
        throw new Error(`Invalid ID format: ${id}`);
    }

    return Number(match[1]);
};

export const updateObservation = (observationId: string | number, observationData: any): Promise<Observation> => {
    const normalizedId = normalizeNumericId(observationId);
    return fetchApi<Observation>(`${API_BASE_URL}/observations/${normalizedId}`, {
        method: 'PUT',
        body: JSON.stringify(observationData),
    });
};

export const saveObservationsBatch = (
    serviceRequestId: number,
    items: Array<{
        observationId?: number;
        specimenId?: number;
        analyteId: number;
        valueNumeric?: number;
        valueString?: string;
        valueCode?: string;
        valueCodeSystem?: string;
        comments?: string;
        effectiveDateTime?: string;
    }>
): Promise<Observation[]> => {
    return fetchApi<Observation[]>(`${API_BASE_URL}/observations/batch`, {
        method: 'POST',
        body: JSON.stringify({ serviceRequestId, items }),
    });
};

// --- Specimen ---

export const createSpecimen = (data: any): Promise<Specimen> => {
    return fetchApi<Specimen>(`${API_BASE_URL}/specimens`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getSpecimensByEncounter = (encounterId: string): Promise<Specimen[]> => {
    return fetchApi<Specimen[]>(`${API_BASE_URL}/specimens/by-encounter/${encounterId}`);
};

export const getSpecimensByServiceRequest = (serviceRequestId: string | number): Promise<Specimen[]> => {
    return fetchApi<Specimen[]>(`${API_BASE_URL}/specimens/by-service-request/${serviceRequestId}`);
};

export const scanSpecimenByBarcode = (barcodeValue: string): Promise<Specimen> => {
    const encodedValue = encodeURIComponent(barcodeValue);
    return fetchApi<Specimen>(`${API_BASE_URL}/specimens/scan?barcodeValue=${encodedValue}`);
};

export const regenerateSpecimenBarcode = (
    specimenId: string | number,
    payload: { reason: string; force?: boolean }
): Promise<Specimen> => {
    return fetchApi<Specimen>(`${API_BASE_URL}/specimens/${specimenId}/barcode/regenerate`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
};

export const getSpecimenById = (specimenId: string): Promise<Specimen> => {
    return fetchApi<Specimen>(`${API_BASE_URL}/specimens/${specimenId}`);
};

export const updateSpecimenStatus = (specimenId: string, data: any): Promise<Specimen> => {
    return fetchApi<Specimen>(`${API_BASE_URL}/specimens/${specimenId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const updateEncounterReferringDoctor = (
    encounterId: number,
    data: { referenceDoctor: string; referringDoctorId?: number | null }
): Promise<Encounter> => {
    return fetchApi<Encounter>(`${API_BASE_URL}/encounters/${encounterId}/referring-doctor`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
};

