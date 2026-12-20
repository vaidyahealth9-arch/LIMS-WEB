import { fetchApi } from '../httpClient';
import type { PatientRegistrationResponse } from '../../types';

export interface WalkInQueueEntry {
    id: number;
    organizationId: number;
    organizationName: string;
    tokenNumber: string;
    queueDate: string;
    firstName: string;
    lastName?: string | null;
    gender: string;
    dateOfBirth?: string | null;
    ageYears?: number | null;
    contactPhone: string;
    relationship?: string | null;
    phrPatientId?: string | null;
    status: 'WAITING' | 'IN_PROGRESS' | 'ADMITTED' | 'DISMISSED' | 'EXPIRED';
    admittedPatientId?: number | null;
    createdAt: string;
}

export interface WalkInAdmitResponse {
    queueEntry: WalkInQueueEntry;
    patient: PatientRegistrationResponse;
}

export interface WalkInQueueConfig {
    phrWebUrl: string;
}

export const getWalkInQueueConfig = async (): Promise<WalkInQueueConfig> => {
    return fetchApi<WalkInQueueConfig>('/api/walkin-queue/config');
};

export const getDefaultPhrWebUrl = (): string => {
    const envUrl = (import.meta as any).env?.VITE_PHR_WEB_URL;
    if (envUrl) return String(envUrl).replace(/\/+$/, '');
    if (typeof window !== 'undefined' && window.location.hostname.includes('vaidyahealth.com')) {
        return window.location.hostname.startsWith('dev.')
            ? 'https://dev.phr.vaidyahealth.com'
            : 'https://phr.vaidyahealth.com';
    }
    return 'http://localhost:5173';
};

export const resolvePhrWebUrl = async (): Promise<string> => {
    const fallback = getDefaultPhrWebUrl();
    try {
        const cfg = await getWalkInQueueConfig();
        const url = cfg?.phrWebUrl?.trim().replace(/\/+$/, '');
        if (!url) return fallback;
        const isLocalFallback = url.includes('localhost') || url.includes('127.0.0.1');
        const isProdHost =
            typeof window !== 'undefined' &&
            !['localhost', '127.0.0.1'].includes(window.location.hostname);
        return isLocalFallback && isProdHost ? fallback : url;
    } catch {
        return fallback;
    }
};

export const getTodayWalkInQueue = async (organizationId?: number): Promise<WalkInQueueEntry[]> => {
    const query = organizationId ? `?organizationId=${organizationId}` : '';
    return fetchApi<WalkInQueueEntry[]>(`/api/walkin-queue/today${query}`);
};

export const admitWalkInQueueEntry = async (id: number): Promise<WalkInAdmitResponse> => {
    return fetchApi<WalkInAdmitResponse>(`/api/walkin-queue/${id}/admit`, {
        method: 'POST',
    });
};

export const completeWalkInQueueEntry = async (id: number): Promise<WalkInQueueEntry> => {
    return fetchApi<WalkInQueueEntry>(`/api/walkin-queue/${id}/complete`, {
        method: 'POST',
    });
};

export const dismissWalkInQueueEntry = async (id: number): Promise<WalkInQueueEntry> => {
    return fetchApi<WalkInQueueEntry>(`/api/walkin-queue/${id}/dismiss`, {
        method: 'POST',
    });
};
