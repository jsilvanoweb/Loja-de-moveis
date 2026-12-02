import axios, { type AxiosResponse } from 'axios';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

/**
 * Cliente HTTP centralizado para a API Laravel v1 com suporte a cookies HTTP-Only
 * do Laravel Sanctum e proteção CSRF (sem armazenar tokens permanentes no localStorage).
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

export async function ensureSanctumCsrf(): Promise<void> {
  const rootOrigin = API_BASE_URL.startsWith('http')
    ? new URL(API_BASE_URL).origin
    : '';
  await axios.get(`${rootOrigin}/sanctum/csrf-cookie`, {
    withCredentials: true,
  });
}

export function unwrapApiData<T>(response: AxiosResponse<ApiEnvelope<T>>): T {
  return response.data.data;
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await api.get<ApiEnvelope<{ status: string }>>('/health', {
      timeout: 1800,
    });
    return Boolean(res.data?.success);
  } catch {
    return false;
  }
}
