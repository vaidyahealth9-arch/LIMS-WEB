import { API_BASE_URL, fetchApi, type Paginated } from '../httpClient';
import type { Bill, BillableDetails } from '../../types';

// --- Billing ---

const toNumberSafe = (value: unknown, fallback = 0): number => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) return parsed;
    }
    return fallback;
};

const normalizeBill = (rawBill: any): Bill => {
    const testItemsFromServiceRequests = Array.isArray(rawBill?.serviceRequests)
        ? rawBill.serviceRequests.flatMap((sr: any) =>
            Array.isArray(sr?.requestedTests)
                ? sr.requestedTests
                    .filter((t: any) => typeof t?.testName === 'string' && t.testName.trim().length > 0)
                    .map((t: any) => ({
                        testName: t.testName,
                        price: toNumberSafe(t?.price),
                    }))
                : []
        )
        : [];

    const testsFromServiceRequests = Array.isArray(rawBill?.serviceRequests)
        ? rawBill.serviceRequests.flatMap((sr: any) =>
            Array.isArray(sr?.requestedTests)
                ? sr.requestedTests
                    .map((t: any) => t?.testName)
                    .filter((name: unknown): name is string => typeof name === 'string' && name.trim().length > 0)
                : []
        )
        : [];

    const normalizedTests: string[] = Array.isArray(rawBill?.tests)
        ? rawBill.tests
        : Array.isArray(rawBill?.testItems)
            ? rawBill.testItems
                .map((item: any) => item?.testName)
                .filter((name: unknown): name is string => typeof name === 'string' && name.trim().length > 0)
            : testsFromServiceRequests;

    const normalizedTestItems = Array.isArray(rawBill?.testItems)
        ? rawBill.testItems.map((item: any) => ({
            testName: item?.testName ?? 'Unnamed Test',
            price: toNumberSafe(item?.price),
        }))
        : testItemsFromServiceRequests.length > 0
            ? testItemsFromServiceRequests
            : normalizedTests.map((testName) => ({ testName, price: 0 }));

    const normalizedServiceRequestIds: number[] = Array.isArray(rawBill?.serviceRequestIds)
        ? rawBill.serviceRequestIds.map((id: unknown) => toNumberSafe(id)).filter((id: number) => id > 0)
        : Array.isArray(rawBill?.serviceRequests)
            ? rawBill.serviceRequests
                .map((sr: any) => toNumberSafe(sr?.serviceRequestId))
                .filter((id: number) => id > 0)
            : [];

    return {
        ...rawBill,
        billId: toNumberSafe(rawBill?.billId ?? rawBill?.id),
        encounterId: toNumberSafe(rawBill?.encounterId),
        organizationId: toNumberSafe(rawBill?.organizationId),
        invoiceNumber: rawBill?.invoiceNumber ?? '',
        invoiceDate: rawBill?.invoiceDate ?? new Date().toISOString(),
        patientName: rawBill?.patientName ?? '',
        patientMrn: rawBill?.patientMrn ?? '',
        localEncounterId: rawBill?.localEncounterId ?? rawBill?.encounterLocalValue ?? 'N/A',
        organizationName: rawBill?.organizationName,
        totalAmount: toNumberSafe(rawBill?.totalAmount),
        discountAmount: toNumberSafe(rawBill?.discountAmount),
        netAmount: toNumberSafe(rawBill?.netAmount),
        paidAmount: toNumberSafe(rawBill?.paidAmount),
        dueAmount: toNumberSafe(rawBill?.dueAmount),
        discountPercentage: toNumberSafe(rawBill?.discountPercentage),
        status: (rawBill?.status ?? 'DUE') as Bill['status'],
        paymentDate: rawBill?.paymentDate,
        serviceRequestIds: normalizedServiceRequestIds,
        tests: normalizedTests,
        testItems: normalizedTestItems,
        notes: rawBill?.notes,
        dueDate: rawBill?.dueDate,
        encounterStatus: rawBill?.encounterStatus,
    } as Bill;
};

export const createBill = (data: any): Promise<Bill> => {
    return fetchApi<any>(`${API_BASE_URL}/bills`, {
        method: 'POST',
        body: JSON.stringify(data),
    }).then(normalizeBill);
};

export const recordPayment = (billId: string, data: any): Promise<Bill> => {
    return fetchApi<any>(`${API_BASE_URL}/bills/${billId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    }).then(normalizeBill);
};

export const syncBill = (encounterId: string | number): Promise<Bill> => {
    return fetchApi<any>(`${API_BASE_URL}/bills/sync/${encounterId}`, {
        method: 'PUT'
    }).then(normalizeBill);
};

export const getBillById = (billId: string): Promise<Bill> => {
    return fetchApi<any>(`${API_BASE_URL}/bills/${billId}`).then(normalizeBill);
};

export const getBillsByEncounter = (encounterId: string): Promise<Bill[]> => {
    return fetchApi<any[]>(`${API_BASE_URL}/bills/by-encounter/${encounterId}`).then((bills) =>
        (Array.isArray(bills) ? bills : []).map(normalizeBill)
    );
};

export const getBillsByOrganization = (organizationId: string, status: string): Promise<Bill[]> => {
    return fetchApi<any[]>(`${API_BASE_URL}/bills/by-organization/${organizationId}?status=${status}`).then((bills) =>
        (Array.isArray(bills) ? bills : []).map(normalizeBill)
    );
};

export const getBillableDetailsForEncounter = (encounterId: string): Promise<BillableDetails> => {
    return fetchApi<BillableDetails>(`${API_BASE_URL}/bills/encounter/${encounterId}/billable-details`);
};

export const searchBills = (
    organizationId: string,
    startDate: string,
    endDate: string,
    query: string,
    page: number,
    size: number,
    sortBy?: string,
    sortDir?: string
): Promise<Paginated<Bill>> => {
    const params = new URLSearchParams({
        organizationId,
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
    if (query) {
        params.append('query', query);
    }
    return fetchApi<Paginated<any>>(`${API_BASE_URL}/bills/search?${params.toString()}`).then((pageData) => ({
        ...pageData,
        content: (Array.isArray(pageData?.content) ? pageData.content : []).map(normalizeBill),
    }));
};
