import { API_BASE_URL, fetchApi, fetchWithTimeout, getAuthHeaders, type Paginated } from '../httpClient';
import type { Patient, PatientRegistrationResponse, PatientUpdateRequest } from '../../types';
export type { Paginated } from '../httpClient';

// --- Patients ---

export const registerPatient = (data: any): Promise<PatientRegistrationResponse> => {
    return fetchApi<PatientRegistrationResponse>(`${API_BASE_URL}/patients/register`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getPatientById = (patientId: number): Promise<PatientRegistrationResponse> => {
    return fetchApi<PatientRegistrationResponse>(`${API_BASE_URL}/patients/${patientId}`);
};

export const updatePatient = (patientId: number, data: PatientUpdateRequest): Promise<PatientRegistrationResponse> => {
    return fetchApi<PatientRegistrationResponse>(`${API_BASE_URL}/patients/${patientId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export interface PatientExportRow {
    id: number;
    mrn: string;
    firstName: string;
    lastName: string;
    gender: string;
    dateOfBirth?: string | null;
    contactPhone?: string | null;
    contactEmail?: string | null;
    testsDone?: string;
    invoiceNumbers?: string;
    billStatuses?: string;
    totalBilled: number;
    totalPaid: number;
    totalDue: number;
    lastPaymentMethod?: string;
    lastPaymentDate?: string;
}

export const previewPatientData = (filters: {
    startDate?: string;
    endDate?: string;
    gender?: string;
    search?: string;
    page?: number;
    size?: number;
} = {}): Promise<Paginated<PatientExportRow>> => {
    const orgId = localStorage.getItem('organizationId') || '';
    const params = new URLSearchParams({
        organizationId: orgId,
        page: String(filters.page ?? 0),
        size: String(filters.size ?? 10),
    });
    if (filters.startDate) {
        params.append('startDate', filters.startDate);
    }
    if (filters.endDate) {
        params.append('endDate', filters.endDate);
    }
    if (filters.gender && filters.gender !== 'ALL') {
        params.append('gender', filters.gender);
    }
    if (filters.search) {
        params.append('search', filters.search);
    }

    return fetchApi<Paginated<PatientExportRow>>(`${API_BASE_URL}/patients/data/preview?${params.toString()}`);
};

export const exportPatientData = async (filters: {
    startDate?: string;
    endDate?: string;
    gender?: string;
    search?: string;
} = {}): Promise<Blob> => {
    const orgId = localStorage.getItem('organizationId') || '';
    const params = new URLSearchParams({ organizationId: orgId });
    if (filters.startDate) {
        params.append('startDate', filters.startDate);
    }
    if (filters.endDate) {
        params.append('endDate', filters.endDate);
    }
    if (filters.gender) {
        params.append('gender', filters.gender);
    }
    if (filters.search) {
        params.append('search', filters.search);
    }

    const response = await fetch(`${API_BASE_URL}/patients/data/export?${params.toString()}`, {
        method: 'GET',
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.blob();
};

export const getDashboardData = (days: 1 | 7 | 30 | 90 = 7): Promise<DashboardData> => {
    return fetchApi<DashboardData>(`${API_BASE_URL}/dashboard?days=${days}`);
};

export const uploadFile = async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('token');
    const headers: HeadersInit = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/storage/upload`, {
        method: 'POST',
        headers,
        body: formData,
    });

    if (!response.ok) {
        const errorText = await response.text();
        try {
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.message || errorData.error || `Upload failed (Status ${response.status})`);
        } catch (parseErr) {
            if (parseErr instanceof Error && !(parseErr instanceof SyntaxError)) {
                throw parseErr;
            }
            throw new Error(errorText || `Upload failed (Status ${response.status})`);
        }
    }

    return response.json();
};


export const getPatientsByOrganization = (organizationId: string): Promise<PatientRegistrationResponse[]> => {
    return fetchApi<PatientRegistrationResponse[]>(`${API_BASE_URL}/patients/by-organization/${organizationId}`);
};

export const fetchPhrUser = (mobile?: string, relationship?: string, accessCode?: string): Promise<any> => {
    const params = new URLSearchParams();
    if (mobile) {
        params.append('mobile', mobile);
    }
    if (relationship && relationship !== 'none') {
        params.append('relationship', relationship);
    }
    if (accessCode) {
        params.append('accessCode', accessCode);
    }
    return fetchApi<any>(`${API_BASE_URL}/patients/phr-lookup?${params.toString()}`);
};

export const searchPatients = (organizationId: string, query: string, page: number, size: number): Promise<Paginated<PatientRegistrationResponse>> => {
    return fetchApi<Paginated<PatientRegistrationResponse>>(`${API_BASE_URL}/patients/by-organization/${organizationId}/search?query=${query}&page=${page}&size=${size}`);
};

