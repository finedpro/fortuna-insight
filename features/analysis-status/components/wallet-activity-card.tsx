"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

/** How many times the card quietly re-asks when the list came back incomplete, and how long it waits between asks. */
const MAX_AUTO_RETRIES = 2;
const AUTO_RETRY_DELAY_MS = 4_000;

const KIND_LABEL: Record<WalletActivityKind, string> = {
  swap: "Swap",
  receive: "Received",
  send: "Sent",
  stake: "Staking",
  other: "Other",
};

/** The label shown on an item's badge: Bought/Sold when the direction is clear, a spam warning for unsolicited airdrops. */
export function activityLabel(item: WalletActivityItem): string {
  if (item.likelySpam) return "Likely spam";
  if (item.kind === "swap" && item.side === "buy") return "Bought";
  if (item.kind === "swap" && item.side === "sell") return "Sold";
  return KIND_LABEL[item.kind];
}

/** 1234567.891 -> "1,234,567.891" (fraction capped at 6 digits). Works on the string so no precision is lost. */
export function formatAmount(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const trimmed = fraction.slice(0, 6).replace(/0+$/, "");
  return trimmed ? `${grouped}.${trimmed}` : grouped;
}

/**
 * "SOL", "USDC" (curated), "PEPE (4Hvf…i5Ab)" (name chosen by the token's creator, so the mint
 * stays next to it), or "unknown token 4Hvf…i5Ab" when nothing is known.
 */
export function formatToken(leg: WalletActivityLeg): string {
  if (!leg.mint) return leg.symbol ?? "SOL";
  const short = shortenMint(leg.mint);
  if (leg.verified !== false && leg.symbol) return leg.symbol;
  if (leg.symbol) return `${leg.symbol} (${short})`;
  return `unknown token ${short}`;
}

export function formatLeg(leg: WalletActivityLeg): string {
  return `${formatAmount(leg.amount)} ${formatToken(leg)}`;
}

export function describeActivity(item: WalletActivityItem): string {
  const out = item.out.map(formatLeg).join(", ");
  const incoming = item.in.map(formatLeg).join(", ");
  if (item.status === "failed") return "Transaction failed";
  if (item.kind === "swap") {
    if (item.side === "buy") return `Bought ${incoming} for ${out}`;
    if (item.side === "sell") return `Sold ${out} for ${incoming}`;
    return `Swapped ${out} for ${incoming}`;
  }
  if (item.kind === "receive") return item.likelySpam ? `Received ${incoming} - unsolicited, likely an airdrop` : `Received ${incoming}`;
  if (item.kind === "send") return `Sent ${out}`;
  if (item.kind === "stake") return out ? `Staking · ${out} out` : incoming ? `Staking · ${incoming} back` : "Staking activity";
  return "No change in tokens or SOL (fee only or a program call)";
}

export function summarizeActivity(items: WalletActivityItem[]): string {
  const counts = { buy: 0, sell: 0, swap: 0, receive: 0, send: 0, stake: 0, other: 0, spam: 0 };
  for (const item of items) {
    if (item.likelySpam) counts.spam += 1;
    else if (item.kind === "swap") counts[item.side === "buy" ? "buy" : item.side === "sell" ? "sell" : "swap"] += 1;
    else counts[item.kind] += 1;
  }
  const parts: string[] = [];
  if (counts.buy) parts.push(`${counts.buy} bought`);
  if (counts.sell) parts.push(`${counts.sell} sold`);
  if (counts.swap) parts.push(`${counts.swap} swap${counts.swap === 1 ? "" : "s"}`);
  if (counts.receive) parts.push(`${counts.receive} received`);
  if (counts.send) parts.push(`${counts.send} sent`);
  if (counts.stake) parts.push(`${counts.stake} staking`);
  if (counts.spam) parts.push(`${counts.spam} likely spam`);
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
  const autoRetries = useRef(0);

  const load = useCallback(() => {
    autoRetries.current = 0;
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  // A new wallet starts with a fresh retry budget.
  useEffect(() => {
    autoRetries.current = 0;
  }, [walletAddress]);

  // The public Solana node rate-limits bursts, so the first answer is often missing a few transactions.
  // The server remembers what it already read; asking again a few seconds later fills the gaps quietly.
  const doneData = state.status === "done" ? state.data : null;
  useEffect(() => {
    if (!doneData?.incomplete || autoRetries.current >= MAX_AUTO_RETRIES) return;
    const timer = setTimeout(() => {
      autoRetries.current += 1;
      setAttempt((n) => n + 1);
    }, AUTO_RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [doneData]);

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
                      <Badge variant={item.kind === "swap" && !item.likelySpam ? "gold" : "outline"}>{activityLabel(item)}</Badge>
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
            Read from the wallet&apos;s own balance changes on-chain. &ldquo;Bought&rdquo; and &ldquo;Sold&rdquo; are inferred when SOL, USDC or USDT was exchanged for another token. Token names are chosen by whoever created the token and can imitate real ones, so check the short address in brackets. Prices and profit are not calculated.
          </p>
        </>
      )}
    </DashboardCard>
  );
}
