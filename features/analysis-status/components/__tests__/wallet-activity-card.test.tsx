import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { WalletActivityCard, describeActivity, summarizeActivity, formatAmount, activityLabel } from "../wallet-activity-card";
import type { WalletActivityData, WalletActivityItem } from "@/lib/api/types";

vi.mock("@/lib/api/activity-client", () => ({ fetchWalletActivity: vi.fn() }));
import { fetchWalletActivity } from "@/lib/api/activity-client";

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

const swap: WalletActivityItem = {
  signature: "sigSwap",
  timestamp: "2026-12-01T10:30:00.000Z",
  status: "success",
  kind: "swap",
  out: [{ mint: null, symbol: "SOL", verified: true, amount: "1.5" }],
  in: [{ mint: USDC, symbol: "USDC", verified: true, amount: "225" }],
};
const send: WalletActivityItem = { signature: "sigSend", timestamp: null, status: "success", kind: "send", out: [{ mint: "5QbeUnknownMint1111111111111111111111111111", symbol: null, amount: "10" }], in: [] };

describe("describeActivity / summarizeActivity", () => {
  it("describes swap, send and failed transactions in plain words", () => {
    expect(describeActivity(swap)).toBe("Swapped 1.5 SOL for 225 USDC");
    expect(describeActivity(send)).toBe("Sent 10 unknown token 5Qbe…1111");
    expect(describeActivity({ ...swap, status: "failed", kind: "other", out: [], in: [] })).toBe("Transaction failed");
  });

  it("counts kinds", () => {
    expect(summarizeActivity([swap, swap, send])).toBe("2 swaps · 1 sent");
  });

  it("says bought and sold with token names, keeping the address next to creator-chosen names", () => {
    const PEPE = "4HvfiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAi5Ab";
    const pepe = { mint: PEPE, symbol: "PEPE", name: "Pepe Coin", verified: false, amount: "5295461.087" };
    const buy: WalletActivityItem = { ...swap, side: "buy", out: [{ mint: null, symbol: "SOL", verified: true, amount: "0.5" }], in: [pepe] };
    const sell: WalletActivityItem = { ...swap, side: "sell", out: [pepe], in: [{ mint: null, symbol: "SOL", verified: true, amount: "0.8" }] };
    expect(describeActivity(buy)).toBe("Bought 5,295,461.087 PEPE (4Hvf…i5Ab) for 0.5 SOL");
    expect(describeActivity(sell)).toBe("Sold 5,295,461.087 PEPE (4Hvf…i5Ab) for 0.8 SOL");
    expect(activityLabel(buy)).toBe("Bought");
    expect(activityLabel(sell)).toBe("Sold");
    expect(summarizeActivity([buy, buy, sell, send])).toBe("2 bought · 1 sold · 1 sent");
  });

  it("flags unsolicited airdrops and formats big amounts", () => {
    const spam: WalletActivityItem = { signature: "s", timestamp: null, status: "success", kind: "receive", likelySpam: true, out: [], in: [{ mint: "8y56rbAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", symbol: null, verified: false, amount: "100000000" }] };
    expect(activityLabel(spam)).toBe("Likely spam");
    expect(describeActivity(spam)).toBe("Received 100,000,000 unknown token 8y56…AAAA - unsolicited, likely an airdrop");
    expect(summarizeActivity([spam])).toBe("1 likely spam");
    expect(formatAmount("1234567.1234567890")).toBe("1,234,567.123456");
    expect(formatAmount("0.000001")).toBe("0.000001");
    expect(formatAmount("42")).toBe("42");
  });
});

describe("WalletActivityCard", () => {
  beforeEach(() => {
    vi.mocked(fetchWalletActivity).mockReset();
  });

  it("shows decoded activity with a link to the explorer", async () => {
    const data: WalletActivityData = { walletAddress: "w", items: [swap, send], scanned: 2, incomplete: false };
    vi.mocked(fetchWalletActivity).mockResolvedValue(data);
    render(<WalletActivityCard walletAddress="w" />);
    expect(screen.getByText(/Reading what this wallet moved/)).toBeInTheDocument();
    expect(await screen.findByText("Swapped 1.5 SOL for 225 USDC")).toBeInTheDocument();
    expect(screen.getByText("Swapped 1.5 SOL for 225 USDC").closest("a")).toHaveAttribute("href", "https://solscan.io/tx/sigSwap");
    expect(screen.getByText("last 2 transactions")).toBeInTheDocument();
    expect(screen.getByText("Time unknown")).toBeInTheDocument();
  });

  it("shows an error with a retry instead of an empty card", async () => {
    vi.mocked(fetchWalletActivity).mockRejectedValue(new Error("Fortuna's server isn't responding right now."));
    render(<WalletActivityCard walletAddress="w" />);
    expect(await screen.findByText(/isn't responding/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("says when the list may be incomplete", async () => {
    vi.mocked(fetchWalletActivity).mockResolvedValue({ walletAddress: "w", items: [send], scanned: 5, incomplete: true });
    render(<WalletActivityCard walletAddress="w" />);
    await waitFor(() => expect(screen.getByText(/may be missing a few/)).toBeInTheDocument());
  });

  it("quietly asks again when the list is incomplete and shows the filled-in list", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      vi.mocked(fetchWalletActivity)
        .mockResolvedValueOnce({ walletAddress: "w", items: [send], scanned: 2, incomplete: true })
        .mockResolvedValueOnce({ walletAddress: "w", items: [swap, send], scanned: 2, incomplete: false });
      render(<WalletActivityCard walletAddress="w" />);
      await waitFor(() => expect(screen.getByText(/may be missing a few/)).toBeInTheDocument());
      await vi.advanceTimersByTimeAsync(4_100);
      await waitFor(() => expect(screen.getByText("Swapped 1.5 SOL for 225 USDC")).toBeInTheDocument());
      expect(screen.queryByText(/may be missing a few/)).not.toBeInTheDocument();
      expect(fetchWalletActivity).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("gives up after two quiet retries", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      vi.mocked(fetchWalletActivity).mockImplementation(async () => ({ walletAddress: "w", items: [send], scanned: 2, incomplete: true }));
      render(<WalletActivityCard walletAddress="w" />);
      await waitFor(() => expect(screen.getByText(/may be missing a few/)).toBeInTheDocument());
      for (let i = 0; i < 4; i += 1) {
        await vi.advanceTimersByTimeAsync(4_100);
        await waitFor(() => expect(screen.getByText(/may be missing a few/)).toBeInTheDocument());
      }
      expect(fetchWalletActivity).toHaveBeenCalledTimes(3);
      expect(screen.getByText(/may be missing a few/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
