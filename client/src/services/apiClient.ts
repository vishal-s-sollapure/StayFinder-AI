const rawBaseUrl = (
  import.meta as { env?: Record<string, string | undefined> }
).env?.VITE_API_BASE_URL;

export const API_BASE_URL = (
  rawBaseUrl?.trim() || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

export class ApiHttpError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.code = code;
  }
}

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  accessToken?: string;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    params,
    body,
    accessToken,
    timeoutMs = 8000,
  } = options;

  const url = new URL(`${API_BASE_URL}${path}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let code = 'API_ERROR';
      let message = `API request failed with status ${response.status}`;

      try {
        const errBody = (await response.json()) as {
          error?: { code?: string; message?: string };
        };
        if (errBody.error?.code) code = errBody.error.code;
        if (errBody.error?.message) message = errBody.error.message;
      } catch {
        // Ignore JSON parse failure on non-JSON error responses
      }

      throw new ApiHttpError(response.status, code, message);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
  accessToken?: string
): Promise<T> {
  return apiRequest<T>(path, { method: 'GET', params, accessToken });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  accessToken?: string
): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body, accessToken });
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  accessToken?: string
): Promise<T> {
  return apiRequest<T>(path, { method: 'PATCH', body, accessToken });
}

export function apiDelete<T>(
  path: string,
  accessToken?: string
): Promise<T> {
  return apiRequest<T>(path, { method: 'DELETE', accessToken });
}
