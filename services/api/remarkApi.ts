import { API_BASE_URL, fetchApi } from '../httpClient';

export interface OrganizationRemarkPreset {
    id: number;
    organizationId: number;
    category: string;
    label: string;
    remarkText: string;
    isActive: boolean;
}

export interface ServiceRequestTestRemark {
    id: number;
    organizationId: number;
    serviceRequestId: number;
    testId: number;
    remarkText: string;
    authorName?: string;
    updatedAt?: string;
}

export const getRemarkPresets = (activeOnly: boolean = true): Promise<OrganizationRemarkPreset[]> =>
    fetchApi<OrganizationRemarkPreset[]>(`${API_BASE_URL}/remark-presets?activeOnly=${activeOnly}`);

export const createRemarkPreset = (payload: {
    category: string;
    label: string;
    remarkText: string;
}): Promise<OrganizationRemarkPreset> =>
    fetchApi<OrganizationRemarkPreset>(`${API_BASE_URL}/remark-presets`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const updateRemarkPreset = (
    id: number,
    payload: Partial<{ category: string; label: string; remarkText: string; isActive: boolean }>
): Promise<OrganizationRemarkPreset> =>
    fetchApi<OrganizationRemarkPreset>(`${API_BASE_URL}/remark-presets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });

export const deleteRemarkPreset = (id: number): Promise<void> =>
    fetchApi<void>(`${API_BASE_URL}/remark-presets/${id}`, {
        method: 'DELETE',
    });

export const getServiceRequestTestRemarks = (serviceRequestId: number | string): Promise<ServiceRequestTestRemark[]> =>
    fetchApi<ServiceRequestTestRemark[]>(`${API_BASE_URL}/service-requests/${serviceRequestId}/test-remarks`);

export const upsertServiceRequestTestRemark = (
    serviceRequestId: number | string,
    testId: number | string,
    remarkText: string,
    authorName?: string
): Promise<ServiceRequestTestRemark | null> =>
    fetchApi<ServiceRequestTestRemark | null>(`${API_BASE_URL}/service-requests/${serviceRequestId}/test-remarks/${testId}`, {
        method: 'PUT',
        body: JSON.stringify({ remarkText, authorName }),
    });
