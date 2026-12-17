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
    status: 'WAITING' | 'ADMITTED' | 'DISMISSED' | 'EXPIRED';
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

export const getTodayWalkInQueue = async (organizationId?: number): Promise<WalkInQueueEntry[]> => {
    const query = organizationId ? `?organizationId=${organizationId}` : '';
    return fetchApi<WalkInQueueEntry[]>(`/api/walkin-queue/today${query}`);
};

export const admitWalkInQueueEntry = async (id: number): Promise<WalkInAdmitResponse> => {
    return fetchApi<WalkInAdmitResponse>(`/api/walkin-queue/${id}/admit`, {
        method: 'POST',
    });
};

export const dismissWalkInQueueEntry = async (id: number): Promise<WalkInQueueEntry> => {
    return fetchApi<WalkInQueueEntry>(`/api/walkin-queue/${id}/dismiss`, {
        method: 'POST',
    });
};
