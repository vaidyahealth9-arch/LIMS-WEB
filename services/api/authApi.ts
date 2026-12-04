import { API_BASE_URL, fetchWithTimeout } from '../httpClient';
export { refreshToken } from '../httpClient';

export const login = async (username: string, password: string) => {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
};

export const signup = async (payload: {
    practitionerFirstName: string;
    practitionerLastName?: string;
    practitionerGender?: string | null;
    practitionerDateOfBirth?: string | null;
    username: string;
    password: string;
    roles: string[];
    organizationId: number;
    isActive?: boolean;
}) => {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
};
