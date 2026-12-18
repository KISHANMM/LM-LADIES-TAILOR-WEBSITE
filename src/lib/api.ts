// API base configuration — set VITE_API_URL in your .env file
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const API_TIMEOUT_MS = 15000;

const TOKEN_KEY = 'lm_admin_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

interface FetchOptions extends RequestInit {
  json?: unknown;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { json, headers: extraHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    ...(extraHeaders as Record<string, string>),
  };

  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      signal: rest.signal ?? controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError' && !rest.signal?.aborted) {
      throw new Error(`The API request timed out after ${API_TIMEOUT_MS / 1000} seconds. Check that the backend and database are running (${API_BASE}).`);
    }
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach the backend at ${API_BASE}. Make sure it is running and the frontend API URL is correct.`);
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(errorData?.detail || errorData?.message || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

/**
 * Resolve an image URL from the backend:
 * - External CDN URLs (e.g. ImageKit) are returned as-is.
 * - Localhost URLs or relative paths are rewritten onto API_BASE.
 */
export function getImageUrl(urlOrPath: string): string {
  if (!urlOrPath) return '';
  try {
    const parsed = new URL(urlOrPath);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return `${API_BASE}${parsed.pathname}${parsed.search}`;
    }
    return urlOrPath;
  } catch {
    return `${API_BASE}/${urlOrPath.replace(/^\//, '')}`;
  }
}

export { API_BASE };
