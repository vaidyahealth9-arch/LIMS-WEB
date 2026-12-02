export interface PlatformOrganizationSummary {
    id: number;
    organizationName: string;
    orgType: string;
    localIdentifierValue: string;
    contactPhone?: string;
    contactEmail?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    gstin?: string;
    abdmFacilityId?: string;
    isActive: boolean;
    createdAt?: string;
    parentOrganizationId?: number | null;
    isCollectionCentre?: boolean;
    branchCount: number;
    adminUserId?: number;
    adminUsername?: string;
    adminUserActive?: boolean;
    subscriptionId?: number;
    planId?: number;
    planName?: string;
    subscriptionStatus: string;
    currentCycleStart?: string;
    currentCycleEnd?: string;
    trialEndDate?: string;
    discountedAmount?: number;
    paymentMethod?: string;
}

export interface SubscriptionPlanOption {
    id: number;
    planName: string;
    price: number;
    discountedPrice: number;
    discountPercentage: number;
    trialDays: number;
    billingCycle: string;
    billingMonths: number;
    description?: string;
}

export interface SubscriptionPaymentRecord {
    id: number;
    subscriptionId: number;
    razorpayPaymentId?: string;
    status: string;
    amount: number;
    netAmount?: number;
    currency: string;
    paymentDate?: string;
    cycleStart?: string;
    cycleEnd?: string;
    notes?: string;
    paymentMethod?: string;
    referenceNumber?: string;
    createdAt: string;
}

export interface OnboardOrganizationPayload {
    organizationName: string;
    orgType: string;
    localIdentifierValue: string;
    contactPhone?: string;
    contactEmail?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    abdmFacilityId?: string;
    gstin?: string;
    adminUsername: string;
    adminPassword: string;
    adminFirstName: string;
    adminLastName?: string;
    adminPhone?: string;
    adminEmail?: string;
    assignSubscription?: boolean;
    planId?: number;
    subscriptionStatus?: string;
    startDate?: string;
    endDate?: string;
    paymentMethod?: string;
    amountPaid?: number;
    referenceNumber?: string;
    notes?: string;
}

export interface ManualSubscriptionPayload {
    planId: number;
    status: 'ACTIVE' | 'TRIAL';
    startDate: string;
    endDate: string;
    paymentMethod: string;
    amountPaid?: number;
    referenceNumber?: string;
    notes?: string;
    extendExisting?: boolean;
}

export interface OrganizationUpdatePayload {
    organizationName: string;
    orgType: string;
    contactPhone?: string;
    contactEmail?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    abdmFacilityId?: string;
    gstin?: string;
}

const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
};

const handleResponse = async <T>(res: Response): Promise<T> => {
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: `Request failed (${res.status})` }));
        throw new Error(err.message || err.error || `Request failed (${res.status})`);
    }
    return res.json();
};

export const listPlatformOrganizations = async (
    search?: string,
    status?: string
): Promise<PlatformOrganizationSummary[]> => {
    const params = new URLSearchParams();
    if (search?.trim()) params.set('search', search.trim());
    if (status && status !== 'ALL') params.set('status', status);
    const qs = params.toString();
    const res = await fetch(`/api/platform-admin/organizations${qs ? `?${qs}` : ''}`, {
        headers: getAuthHeaders(),
    });
    return handleResponse<PlatformOrganizationSummary[]>(res);
};

export const listSatelliteBranches = async (
    parentOrgId: number
): Promise<PlatformOrganizationSummary[]> => {
    const res = await fetch(`/api/platform-admin/organizations/${parentOrgId}/branches`, {
        headers: getAuthHeaders(),
    });
    return handleResponse<PlatformOrganizationSummary[]>(res);
};

export const getSubscriptionPlans = async (): Promise<SubscriptionPlanOption[]> => {
    const res = await fetch('/api/subscriptions/plans', {
        headers: getAuthHeaders(),
    });
    return handleResponse<SubscriptionPlanOption[]>(res);
};

export const onboardOrganization = async (
    payload: OnboardOrganizationPayload
): Promise<{ organization: PlatformOrganizationSummary; message: string }> => {
    const res = await fetch('/api/platform-admin/organizations/onboard', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse(res);
};

export const updateOrganization = async (
    orgId: number,
    payload: OrganizationUpdatePayload
): Promise<PlatformOrganizationSummary> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse<PlatformOrganizationSummary>(res);
};

export const updateOrganizationStatus = async (
    orgId: number,
    active: boolean
): Promise<PlatformOrganizationSummary> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/status?active=${active}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
    });
    return handleResponse<PlatformOrganizationSummary>(res);
};

export const resetAdminPassword = async (
    orgId: number,
    newPassword: string,
    userId?: number
): Promise<{ success: boolean; message: string }> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/reset-admin-password`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ newPassword, userId }),
    });
    return handleResponse(res);
};

export const assignManualSubscription = async (
    orgId: number,
    payload: ManualSubscriptionPayload
): Promise<PlatformOrganizationSummary> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/subscriptions/manual`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse<PlatformOrganizationSummary>(res);
};

export const getOrganizationPayments = async (
    orgId: number
): Promise<SubscriptionPaymentRecord[]> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/payments`, {
        headers: getAuthHeaders(),
    });
    return handleResponse<SubscriptionPaymentRecord[]>(res);
};

export interface BranchUsersGroup {
    branchId: number;
    branchName: string;
    localIdentifierValue: string;
    isCollectionCentre: boolean;
    isActive: boolean;
    users: PlatformUserSummary[];
}

export interface GroupedOrganizationUsers {
    organizationId: number;
    organizationName: string;
    localIdentifierValue: string;
    parentUsers: PlatformUserSummary[];
    branches: BranchUsersGroup[];
}

export interface CreatePlatformUserPayload {
    targetOrganizationId?: number;
    username: string;
    password: string;
    roles: string[];
    firstName: string;
    lastName?: string;
    phone?: string;
    email?: string;
}

export interface CreateSatelliteBranchPayload {
    organizationName: string;
    orgType: string;
    localIdentifierValue: string;
    isCollectionCentre?: boolean;
    contactPhone?: string;
    contactEmail?: string;
    city?: string;
    state?: string;
}

export const getGroupedOrganizationUsers = async (
    orgId: number
): Promise<GroupedOrganizationUsers> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/users-grouped`, {
        headers: getAuthHeaders(),
    });
    return handleResponse<GroupedOrganizationUsers>(res);
};

export const createPlatformUser = async (
    orgId: number,
    payload: CreatePlatformUserPayload
): Promise<PlatformUserSummary> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/users`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse<PlatformUserSummary>(res);
};

export const createSatelliteBranch = async (
    orgId: number,
    payload: CreateSatelliteBranchPayload
): Promise<PlatformOrganizationSummary> => {
    const res = await fetch(`/api/platform-admin/organizations/${orgId}/branches`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse<PlatformOrganizationSummary>(res);
};

export interface PlatformUserSummary {
    id: number;
    username: string;
    roles: string[];
    isActive: boolean;
    organizationId?: number;
    organizationName?: string;
    practitionerFirstName?: string;
    practitionerLastName?: string;
    createdAt?: string;
}

export const listPlatformUsers = async (params?: {
    organizationId?: number;
    role?: string;
    search?: string;
    active?: boolean;
}): Promise<PlatformUserSummary[]> => {
    const qs = new URLSearchParams();
    if (params?.organizationId) qs.set('organizationId', String(params.organizationId));
    if (params?.role && params.role !== 'ALL') qs.set('role', params.role);
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.active !== undefined) qs.set('active', String(params.active));
    const query = qs.toString();
    const res = await fetch(`/api/platform-admin/users${query ? `?${query}` : ''}`, {
        headers: getAuthHeaders(),
    });
    return handleResponse<PlatformUserSummary[]>(res);
};

export const togglePlatformUserActive = async (
    userId: number,
    active: boolean
): Promise<PlatformUserSummary> => {
    const res = await fetch(`/api/platform-admin/users/${userId}/active?active=${active}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
    });
    return handleResponse<PlatformUserSummary>(res);
};
