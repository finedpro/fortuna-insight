import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { connectTelegram, fetchNotificationStatus, fetchNotificationsAvailable, followWallet, unfollowWallet } from "../notifications-client";
import { AnalysisApiError } from "../analysis-client";

function mockFetchOnce(status: number, body: unknown) {
  (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: status >= 200 && status < 300, status, json: async () => body } as Response);
}
const ok = (data: unknown) => ({ success: true, data, error: null, meta: { requestId: "r", timestamp: "t" } });
const creds = { targetId: "t1", managementToken: "secret" };

describe("notifications-client", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads availability", async () => {
    mockFetchOnce(200, ok({ available: true }));
    expect(await fetchNotificationsAvailable()).toBe(true);
    expect(fetch).toHaveBeenCalledWith("/api/notifications/config", expect.objectContaining({ method: "GET" }));
  });

  it("connects without credentials", async () => {
    mockFetchOnce(201, ok({ targetId: "t1", managementToken: "secret", deepLink: "https://t.me/b?start=x", expiresAt: "e" }));
    expect((await connectTelegram()).targetId).toBe("t1");
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({});
  });

  it("sends the connection headers on status, follow and unfollow", async () => {
    mockFetchOnce(200, ok({ status: "active", following: [] }));
    await fetchNotificationStatus(creds);
    mockFetchOnce(201, ok({ walletId: "w1", walletAddress: "A" }));
    await followWallet(creds, "A");
    mockFetchOnce(200, ok({ unfollowed: true }));
    await unfollowWallet(creds, "w/1");

    const calls = vi.mocked(fetch).mock.calls;
    for (const [, init] of calls) {
      expect((init as RequestInit).headers).toMatchObject({ "X-Fortuna-Target-Id": "t1", "X-Fortuna-Management-Token": "secret" });
    }
    expect(calls[1][1]).toMatchObject({ method: "POST", body: JSON.stringify({ walletAddress: "A" }) });
    expect(calls[2][0]).toBe("/api/notifications/follow/w%2F1");
  });

  it("throws AnalysisApiError with the backend's message and status", async () => {
    mockFetchOnce(409, { success: false, data: null, error: { code: "NOT_ACTIVE", message: "Connect Telegram first." }, meta: { requestId: "r", timestamp: "t" } });
    await expect(followWallet(creds, "A")).rejects.toMatchObject({ code: "NOT_ACTIVE", message: "Connect Telegram first.", status: 409 });
  });

  it("maps a network failure to NETWORK_ERROR", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new TypeError("fail"));
    await expect(connectTelegram()).rejects.toBeInstanceOf(AnalysisApiError);
  });
});
