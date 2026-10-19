/**
 * Last few wallet addresses analyzed in this browser, kept only in this
 * browser's localStorage (never sent anywhere, never tied to an account).
 * Every access is wrapped so blocked or unavailable storage simply means
 * "no history" instead of an error.
 */
export const RECENT_WALLETS_STORAGE_KEY = "fortuna-recent-wallets";
export const RECENT_WALLETS_CHANGED_EVENT = "fortuna:recent-wallets-changed";
export const RECENT_WALLETS_LIMIT = 5;

const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function parseRecentWallets(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    for (const item of value) {
      if (typeof item === "string" && BASE58_ADDRESS.test(item)) seen.add(item);
      if (seen.size >= RECENT_WALLETS_LIMIT) break;
    }
    return [...seen];
  } catch {
    return [];
  }
}

export function readRawRecentWallets(): string | null {
  try {
    return localStorage.getItem(RECENT_WALLETS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function write(wallets: string[]): void {
  try {
    if (wallets.length === 0) localStorage.removeItem(RECENT_WALLETS_STORAGE_KEY);
    else localStorage.setItem(RECENT_WALLETS_STORAGE_KEY, JSON.stringify(wallets));
  } catch {
    // storage unavailable: history simply won't persist
  }
  try {
    window.dispatchEvent(new Event(RECENT_WALLETS_CHANGED_EVENT));
  } catch {
    // no window - nothing to notify
  }
}

/** Puts the address first, removes any older copy, keeps at most RECENT_WALLETS_LIMIT. Invalid addresses are ignored. */
export function addRecentWallet(address: string): void {
  const trimmed = address.trim();
  if (!BASE58_ADDRESS.test(trimmed)) return;
  const current = parseRecentWallets(readRawRecentWallets());
  write([trimmed, ...current.filter((existing) => existing !== trimmed)].slice(0, RECENT_WALLETS_LIMIT));
}

export function clearRecentWallets(): void {
  write([]);
}

export function shortenWallet(address: string): string {
  return address.length > 12 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address;
}
