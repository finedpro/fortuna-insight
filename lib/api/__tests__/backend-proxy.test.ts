import { describe, it, expect, vi, afterEach } from "vitest";
import { backendFetch, visitorIp, BACKEND_TIMEOUT_MS } from "../backend-proxy";

function req(headers: Record<string, string> = {}) {
  return new Request("https://example.test/api/analyze", { headers });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("visitorIp", () => {
  it("prefers Netlify's client IP header, then the first X-Forwarded-For entry", () => {
    expect(visitorIp(req({ "x-nf-client-connection-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }))).toBe("203.0.113.7");
    expect(visitorIp(req({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    expect(visitorIp(req())).toBeNull();
  });
});

describe("backendFetch", () => {
  it("forwards the visitor IP and the shared secret only when a secret is configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    vi.stubEnv("FORTUNA_PROXY_SECRET", "");
    await backendFetch(req({ "x-nf-client-connection-ip": "203.0.113.7" }), "http://backend/x");
    const without = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(without.get("x-fortuna-client-ip")).toBeNull();
    expect(without.get("x-fortuna-proxy-secret")).toBeNull();

    vi.stubEnv("FORTUNA_PROXY_SECRET", "test-secret-not-real");
    await backendFetch(req({ "x-nf-client-connection-ip": "203.0.113.7" }), "http://backend/x", { headers: { "X-Fortuna-Owner-Key": "k" } });
    const withSecret = new Headers(fetchMock.mock.calls[1][1].headers);
    expect(withSecret.get("x-fortuna-client-ip")).toBe("203.0.113.7");
    expect(withSecret.get("x-fortuna-proxy-secret")).toBe("test-secret-not-real");
    expect(withSecret.get("x-fortuna-owner-key")).toBe("k");
  });

  it("never forwards a client-supplied copy of the trusted headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("FORTUNA_PROXY_SECRET", "");
    // The proxy builds its own headers from scratch; headers sent by the visitor are not copied across.
    await backendFetch(req({ "x-fortuna-client-ip": "1.1.1.1", "x-fortuna-proxy-secret": "guess" }), "http://backend/x");
    const sent = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(sent.get("x-fortuna-client-ip")).toBeNull();
    expect(sent.get("x-fortuna-proxy-secret")).toBeNull();
  });

  it("gives up after a timeout so the visitor gets a friendly error instead of a platform 504", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    await backendFetch(req(), "http://backend/x");
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(BACKEND_TIMEOUT_MS).toBeLessThan(30_000);
  });
});
