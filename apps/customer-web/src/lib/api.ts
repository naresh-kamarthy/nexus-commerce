import { useAuthStore } from "../store/auth";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean; // attach bearer token (default true)
  _retry?: boolean; // internal: already retried after refresh
}

async function rawFetch(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const { accessToken } = useAuthStore.getState();
  if (opts.auth !== false && accessToken) headers.authorization = `Bearer ${accessToken}`;
  return fetch(`${BASE}${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers,
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
}

/** Authenticated fetch with single-flight refresh on 401. */
export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await rawFetch(path, opts);

  if (res.status === 401 && opts.auth !== false && !opts._retry) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      res = await rawFetch(path, { ...opts, _retry: true });
    }
  }

  const json = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; error: { code: string; message: string } }
    | null;

  if (!res.ok || !json || json.success === false) {
    const err = json && json.success === false ? json.error : { code: "HTTP_" + res.status, message: res.statusText };
    throw new ApiError(res.status, err.code, err.message);
  }
  return (json as { data: T }).data;
}

let refreshPromise: Promise<boolean> | null = null;

/** Single-flight token refresh — concurrent 401s share one refresh call. */
export async function tryRefresh(): Promise<boolean> {
  const { refreshToken, setTokens, clear } = useAuthStore.getState();
  if (!refreshToken) return false;
  refreshPromise ??= (async () => {
    try {
      const res = await fetch(`${BASE}/v1/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        clear();
        return false;
      }
      setTokens(json.data.accessToken, json.data.refreshToken);
      return true;
    } catch {
      clear();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}
