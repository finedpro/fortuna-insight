import { NextResponse } from "next/server";
import { BACKEND_BASE_URL, BACKEND_UNREACHABLE_MESSAGE, backendFetch } from "./backend-proxy";

const CREDENTIAL_HEADERS = ["X-Fortuna-Target-Id", "X-Fortuna-Management-Token"] as const;

/**
 * Same-origin proxy for the Telegram alerts endpoints (/api/v1/notifications/*).
 * Only the two connection headers and an optional JSON body are forwarded;
 * nothing else from the browser request reaches the backend.
 */
export async function proxyNotifications(
  request: Request,
  path: string,
  method: "GET" | "POST" | "DELETE",
  options: { withBody?: boolean } = {},
): Promise<NextResponse> {
  const headers: Record<string, string> = {};
  for (const name of CREDENTIAL_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }

  let body: string | undefined;
  if (options.withBody) {
    try {
      body = JSON.stringify(await request.json());
    } catch {
      return NextResponse.json(
        { success: false, data: null, error: { code: "BAD_REQUEST", message: "Request body is not valid JSON." }, meta: { requestId: "", timestamp: new Date().toISOString() } },
        { status: 400 },
      );
    }
    headers["Content-Type"] = "application/json";
  }

  try {
    const upstream = await backendFetch(request, `${BACKEND_BASE_URL}/api/v1/notifications${path}`, {
      method,
      headers,
      cache: "no-store",
      ...(body !== undefined ? { body } : {}),
    });
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "NETWORK_ERROR", message: BACKEND_UNREACHABLE_MESSAGE }, meta: { requestId: "", timestamp: new Date().toISOString() } },
      { status: 502 },
    );
  }
}
