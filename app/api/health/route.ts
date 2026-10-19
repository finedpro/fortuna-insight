import { NextResponse } from "next/server";
import { BACKEND_BASE_URL, backendFetch } from "@/lib/api/backend-proxy";

/**
 * Same-origin proxy for GET /api/v1/health. The landing page calls it once
 * on load so a sleeping backend starts waking up while the visitor is still
 * reading, instead of the first "Analyze" click paying the full wake-up delay.
 * Returns only whether the backend answered - nothing else is forwarded.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const upstream = await backendFetch(request, `${BACKEND_BASE_URL}/api/v1/health`, { method: "GET", cache: "no-store" });
    return NextResponse.json({ ok: upstream.ok }, { status: upstream.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
