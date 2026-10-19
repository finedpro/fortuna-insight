import { useMemo, useSyncExternalStore } from "react";
import {
  RECENT_WALLETS_CHANGED_EVENT,
  RECENT_WALLETS_STORAGE_KEY,
  parseRecentWallets,
  readRawRecentWallets,
} from "@/lib/recent-wallets";

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RECENT_WALLETS_STORAGE_KEY) onChange();
  };
  window.addEventListener(RECENT_WALLETS_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(RECENT_WALLETS_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Recently analyzed wallet addresses from this browser. Empty on the server and before hydration. */
export function useRecentWallets(): string[] {
  const raw = useSyncExternalStore(subscribe, readRawRecentWallets, () => null);
  return useMemo(() => parseRecentWallets(raw), [raw]);
}
