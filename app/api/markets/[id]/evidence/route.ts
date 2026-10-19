import { NextResponse } from "next/server";
import { BACKEND_BASE_URL, BACKEND_UNREACHABLE_MESSAGE, backendFetch } from "@/lib/api/backend-proxy";

/** Same-origin proxy for GET /api/v1/markets/{id}/evidence (Fortuna Markets Sprint 2). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await params;
  try {
    const upstream = await backendFetch(request, `${BACKEND_BASE_URL}/api/v1/markets/${encodeURIComponent(id)}/evidence`, { method: "GET", cache: "no-store" });
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "NETWORK_ERROR", message: BACKEND_UNREACHABLE_MESSAGE }, meta: { requestId: "", timestamp: new Date().toISOString() } },
      { status: 502 },
    );
  }
}
