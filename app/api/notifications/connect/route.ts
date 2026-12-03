import { proxyNotifications } from "@/lib/api/notifications-proxy";

/** Same-origin proxy for POST /api/v1/notifications/connect (start linking a Telegram chat). */
export function POST(request: Request) {
  return proxyNotifications(request, "/connect", "POST");
}
