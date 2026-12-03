"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardCard } from "@/components/ui/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { typography } from "@/lib/design-system";
import { AnalysisApiError } from "@/lib/api/analysis-client";
import {
  connectTelegram,
  fetchNotificationStatus,
  fetchNotificationsAvailable,
  followWallet,
  unfollowWallet,
} from "@/lib/api/notifications-client";
import { clearConnection, loadConnection, saveConnection } from "@/lib/notifications-storage";
import type { FollowedWallet, NotificationConnection, NotificationStatus } from "@/lib/api/types";

const POLL_INTERVAL_MS = 3_000;
/** Mirrors the backend's per-chat limit; the backend enforces it, this only words the hint. */
const MAX_FOLLOWED = 10;

type View =
  | { kind: "checking" }
  | { kind: "hidden" }
  | { kind: "idle" }
  | { kind: "linking"; connection: NotificationConnection }
  | { kind: "ready"; connection: NotificationConnection; following: FollowedWallet[] };

function isAuthFailure(err: unknown): boolean {
  return err instanceof AnalysisApiError && err.status === 401;
}

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function viewFromStatus(connection: NotificationConnection, status: NotificationStatus): View {
  if (status.status === "active") return { kind: "ready", connection, following: status.following };
  if (status.status === "revoked") return { kind: "idle" };
  return { kind: "linking", connection };
}

export interface FollowWalletCardProps {
  walletAddress: string;
}

/**
 * "Follow this wallet": link a Telegram chat once, then get a message when the
 * wallet moves something. Hides itself when the server has no Telegram bot.
 * Only alerts - it never holds keys and never trades.
 */
export function FollowWalletCard({ walletAddress }: FollowWalletCardProps) {
  const [view, setView] = useState<View>({ kind: "checking" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const viewRef = useRef(view);
  viewRef.current = view;

  const resetToIdle = useCallback(() => {
    clearConnection();
    setView({ kind: "idle" });
  }, []);

  // First load: is the bot set up, and does this browser already have a connection?
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const available = await fetchNotificationsAvailable(controller.signal);
        if (!available) {
          setView({ kind: "hidden" });
          return;
        }
        const stored = loadConnection();
        if (!stored) {
          setView({ kind: "idle" });
          return;
        }
        try {
          const status = await fetchNotificationStatus(stored, controller.signal);
          setError(null);
          setView(viewFromStatus(stored, status));
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (isAuthFailure(err)) {
            resetToIdle();
            return;
          }
          // Server asleep or unreachable: keep the stored connection and let the person retry.
          setError(messageOf(err, "Could not check your Telegram connection."));
          setView({ kind: "linking", connection: stored });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setView({ kind: "hidden" });
      }
    })();
    return () => controller.abort();
  }, [attempt, resetToIdle]);

  // While the chat is not linked yet, wait for the person to press Start in Telegram.
  const linkingTargetId = view.kind === "linking" ? view.connection.targetId : null;
  useEffect(() => {
    if (!linkingTargetId) return;
    const timer = setInterval(async () => {
      const current = viewRef.current;
      if (current.kind !== "linking") return;
      try {
        const status = await fetchNotificationStatus(current.connection);
        setError(null);
        setView(viewFromStatus(current.connection, status));
      } catch (err) {
        if (isAuthFailure(err)) resetToIdle();
        // Other failures: keep waiting, the next tick tries again.
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [linkingTargetId, resetToIdle]);

  const handleConnect = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const connection = await connectTelegram();
      saveConnection(connection);
      setView({ kind: "linking", connection });
    } catch (err) {
      setError(messageOf(err, "Could not start the Telegram connection."));
    } finally {
      setBusy(false);
    }
  }, []);

  const handleFollow = useCallback(async () => {
    const current = viewRef.current;
    if (current.kind !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      const followed = await followWallet(current.connection, walletAddress);
      setView((v) =>
        v.kind === "ready" && !v.following.some((f) => f.walletId === followed.walletId)
          ? { ...v, following: [...v.following, followed] }
          : v,
      );
    } catch (err) {
      if (isAuthFailure(err)) resetToIdle();
      else setError(messageOf(err, "Could not follow this wallet."));
    } finally {
      setBusy(false);
    }
  }, [walletAddress, resetToIdle]);

  const handleUnfollow = useCallback(
    async (walletId: string) => {
      const current = viewRef.current;
      if (current.kind !== "ready") return;
      setBusy(true);
      setError(null);
      try {
        await unfollowWallet(current.connection, walletId);
        setView((v) => (v.kind === "ready" ? { ...v, following: v.following.filter((f) => f.walletId !== walletId) } : v));
      } catch (err) {
        if (isAuthFailure(err)) resetToIdle();
        else setError(messageOf(err, "Could not stop following this wallet."));
      } finally {
        setBusy(false);
      }
    },
    [resetToIdle],
  );

  if (view.kind === "hidden" || view.kind === "checking") return null;

  const caption = cn(typography.caption.className, "text-muted-foreground");
  const followedThis = view.kind === "ready" ? view.following.find((f) => f.walletAddress === walletAddress) : undefined;
  const expired = view.kind === "linking" && view.connection.expiresAt !== "" && Date.parse(view.connection.expiresAt) < Date.now();

  return (
    <DashboardCard
      title="Follow this wallet"
      action={followedThis ? <Badge variant="gold">Following</Badge> : undefined}
    >
      {view.kind === "idle" && (
        <>
          <p className={caption}>
            Get a Telegram message when this wallet swaps, sends or receives something. Alerts only - Fortuna never holds keys and never trades for you.
          </p>
          <div>
            <Button size="sm" onClick={handleConnect} isLoading={busy}>
              Get Telegram alerts
            </Button>
          </div>
        </>
      )}

      {view.kind === "linking" && (
        <>
          {expired || !view.connection.deepLink ? (
            <p className={caption}>This link is no longer valid. Start again to get a fresh one.</p>
          ) : (
            <>
              <p className={caption}>
                Open Telegram and press <strong>Start</strong>. This page connects automatically once you do.
              </p>
              <div>
                <a
                  href={view.connection.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center rounded-md bg-gold px-4 text-sm font-medium text-black hover:opacity-90"
                >
                  Open Telegram
                </a>
              </div>
              <p className={caption}>Waiting for Telegram… The link works for 15 minutes.</p>
            </>
          )}
          <div>
            <Button variant="outline" size="sm" onClick={handleConnect} isLoading={busy}>
              Start again
            </Button>
          </div>
        </>
      )}

      {view.kind === "ready" && (
        <>
          {followedThis ? (
            <>
              <p className={caption}>You will get a Telegram message when this wallet moves something. New activity only - past transactions are not sent.</p>
              <div>
                <Button variant="outline" size="sm" onClick={() => handleUnfollow(followedThis.walletId)} isLoading={busy}>
                  Stop following
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className={caption}>Telegram is connected. Follow this wallet to get a message when it moves something.</p>
              <div>
                <Button size="sm" onClick={handleFollow} isLoading={busy} disabled={view.following.length >= MAX_FOLLOWED}>
                  Follow this wallet
                </Button>
              </div>
            </>
          )}
          <p className={caption}>
            Following {view.following.length} of {MAX_FOLLOWED} wallets. Send /stop to the bot in Telegram to turn all alerts off.
          </p>
        </>
      )}

      {error && (
        <p className={caption} role="alert">
          {error}{" "}
          {viewRef.current.kind === "linking" && (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="underline underline-offset-2">
              Try again
            </button>
          )}
        </p>
      )}

      <p className={caption}>
        Followed wallets and your Telegram chat ID are stored on Fortuna&apos;s server until you stop following or send /stop. See Privacy.
      </p>
    </DashboardCard>
  );
}
