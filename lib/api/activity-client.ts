import { AnalysisApiError } from "./analysis-client";
import type { ApiEnvelope, WalletActivityData } from "./types";

/** GET /api/wallet/{address}/activity through this app's own proxy. Returns real backend data or throws `AnalysisApiError`. */
export async function fetchWalletActivity(address: string, signal?: AbortSignal): Promise<WalletActivityData> {
  let response: Response;
  try {
    response = await fetch(`/api/wallet/${encodeURIComponent(address)}/activity`, { cache: "no-store", signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new AnalysisApiError("NETWORK_ERROR", "Could not reach Fortuna. Check your connection and try again.", 0);
  }

  let body: ApiEnvelope<WalletActivityData>;
  try {
    body = (await response.json()) as ApiEnvelope<WalletActivityData>;
  } catch {
    throw new AnalysisApiError("UNKNOWN_ERROR", `Request failed with status ${response.status}.`, response.status);
  }
  if (!response.ok || !body.success || !body.data) {
    throw new AnalysisApiError(
      body.error?.code ?? "UNKNOWN_ERROR",
      body.error?.message ?? `Request failed with status ${response.status}.`,
      response.status,
    );
  }
  return body.data;
}
