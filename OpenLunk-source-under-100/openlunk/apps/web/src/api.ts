import type { User } from '@openlunk/shared';
export const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}/api${path}`, { credentials: 'include', headers: { ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...init.headers }, ...init });
  if (!response.ok) { const result = await response.json().catch(() => ({})) as { error?: string }; throw new Error(typeof result.error === 'string' ? result.error : `Request failed (${response.status})`); }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export const json = (value: unknown): string => JSON.stringify(value);
export const currentUser = (): Promise<User> => api('/auth/me');
