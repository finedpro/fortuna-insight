import { useEffect, useState } from "react";

/** If the backend hasn't answered after this long, tell the visitor it is waking up. */
const WAKING_NOTICE_DELAY_MS = 4000;

/**
 * Pings the backend once when the search box appears, so a sleeping server
 * starts waking up while the visitor is still reading or pasting. Returns
 * `waking: true` only if the server hasn't answered after a few seconds, so
 * a healthy server never shows any notice. Does nothing under tests.
 */
export function useBackendWarmup(): { waking: boolean } {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "test") return;

    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) setWaking(true);
    }, WAKING_NOTICE_DELAY_MS);

    void Promise.resolve()
      .then(() => fetch("/api/health", { cache: "no-store" }))
      .catch(() => undefined)
      .finally(() => {
        cancelled = true;
        clearTimeout(timer);
        setWaking(false);
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return { waking };
}
