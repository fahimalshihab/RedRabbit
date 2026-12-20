import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiGet,
  clearAuth,
  ensureLocalAuth,
  getStoredToken,
  storeAuth,
} from "./client";

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("api client", () => {
  beforeEach(() => {
    clearAuth();
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearAuth();
  });

  it("throws ApiError with backend detail for non-2xx responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          jsonResponse({ detail: [{ loc: ["body", "content"], msg: "field required" }] }, 422),
        ),
      ),
    );
    const error = await apiGet("/sessions/abc").catch((err) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      name: "ApiError",
      status: 422,
      message: "body.content: field required",
    });
  });

  it("sends bearer token and returns parsed JSON", async () => {
    storeAuth({
      access_token: "tok-123",
      token_type: "bearer",
      expires_at: new Date().toISOString(),
      user: { id: 1, username: "u", display_name: "U", role: "learner", created_at: new Date().toISOString() },
    });
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const data = await apiGet<{ ok: boolean }>("/progress");
    expect(data.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok-123");
  });

  it("reports network failures as status 0 ApiError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connection refused")));
    await expect(apiGet("/health")).rejects.toMatchObject({ status: 0 });
  });

  it("ensureLocalAuth stores the token returned by loopback login", async () => {
    const payload = {
      access_token: "local-token",
      token_type: "bearer",
      expires_at: new Date().toISOString(),
      user: { id: 1, username: "local_operator", display_name: "Local", role: "admin", created_at: new Date().toISOString() },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload));
    vi.stubGlobal("fetch", fetchMock);
    const ok = await ensureLocalAuth();
    expect(ok).toBe(true);
    expect(getStoredToken()).toBe("local-token");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/auth/local");
  });

  it("replaces an expired stored token with a fresh loopback token", async () => {
    storeAuth({
      access_token: "expired-token",
      token_type: "bearer",
      expires_at: new Date(Date.now() - 1000).toISOString(),
      user: { id: 1, username: "u", display_name: "U", role: "admin", created_at: new Date().toISOString() },
    });
    const payload = {
      access_token: "fresh-token",
      token_type: "bearer",
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      user: { id: 1, username: "local_operator", display_name: "Local", role: "admin", created_at: new Date().toISOString() },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: "Token expired" }, 401))
      .mockResolvedValueOnce(jsonResponse(payload));
    vi.stubGlobal("fetch", fetchMock);
    const ok = await ensureLocalAuth();
    expect(ok).toBe(true);
    expect(getStoredToken()).toBe("fresh-token");
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "/api/v1/auth/me",
      "/api/v1/auth/local",
    ]);
  });
});
