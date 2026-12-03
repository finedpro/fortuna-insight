import { AnalysisApiError } from "./analysis-client";
import type { ApiEnvelope, FollowedWallet, NotificationConnection, NotificationStatus } from "./types";

export interface NotificationCredentials {
  targetId: string;
  managementToken: string;
}

function credentialHeaders(credentials?: NotificationCredentials): Record<string, string> {
  return credentials
    ? { "X-Fortuna-Target-Id": credentials.targetId, "X-Fortuna-Management-Token": credentials.managementToken }
    : {};
}

async function call<T>(path: string, init: RequestInit, credentials?: NotificationCredentials): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...credentialHeaders(credentials) },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new AnalysisApiError("NETWORK_ERROR", "Could not reach Fortuna. Check your connection and try again.", 0);
  }

  let body: ApiEnvelope<T>;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new AnalysisApiError("UNKNOWN_ERROR", `Request failed with status ${response.status}.`, response.status);
  }
  if (!response.ok || !body.success || body.data === null || body.data === undefined) {
    throw new AnalysisApiError(
      body.error?.code ?? "UNKNOWN_ERROR",
      body.error?.message ?? `Request failed with status ${response.status}.`,
      response.status,
    );
  }
  return body.data;
}

/** Is the Telegram bot set up on the server? When false the Follow card stays hidden. */
export async function fetchNotificationsAvailable(signal?: AbortSignal): Promise<boolean> {
  const data = await call<{ available: boolean }>("/api/notifications/config", { method: "GET", signal });
  return data.available;
}

export function connectTelegram(): Promise<NotificationConnection> {
  return call<NotificationConnection>("/api/notifications/connect", { method: "POST" });
}

export function fetchNotificationStatus(credentials: NotificationCredentials, signal?: AbortSignal): Promise<NotificationStatus> {
  return call<NotificationStatus>("/api/notifications/status", { method: "GET", signal }, credentials);
}

export function followWallet(credentials: NotificationCredentials, walletAddress: string): Promise<FollowedWallet> {
  return call<FollowedWallet>("/api/notifications/follow", { method: "POST", body: JSON.stringify({ walletAddress }) }, credentials);
}

export function unfollowWallet(credentials: NotificationCredentials, walletId: string): Promise<{ unfollowed: true }> {
  return call<{ unfollowed: true }>(`/api/notifications/follow/${encodeURIComponent(walletId)}`, { method: "DELETE" }, credentials);
}
