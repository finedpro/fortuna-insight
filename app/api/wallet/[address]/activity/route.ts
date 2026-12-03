import { NextResponse } from "next/server";
import { BACKEND_BASE_URL, BACKEND_UNREACHABLE_MESSAGE, backendFetch } from "@/lib/api/backend-proxy";

/** Same-origin proxy for GET /api/v1/wallet/{address}/activity - same rationale as every other proxy route in this app: avoids a browser CORS round-trip. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ address: string }> },
): Promise<NextResponse> {
  const { address } = await params;
  const { search } = new URL(request.url);

  try {
    const upstream = await backendFetch(
      request,
      `${BACKEND_BASE_URL}/api/v1/wallet/${encodeURIComponent(address)}/activity${search}`,
      { method: "GET", cache: "no-store" },
    );
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "NETWORK_ERROR", message: BACKEND_UNREACHABLE_MESSAGE }, meta: { requestId: "", timestamp: new Date().toISOString() } },
      { status: 502 },
    );
  }
}
