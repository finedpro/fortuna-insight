import { proxyNotifications } from "@/lib/api/notifications-proxy";

/** Same-origin proxy for GET /api/v1/notifications/status (is Telegram linked, which wallets are followed). */
export function GET(request: Request) {
  return proxyNotifications(request, "/status", "GET");
}
