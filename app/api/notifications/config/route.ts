import { proxyNotifications } from "@/lib/api/notifications-proxy";

/** Same-origin proxy for GET /api/v1/notifications/config (is the Telegram bot set up?). */
export function GET(request: Request) {
  return proxyNotifications(request, "/config", "GET");
}
