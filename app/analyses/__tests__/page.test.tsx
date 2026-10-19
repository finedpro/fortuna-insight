import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AnalysesPage from "../page";
import { MY_ANALYSES_STORAGE_KEY } from "@/lib/my-analyses";

vi.mock("next/navigation", () => ({
  usePathname: () => "/analyses",
}));

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function seed(count: number) {
  localStorage.setItem(
    MY_ANALYSES_STORAGE_KEY,
    JSON.stringify(Array.from({ length: count }, (_, i) => ({ id: id(i + 1), walletAddress: WALLET, network: "solana", createdAt: "2026-01-01T00:00:00.000Z" }))),
  );
}

describe("AnalysesPage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a loading state, then the empty state when this browser has no history", async () => {
    render(<AnalysesPage />);

    await waitFor(() => expect(screen.getByText(/no analyses yet/i)).toBeInTheDocument());
  });

  it("explains that the list is private to this browser", async () => {
    render(<AnalysesPage />);
    expect(screen.getByText(/only you see this list/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/no analyses yet/i)).toBeInTheDocument());
  });

  it("shows an error state with a retry action when the backend cannot be reached", async () => {
    seed(1);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    render(<AnalysesPage />);

    await waitFor(() => expect(screen.getByText(/could not load analyses/i)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("renders pagination controls reflecting total/limit/offset", async () => {
    seed(12);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 422,
        json: async () => ({ success: false, data: null, error: { code: "ANALYSIS_FAILED", message: "failed" }, meta: {} }),
      }) as Response),
    );

    render(<AnalysesPage />);

    await waitFor(() => expect(screen.getByText(/1-10 of 12/)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^next$/i })).toBeEnabled();
  });
});
