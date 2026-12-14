import { handleDemoRequest } from "./demo-api";

const TOKEN_KEY = "agro_token";
export const AUTH_CHANGED_EVENT = "agro-auth-changed";

export function isDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function notifyAuthChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  notifyAuthChanged();
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  notifyAuthChanged();
}

type ApiError = {
  error?: {
    code?: string;
    message?: string;
  };
};

export function getErrorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") return fallback;
  const error = (payload as ApiError).error;
  if (error?.message) return error.message;
  if ("error" in payload && typeof (payload as { error: unknown }).error === "string") {
    return (payload as { error: string }).error;
  }
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null; raw: unknown }> {
  const token = getToken();
  if (isDemoMode()) {
    return handleDemoRequest<T>(path, options, token);
  }

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  const raw = await res.json().catch(() => null);
  const data =
    raw && typeof raw === "object" && "data" in raw
      ? ((raw as { data: T }).data as T)
      : (raw as T);

  return { ok: res.ok, status: res.status, data: res.ok ? data : null, raw };
}
