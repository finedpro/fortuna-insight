import type { NotificationConnection } from "./api/types";

/**
 * The Telegram connection this browser created: the target id, the secret
 * that manages it, and (until the chat is linked) the one-time link. Browser
 * only; every access is guarded because storage can be blocked or empty.
 */
const STORAGE_KEY = "fortuna-telegram-connection";

export function loadConnection(): NotificationConnection | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NotificationConnection>;
    if (typeof parsed.targetId !== "string" || typeof parsed.managementToken !== "string") return null;
    return {
      targetId: parsed.targetId,
      managementToken: parsed.managementToken,
      deepLink: typeof parsed.deepLink === "string" ? parsed.deepLink : null,
      expiresAt: typeof parsed.expiresAt === "string" ? parsed.expiresAt : "",
    };
  } catch {
    return null;
  }
}

export function saveConnection(connection: NotificationConnection): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(connection));
  } catch {
    /* storage unavailable: the connection just won't survive a reload */
  }
}

export function clearConnection(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
}
