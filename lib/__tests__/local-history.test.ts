import { describe, it, expect, beforeEach } from "vitest";
import { formatDateTime, formatPoints } from "../format";
import {
  MY_ANALYSES_LIMIT,
  MY_ANALYSES_STORAGE_KEY,
  addMyAnalysis,
  clearMyAnalyses,
  parseMyAnalyses,
  readMyAnalyses,
  removeMyAnalysis,
} from "../my-analyses";
import {
  RECENT_WALLETS_LIMIT,
  addRecentWallet,
  clearRecentWallets,
  parseRecentWallets,
  readRawRecentWallets,
  shortenWallet,
} from "../recent-wallets";

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("my analyses (history kept in this browser)", () => {
  beforeEach(() => localStorage.clear());

  it("adds newest first, de-duplicates by id and caps the list", () => {
    addMyAnalysis({ id: uuid(1), walletAddress: WALLET, network: "solana" });
    addMyAnalysis({ id: uuid(2), walletAddress: WALLET, network: "solana" });
    addMyAnalysis({ id: uuid(1), walletAddress: WALLET, network: "solana" });
    expect(readMyAnalyses().map((r) => r.id)).toEqual([uuid(1), uuid(2)]);

    for (let n = 10; n < 10 + MY_ANALYSES_LIMIT + 5; n += 1) addMyAnalysis({ id: uuid(n), walletAddress: WALLET, network: "solana" });
    expect(readMyAnalyses()).toHaveLength(MY_ANALYSES_LIMIT);
  });

  it("ignores ids and addresses that are not valid, and tolerates corrupted storage", () => {
    addMyAnalysis({ id: "job-123", walletAddress: WALLET, network: "solana" });
    addMyAnalysis({ id: uuid(1), walletAddress: "not an address", network: "solana" });
    expect(readMyAnalyses()).toEqual([]);

    for (const raw of ["{", "null", '"x"', "[1,2]", '[{"id":5}]', null]) expect(parseMyAnalyses(raw)).toEqual([]);
  });

  it("removes one entry and clears everything", () => {
    addMyAnalysis({ id: uuid(1), walletAddress: WALLET, network: "solana" });
    addMyAnalysis({ id: uuid(2), walletAddress: WALLET, network: "solana" });
    removeMyAnalysis(uuid(1));
    expect(readMyAnalyses().map((r) => r.id)).toEqual([uuid(2)]);
    clearMyAnalyses();
    expect(localStorage.getItem(MY_ANALYSES_STORAGE_KEY)).toBeNull();
  });
});

describe("recent wallets", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the latest few distinct addresses, newest first", () => {
    const other = "So11111111111111111111111111111111111111112";
    addRecentWallet(WALLET);
    addRecentWallet(other);
    addRecentWallet(WALLET);
    expect(parseRecentWallets(readRawRecentWallets())).toEqual([WALLET, other]);
    expect(RECENT_WALLETS_LIMIT).toBe(5);
  });

  it("ignores invalid input and clears", () => {
    addRecentWallet("0x52908400098527886E0F7030069857D2E4169EE7");
    addRecentWallet("   ");
    expect(readRawRecentWallets()).toBeNull();
    addRecentWallet(WALLET);
    clearRecentWallets();
    expect(readRawRecentWallets()).toBeNull();
    expect(parseRecentWallets("{")).toEqual([]);
  });

  it("shortens addresses for display", () => {
    expect(shortenWallet(WALLET)).toBe("9WzD…AWWM");
    expect(shortenWallet("short")).toBe("short");
  });
});

describe("format", () => {
  it("formats dates in English regardless of the browser language, and passes bad input through", () => {
    expect(formatDateTime("2027-01-01T00:00:00.000Z")).toMatch(/Jan 2027/);
    expect(formatDateTime("2027-01-01T00:00:00.000Z")).not.toMatch(/klo/i);
    expect(formatDateTime("not a date")).toBe("not a date");
  });

  it("formats points with thousands separators", () => {
    expect(formatPoints(10000)).toBe("10,000");
    expect(formatPoints(0)).toBe("0");
    expect(formatPoints(null)).toBe("-");
  });
});
