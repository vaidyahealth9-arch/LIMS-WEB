export const API_BASE_URL = '/api';
const DEFAULT_REQUEST_TIMEOUT_MS = 30000;

export interface Paginated<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    number: number;
    size: number;
}

type ApiErrorPayload = {
    message?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
    details?: Record<string, string>;
};

export const fetchWithTimeout = async (
    url: string,
    options: RequestInit = {},
    timeoutMs: number = DEFAULT_REQUEST_TIMEOUT_MS
): Promise<Response> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal,
        });
    } finally {
        window.clearTimeout(timeoutId);
    }
};

export const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('token');
    if (token) {
        return {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        };
    }
    return {
        'Content-Type': 'application/json',
    };
};

export const refreshToken = async (): Promise<string> => {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
    });

    if (!response.ok) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('organizationId');
        localStorage.removeItem('userId');
        localStorage.removeItem('practitionerId');
        localStorage.removeItem('patientSearchHistory');
        localStorage.removeItem('lims-unlocked-encounters');
        window.location.href = '/';
        throw new Error('Session expired. Please log in again.');
    }

    const { token } = await response.json();
    localStorage.setItem('token', token);
    return token;
};

let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

export const fetchApi = async <T>(url: string, options: RequestInit = {}): Promise<T> => {
    try {
        const headers = new Headers(getAuthHeaders());
        if (options.headers) {
            new Headers(options.headers).forEach((value, key) => headers.set(key, value));
        }

        const config: RequestInit = {
            ...options,
            headers,
        };

        let response = await fetchWithTimeout(url, config);

        if (response.status === 401) {
            if (!isRefreshing) {
                isRefreshing = true;
                refreshPromise = refreshToken().finally(() => {
                    isRefreshing = false;
                    refreshPromise = null;
                });
            }

            const newToken = await refreshPromise;
            if (newToken) {
                const newHeaders = new Headers(config.headers);
                newHeaders.set('Authorization', `Bearer ${newToken}`);
                response = await fetchWithTimeout(url, { ...config, headers: newHeaders });
            }
        }

        if (!response.ok) {
            const errorText = await response.text();
            let errorData: ApiErrorPayload = { message: 'An unknown error occurred' };

            if (errorText && errorText.trim()) {
                try {
                    errorData = JSON.parse(errorText) as ApiErrorPayload;
                } catch {
                    errorData = { message: errorText };
                }
            }

            const message = errorData.message || errorData.error || `HTTP error! status: ${response.status}`;
            const rawFieldErrors = errorData.fieldErrors || errorData.details;
            const fieldErrors =
                rawFieldErrors && Object.keys(rawFieldErrors).length > 0
                    ? Object.entries(rawFieldErrors)
                          .map(([field, msg]) => `${field}: ${msg}`)
                          .join(', ')
                    : '';

            throw new Error(fieldErrors ? `${message} (${fieldErrors})` : message);
        }

        if (response.status === 204) {
            return null as T;
        }

        const responseText = await response.text();
        if (!responseText || !responseText.trim()) {
            return null as T;
        }

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!contentType.includes('application/json')) {
            return responseText as T;
        }

        return JSON.parse(responseText) as T;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
            throw new Error('Request timeout. Please try again.');
        }
        if (error instanceof TypeError) {
            throw new Error('Network error. Please check your internet connection and try again.');
        }
        throw error;
    }
};
