import { API_BASE_URL, fetchApi } from './httpClient';

export interface SubscriptionPlan {
    id: number;
    planName: string;
    price: number;
    discountedPrice: number;
    discountPercentage: number;
    trialDays: number;
    description: string;
    isActive: boolean;
    maxUsers: number;
    maxTestsPerMonth: number;
    maxReports: number;
    includesAdvancedAnalytics: boolean;
    includesCustomBranding: boolean;
    includesApiAccess: boolean;
    includesPrioritySupport: boolean;
}

export interface SubscriptionDetails {
    id: number;
    status: string;
    planName: string;
    monthlyAmount: number;
    discountedAmount: number;
    trialEndDate: string;
    currentCycleEnd: string;
}

export interface SubscriptionSummary {
    isOnTrial: boolean;
    hasUsedTrial?: boolean;
    hasActiveSubscription: boolean;
    currentPlanName: string;
    monthlyAmount?: number;
    discountedAmount?: number;
    status: string;
    daysRemainingInTrial?: number;
    daysUntilNextBilling?: number;
    nextBillingDate?: string;
    expiryDate?: string;
}

export const getSubscriptionPlans = (): Promise<SubscriptionPlan[]> =>
    fetchApi<SubscriptionPlan[]>(`${API_BASE_URL}/subscriptions/plans`);

export const getOrganizationSubscriptionSummary = (
    organizationId: string | number
): Promise<SubscriptionSummary> =>
    fetchApi<SubscriptionSummary>(
        `${API_BASE_URL}/subscriptions/organization/${organizationId}/summary`
    );

export const getOrganizationSubscription = (
    organizationId: string | number
): Promise<SubscriptionDetails> =>
    fetchApi<SubscriptionDetails>(
        `${API_BASE_URL}/subscriptions/organization/${organizationId}`
    );

export const initiateSubscription = (
    organizationId: string | number,
    payload: Record<string, unknown>
): Promise<any> =>
    fetchApi<any>(`${API_BASE_URL}/subscriptions/initiate?organizationId=${organizationId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const confirmSubscriptionPayment = (payload: Record<string, unknown>): Promise<any> =>
    fetchApi<any>(`${API_BASE_URL}/subscriptions/confirm`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
