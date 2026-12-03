import { proxyNotifications } from "@/lib/api/notifications-proxy";

/** Same-origin proxy for POST /api/v1/notifications/follow. */
export function POST(request: Request) {
  return proxyNotifications(request, "/follow", "POST", { withBody: true });
}
