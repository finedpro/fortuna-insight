import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import DashboardPage from "../page";
import { MY_ANALYSES_STORAGE_KEY } from "@/lib/my-analyses";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
}));

function mockFetchOnce(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValueOnce({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    } as Response),
  );
}

describe("DashboardPage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the wallet search and an empty state when there are no recent analyses", async () => {
    render(<DashboardPage />);

    expect(screen.getByPlaceholderText(/wallet/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/no analyses yet/i)).toBeInTheDocument());
  });

  it("shows a Fortuna Markets intro card with a working CTA to /markets (launch polish - Product/UX audit)", async () => {
    render(<DashboardPage />);

    expect(screen.getByText("Fortuna Markets")).toBeInTheDocument();
    expect(screen.getByText(/virtual points/i)).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: /explore markets/i });
    expect(cta).toHaveAttribute("href", "/markets");
    // Never implies financial returns or hype.
    expect(screen.queryByText(/guaranteed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/profit/i)).not.toBeInTheDocument();
  });

  it("renders the analyses run in this browser, with the score the backend reports", async () => {
    localStorage.setItem(
      MY_ANALYSES_STORAGE_KEY,
      JSON.stringify([{ id: "00000000-0000-4000-8000-000000000001", walletAddress: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM", network: "solana", createdAt: "2026-01-01T00:00:00.000Z" }]),
    );
    mockFetchOnce(200, {
      success: true,
      data: { id: "00000000-0000-4000-8000-000000000001", status: "completed", stage: "completed", result: { success: true, healthResult: { healthScore: 91 } } },
      error: null,
      meta: {},
    });

    render(<DashboardPage />);

    await waitFor(() => expect(screen.getByText("91/100")).toBeInTheDocument());
    expect(screen.getByText(/view all/i)).toBeInTheDocument();
  });
});
