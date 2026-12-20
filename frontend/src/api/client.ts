import { DemoRequestError, demoRequest, isDemoMode } from "../demo/demoClient";
import { logConsole } from "../lib/console";
import type { TokenResponse, User } from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1";
const TOKEN_KEY = "redrabbit_token";
const USER_KEY = "redrabbit_user";

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function storeAuth(response: TokenResponse) {
  try {
    localStorage.setItem(TOKEN_KEY, response.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
  } catch {
    // ignore storage failures in private mode
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  retryAuth?: boolean;
  signal?: AbortSignal;
};

function extractDetail(payload: unknown): string {
  if (!payload) return "";
  if (typeof payload === "string") return payload;
  if (typeof payload === "object" && payload !== null) {
    const detail = (payload as { detail?: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (typeof item === "object" && item !== null) {
            const record = item as Record<string, unknown>;
            const loc = Array.isArray(record.loc) ? record.loc.join(".") : "";
            const msg = typeof record.msg === "string" ? record.msg : JSON.stringify(record);
            return loc ? `${loc}: ${msg}` : msg;
          }
          return String(item);
        })
        .join("; ");
    }
  }
  return JSON.stringify(payload);
}

async function rawRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  if (isDemoMode) {
    try {
      const payload = await demoRequest(path, method, body);
      if (method !== "GET") logConsole(`[demo] ${method} ${path}`, "ok");
      return payload as T;
    } catch (error) {
      if (error instanceof DemoRequestError) {
        throw new ApiError(error.status, error.message, error.detail);
      }
      throw new ApiError(500, error instanceof Error ? error.message : "Demo request failed");
    }
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network request failed";
    logConsole(`[api] ${method} ${path} network error`, "err");
    throw new ApiError(0, `Network error: ${message}`);
  }
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }
  if (!response.ok) {
    const detail = extractDetail(payload) || response.statusText || "Request failed";
    logConsole(`[api] ${method} ${path} -> ${response.status}: ${detail}`, "err");
    throw new ApiError(response.status, detail, payload);
  }
  if (method !== "GET") {
    logConsole(`[api] ${method} ${path} -> ${response.status}`, "ok");
  }
  return payload as T;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, retryAuth = true } = options;
  try {
    return await rawRequest<T>(path, options);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      auth &&
      retryAuth &&
      !path.startsWith("/auth/")
    ) {
      const ok = await ensureLocalAuth(true).catch(() => false);
      if (ok) {
        return rawRequest<T>(path, { ...options, retryAuth: false });
      }
    }
    throw error;
  }
}

export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>(path, { method: "GET", signal });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "POST", body });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "PUT", body });
}

export function apiDelete<T = void>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "DELETE" });
}

export async function ensureLocalAuth(force = false): Promise<boolean> {
  if (!force && getStoredToken()) {
    try {
      await rawRequest<User>("/auth/me", { auth: true, retryAuth: false });
      return true;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearAuth();
      } else {
        return false;
      }
    }
  }
  if (force) clearAuth();
  try {
    const response = await rawRequest<TokenResponse>("/auth/local", {
      method: "POST",
      body: {},
      auth: false,
    });
    storeAuth(response);
    return true;
  } catch {
    return false;
  }
}
