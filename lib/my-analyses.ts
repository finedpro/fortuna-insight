import type { NetworkId } from "@/lib/api/types";

/**
 * The analyses run in THIS browser, newest first. Kept only in this
 * browser's localStorage - the history lists on the dashboard and the
 * Analyses page show nothing else, so a visitor never sees anyone else's
 * wallets. Every access is wrapped so blocked or unavailable storage just
 * means an empty history.
 */
export const MY_ANALYSES_STORAGE_KEY = "fortuna-my-analyses";
export const MY_ANALYSES_LIMIT = 50;

export interface MyAnalysisRecord {
  id: string;
  walletAddress: string;
  network: NetworkId;
  createdAt: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function parseMyAnalyses(raw: string | null): MyAnalysisRecord[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const records: MyAnalysisRecord[] = [];
    const seen = new Set<string>();
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const { id, walletAddress, network, createdAt } = item as Record<string, unknown>;
      if (
        typeof id === "string" && UUID.test(id) && !seen.has(id) &&
        typeof walletAddress === "string" && BASE58_ADDRESS.test(walletAddress) &&
        typeof network === "string" &&
        typeof createdAt === "string" && !Number.isNaN(new Date(createdAt).getTime())
      ) {
        seen.add(id);
        records.push({ id, walletAddress, network: network as NetworkId, createdAt });
      }
      if (records.length >= MY_ANALYSES_LIMIT) break;
    }
    return records;
  } catch {
    return [];
  }
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(MY_ANALYSES_STORAGE_KEY);
  } catch {
    return null;
  }
}

function write(records: MyAnalysisRecord[]): void {
  try {
    if (records.length === 0) localStorage.removeItem(MY_ANALYSES_STORAGE_KEY);
    else localStorage.setItem(MY_ANALYSES_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // storage unavailable: history simply won't persist
  }
}

export function readMyAnalyses(): MyAnalysisRecord[] {
  return parseMyAnalyses(readRaw());
}

/** Adds a freshly started analysis at the top. Ignores anything that is not a valid id/address. */
export function addMyAnalysis(record: Omit<MyAnalysisRecord, "createdAt"> & { createdAt?: string }): void {
  const full: MyAnalysisRecord = { ...record, createdAt: record.createdAt ?? new Date().toISOString() };
  if (!UUID.test(full.id) || !BASE58_ADDRESS.test(full.walletAddress)) return;
  write([full, ...readMyAnalyses().filter((existing) => existing.id !== full.id)].slice(0, MY_ANALYSES_LIMIT));
}

/** Drops one entry, e.g. when the server no longer has that analysis. */
export function removeMyAnalysis(id: string): void {
  write(readMyAnalyses().filter((record) => record.id !== id));
}

export function clearMyAnalyses(): void {
  write([]);
}
