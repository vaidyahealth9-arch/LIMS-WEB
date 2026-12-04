import { API_BASE_URL, fetchApi, fetchWithTimeout, getAuthHeaders } from '../httpClient';
import type {
    Organization, User, UserCreateRequest, UserUpdateRequest,
    OrganizationTest, MasterTest, TestCatalogImportResponse,
} from '../../types';

// --- Organizations (Labs) ---

export const addOrganization = (data: any): Promise<Organization> => {
    return fetchApi<Organization>(`${API_BASE_URL}/organizations`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getAllOrganizations = (): Promise<Organization[]> => {
    return fetchApi<Organization[]>(`${API_BASE_URL}/organizations`);
};

export const getOrganizationById = (organizationId: string): Promise<Organization> => {
    return fetchApi<Organization>(`${API_BASE_URL}/organizations/${organizationId}`);
};

export const updateOrganizationReportBranding = (
    organizationId: string,
    payload: {
        reportHeaderImage?: string;
        reportFooterImage?: string;
        reportHeaderMarginMm?: number;
        reportFooterMarginMm?: number;
        reportHeaderHeightMm?: number;
        reportFooterHeightMm?: number;
        gstin?: string;
    }
): Promise<Organization> => {
    return fetchApi<Organization>(`${API_BASE_URL}/organizations/${organizationId}/report-branding`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
};

// --- Users (Practitioners) ---

export const addUser = (data: UserCreateRequest): Promise<User> => {
    return fetchApi<User>(`${API_BASE_URL}/users`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getAllUsers = (): Promise<User[]> => {
    return fetchApi<User[]>(`${API_BASE_URL}/users`);
};

export const getUsersByOrganization = (organizationId: string): Promise<User[]> => {
    return fetchApi<User[]>(`${API_BASE_URL}/users/by-organization/${organizationId}`);
};

export const updateUser = (userId: number, data: UserUpdateRequest): Promise<User> => {
    return fetchApi<User>(`${API_BASE_URL}/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const toggleUserActiveStatus = (userId: number, isActive: boolean): Promise<User> => {
    return fetchApi<User>(`${API_BASE_URL}/users/${userId}/active?isActive=${isActive}`, {
        method: 'PATCH',
    });
};

export const deleteUser = (userId: number): Promise<void> => {
    return fetchApi<void>(`${API_BASE_URL}/users/${userId}`, {
        method: 'DELETE',
    }).catch((error) => {
        const message = error instanceof Error ? error.message.toLowerCase() : '';
        const shouldFallbackToPostDelete =
            message.includes("request method 'delete' is not supported") ||
            message.includes('method not allowed') ||
            message.includes('405');

        if (!shouldFallbackToPostDelete) {
            throw error;
        }

        return fetchApi<void>(`${API_BASE_URL}/users/${userId}/delete`, {
            method: 'POST',
        }).catch((postDeleteError) => {
            const postDeleteMessage = postDeleteError instanceof Error ? postDeleteError.message.toLowerCase() : '';
            const shouldFallbackToDeactivate =
                postDeleteMessage.includes('not found') ||
                postDeleteMessage.includes('no static resource') ||
                postDeleteMessage.includes('404');

            if (!shouldFallbackToDeactivate) {
                throw postDeleteError;
            }

            return fetchApi<void>(`${API_BASE_URL}/users/${userId}/active?isActive=false`, {
                method: 'PATCH',
            });
        });
    });
};

// --- Lab-Specific Test Catalogs ---

export const enableTestForLab = (organizationId: string, data: any): Promise<any> => {
    return fetchApi<any>(`${API_BASE_URL}/organizations/${organizationId}/tests`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const getEnabledTestsForLab = (organizationId: string): Promise<OrganizationTest[]> => {
    return fetchApi<OrganizationTest[]>(`${API_BASE_URL}/organizations/${organizationId}/tests/enabled`);
};

export const getAllOrganizationTestsForLab = (organizationId: string): Promise<OrganizationTest[]> => {
    return fetchApi<OrganizationTest[]>(`${API_BASE_URL}/organizations/${organizationId}/tests`);
};

export const getAllMasterTests = (): Promise<MasterTest[]> => {
    return fetchApi<MasterTest[]>(`${API_BASE_URL}/tests`);
};

export const createCustomTest = (data: {
    testName: string;
    department?: string;
    organizationId?: number;
}): Promise<MasterTest> => {
    return fetchApi<MasterTest>(`${API_BASE_URL}/tests`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const updateCustomTest = (
    testId: number | string,
    data: { testName?: string; department?: string }
): Promise<MasterTest> => {
    return fetchApi<MasterTest>(`${API_BASE_URL}/tests/${testId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
};

export const importTestCatalogFromFile = async (file: File, dryRun: boolean): Promise<TestCatalogImportResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('token');
    const headers: HeadersInit = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetchWithTimeout(`${API_BASE_URL}/tests/import/file?dryRun=${dryRun}`, {
        method: 'POST',
        headers,
        body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
};

export const importTestCatalogFromJson = (
    tests: Array<Record<string, unknown>>,
    dryRun: boolean
): Promise<TestCatalogImportResponse> => {
    return fetchApi<TestCatalogImportResponse>(`${API_BASE_URL}/tests/import?dryRun=${dryRun}`, {
        method: 'POST',
        body: JSON.stringify({ tests }),
    });
};


// ==================== SATELLITE BRANCHES & COLLECTION CENTRES ====================

export const getSatelliteBranches = (parentOrgId: string | number): Promise<Organization[]> => {
    return fetchApi<Organization[]>(`${API_BASE_URL}/organizations/${parentOrgId}/satellite-branches`);
};

