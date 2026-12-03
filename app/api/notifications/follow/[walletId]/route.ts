import { proxyNotifications } from "@/lib/api/notifications-proxy";

/** Same-origin proxy for DELETE /api/v1/notifications/follow/{walletId}. */
export async function DELETE(request: Request, { params }: { params: Promise<{ walletId: string }> }) {
  const { walletId } = await params;
  return proxyNotifications(request, `/follow/${encodeURIComponent(walletId)}`, "DELETE");
}
