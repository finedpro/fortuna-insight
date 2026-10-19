import { NextResponse } from "next/server";
import { BACKEND_BASE_URL, BACKEND_UNREACHABLE_MESSAGE, backendFetch } from "@/lib/api/backend-proxy";

/** Same-origin proxy for GET /api/v1/positions (Fortuna Markets Sprint 1). Forwards X-Fortuna-Owner-Key through to the backend, which requires it. */
export async function GET(request: Request): Promise<NextResponse> {
  const { search } = new URL(request.url);
  const ownerKey = request.headers.get("X-Fortuna-Owner-Key");
  try {
    const upstream = await backendFetch(request, `${BACKEND_BASE_URL}/api/v1/positions${search}`, {
      method: "GET",
      cache: "no-store",
      headers: ownerKey ? { "X-Fortuna-Owner-Key": ownerKey } : {},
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
