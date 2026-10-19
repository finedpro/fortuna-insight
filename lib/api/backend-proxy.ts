import { BACKEND_BASE_URL } from "./config";

/** Server-side only. How long a proxy route waits for the backend before giving up (a sleeping backend can take ~50s to wake, but the host's function limit is lower, so we answer first with a friendly error). */
export const BACKEND_TIMEOUT_MS = 25_000;

/** Shown whenever the backend can't be reached or doesn't answer in time. */
export const BACKEND_UNREACHABLE_MESSAGE =
  "Fortuna's server isn't responding right now. It may be waking up - please try again in about a minute.";

/**
 * The visitor's IP as seen by this server. Netlify sets
 * `x-nf-client-connection-ip`; `x-forwarded-for` (first entry) is the
 * fallback for other hosts and for local runs.
 */
export function visitorIp(request: Request): string | null {
  const direct = request.headers.get("x-nf-client-connection-ip")?.trim();
  if (direct) return direct;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || null;
}

/**
 * `fetch` to the backend with two additions, applied to every proxy route:
 * - the visitor's IP and the shared secret (`FORTUNA_PROXY_SECRET`), so the
 *   backend can rate-limit each visitor separately instead of counting
 *   every visitor as this server. Both are sent only when the secret is set;
 *   the backend ignores the IP unless the secret matches.
 * - a timeout, so a sleeping backend produces a friendly error rather than
 *   a platform-level 504 page.
 */
export function backendFetch(request: Request, url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const secret = process.env.FORTUNA_PROXY_SECRET;
  const ip = visitorIp(request);
  if (secret && ip) {
    headers.set("X-Fortuna-Client-Ip", ip);
    headers.set("X-Fortuna-Proxy-Secret", secret);
  }
  return fetch(url, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(BACKEND_TIMEOUT_MS) });
}

export { BACKEND_BASE_URL };
