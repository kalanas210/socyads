/**
 * Client-side fetch wrapper that unwraps the `{ ok, data } | { ok, error }`
 * envelope and throws a typed ApiError on failure.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly status?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const json = (await res.json().catch(() => null)) as
    | { ok: true; data: T }
    | { ok: false; error: { code: string; message: string; details?: unknown } }
    | null;

  if (!json || !res.ok || !json.ok) {
    const err = json && !json.ok ? json.error : undefined;
    throw new ApiError(err?.message ?? 'Something went wrong', err?.code, res.status, err?.details);
  }
  return json.data;
}

export const swrFetcher = <T>(url: string): Promise<T> => apiFetch<T>(url);

export function postJson<T>(url: string, body?: unknown): Promise<T> {
  return apiFetch<T>(url, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
}

export function patchJson<T>(url: string, body?: unknown): Promise<T> {
  return apiFetch<T>(url, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
}

export function del<T>(url: string): Promise<T> {
  return apiFetch<T>(url, { method: 'DELETE' });
}
