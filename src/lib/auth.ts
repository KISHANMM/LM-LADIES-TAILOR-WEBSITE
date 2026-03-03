import { apiFetch, setToken, clearToken, getToken } from './api';

export interface AuthProfile {
    userName: string;
    email: string;
    fullName: string | null;
    roles: string[];
}

export interface LoginResponse {
    token: string;
    username: string;
    fullName: string | null;
    roles: string[];
}

export async function login(username: string, password: string): Promise<LoginResponse> {
    const data = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        json: { username, password },
    });
    setToken(data.token);
    return data;
}

export function logout(): void {
    clearToken();
}

export function isLoggedIn(): boolean {
    return !!getToken();
}

export async function getProfile(): Promise<AuthProfile> {
    return apiFetch<AuthProfile>('/api/auth/profile');
}

export async function changePassword(
    currentPassword: string,
    newPassword: string
): Promise<{ message: string }> {
    return apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        json: { currentPassword, newPassword },
    });
}
