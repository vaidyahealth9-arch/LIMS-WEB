import { API_BASE_URL, Paginated, fetchApi } from '../httpClient';

export interface ActivityLogEntry {
    id: number;
    organizationId: number;
    actorUserId?: number | null;
    actorUsername: string;
    actorRole?: string | null;
    module: string;
    actionCode: string;
    summary: string;
    severity: 'INFO' | 'SENSITIVE' | 'CRITICAL' | string;
    entityType: string;
    entityId: string;
    entityDisplay?: string | null;
    parentEntityType?: string | null;
    parentEntityId?: string | null;
    changes?: Record<string, { before?: unknown; after?: unknown }> | null;
    metadata?: Record<string, unknown> | null;
    ipAddress?: string | null;
    requestId?: string | null;
    createdAt: string;
}

export interface ClientAuditEventPayload {
    module: string;
    actionCode: string;
    summary: string;
    entityType: string;
    entityId: string;
    entityDisplay?: string;
    parentEntityType?: string;
    parentEntityId?: string;
    severity?: 'INFO' | 'SENSITIVE' | 'CRITICAL';
    metadata?: Record<string, unknown>;
}

export interface AuditSearchParams {
    actorUserId?: number;
    module?: string;
    actionCode?: string;
    severity?: string;
    entityType?: string;
    entityId?: string;
    search?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    size?: number;
}

export const recordClientAuditEvent = async (payload: ClientAuditEventPayload): Promise<void> => {
    await fetchApi<void>(`${API_BASE_URL}/v1/audit-logs/client-event`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
};

export const getEntityActivityTimeline = async (
    entityType: string,
    entityId: string | number,
    page: number = 0,
    size: number = 25
): Promise<Paginated<ActivityLogEntry>> => {
    return fetchApi<Paginated<ActivityLogEntry>>(
        `${API_BASE_URL}/v1/audit-logs/entity/${encodeURIComponent(entityType)}/${encodeURIComponent(String(entityId))}?page=${page}&size=${size}`
    );
};

export const searchAuditLogs = async (params: AuditSearchParams = {}): Promise<Paginated<ActivityLogEntry>> => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
        }
    });
    return fetchApi<Paginated<ActivityLogEntry>>(`${API_BASE_URL}/v1/audit-logs?${query.toString()}`);
};
