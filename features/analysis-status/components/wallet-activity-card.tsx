"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardCard } from "@/components/ui/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { typography } from "@/lib/design-system";
import { fetchWalletActivity } from "@/lib/api/activity-client";
import { usePreferences } from "@/features/settings/hooks/use-preferences";
import { formatTimestamp } from "./recent-transactions-card";
import { shortenMint } from "./token-holdings-card";
import type { WalletActivityData, WalletActivityItem, WalletActivityKind, WalletActivityLeg } from "@/lib/api/types";

const KIND_LABEL: Record<WalletActivityKind, string> = {
  swap: "Swap",
  receive: "Received",
  send: "Sent",
  stake: "Staking",
  other: "Other",
};

export function formatLeg(leg: WalletActivityLeg): string {
  return `${leg.amount} ${leg.symbol ?? (leg.mint ? shortenMint(leg.mint) : "SOL")}`;
}

export function describeActivity(item: WalletActivityItem): string {
  const out = item.out.map(formatLeg).join(", ");
  const incoming = item.in.map(formatLeg).join(", ");
  if (item.status === "failed") return "Transaction failed";
  if (item.kind === "swap") return `Gave ${out} · Got ${incoming}`;
  if (item.kind === "receive") return `Received ${incoming}`;
  if (item.kind === "send") return `Sent ${out}`;
  if (item.kind === "stake") return out ? `Staking · ${out} out` : incoming ? `Staking · ${incoming} back` : "Staking activity";
  return "No change in tokens or SOL (fee only or a program call)";
}

export function summarizeActivity(items: WalletActivityItem[]): string {
  const counts: Record<WalletActivityKind, number> = { swap: 0, receive: 0, send: 0, stake: 0, other: 0 };
  for (const item of items) counts[item.kind] += 1;
  const parts: string[] = [];
  if (counts.swap) parts.push(`${counts.swap} swap${counts.swap === 1 ? "" : "s"}`);
  if (counts.receive) parts.push(`${counts.receive} received`);
  if (counts.send) parts.push(`${counts.send} sent`);
  if (counts.stake) parts.push(`${counts.stake} staking`);
  if (counts.other) parts.push(`${counts.other} other`);
  return parts.join(" · ");
}

export interface WalletActivityCardProps {
  walletAddress: string;
}

/** "What did this wallet move, and when": the newest transactions decoded from the wallet's own balance changes. Loads after the report appears so the report itself is never delayed. */
export function WalletActivityCard({ walletAddress }: WalletActivityCardProps) {
  const { preferences } = usePreferences();
  const [state, setState] = useState<{ status: "loading" } | { status: "error"; message: string } | { status: "done"; data: WalletActivityData }>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchWalletActivity(walletAddress, controller.signal)
      .then((data) => setState({ status: "done", data }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setState({ status: "error", message: err instanceof Error ? err.message : "Could not load activity." });
      });
    return () => controller.abort();
  }, [walletAddress, attempt]);

  return (
    <DashboardCard
      title="Wallet Activity"
      action={state.status === "done" ? <Badge variant="outline">last {state.data.scanned} transactions</Badge> : undefined}
    >
      {state.status === "loading" && (
        <p className={cn(typography.caption.className, "text-muted-foreground")}>Reading what this wallet moved…</p>
      )}

      {state.status === "error" && (
        <div className="flex flex-col items-start gap-3">
          <p className={cn(typography.caption.className, "text-muted-foreground")}>{state.message}</p>
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {state.status === "done" && (
        <>
          {state.data.items.length === 0 ? (
            <p className={cn(typography.caption.className, "text-muted-foreground")}>No activity could be read for this wallet.</p>
          ) : (
            <>
              <p className={cn(typography.caption.className, "text-muted-foreground")}>{summarizeActivity(state.data.items)}</p>
              <ul className="flex flex-col">
                {state.data.items.map((item) => (
                  <li key={item.signature} className="flex flex-col gap-1 border-b border-border py-3 last:border-none last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <Badge variant={item.kind === "swap" ? "gold" : "outline"}>{KIND_LABEL[item.kind]}</Badge>
                      <span className={cn(typography.caption.className, "text-muted-foreground")}>
                        {formatTimestamp(item.timestamp, preferences.timeDisplay)}
                      </span>
                    </div>
                    <a
                      href={`https://solscan.io/tx/${encodeURIComponent(item.signature)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-words text-sm text-foreground underline-offset-2 hover:underline"
                      title={item.signature}
                    >
                      {describeActivity(item)}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {state.data.incomplete && (
            <p className={cn(typography.caption.className, "text-muted-foreground")}>
              Some transactions could not be read right now, so this list may be missing a few.{" "}
              <button type="button" onClick={load} className="underline underline-offset-2">
                Try again
              </button>
            </p>
          )}
          <p className={cn(typography.caption.className, "text-muted-foreground")}>
            Read from the wallet&apos;s own balance changes on-chain. Swaps are inferred when something left and something arrived in one transaction; prices and profit are not calculated.
          </p>
        </>
      )}
    </DashboardCard>
  );
}
