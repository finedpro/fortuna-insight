import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, renderHook, act } from "@testing-library/react";
import { SearchCard } from "../search-card";
import { WalletSearch } from "../wallet-search";
import { useBackendWarmup } from "../../hooks/use-backend-warmup";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/constants/example-wallet";
import { RECENT_WALLETS_STORAGE_KEY } from "@/lib/recent-wallets";
import { validateWalletAddress } from "../../utils/validate-wallet";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("example wallet", () => {
  it("is a valid Solana address", () => {
    expect(validateWalletAddress(EXAMPLE_WALLET_ADDRESS).valid).toBe(true);
  });

  it('"Try an example wallet" fills the input and makes it ready to analyze', () => {
    render(<WalletSearch />);
    expect(screen.getByRole("button", { name: /analyze wallet/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /try an example wallet/i }));

    expect(screen.getByLabelText(/wallet address/i)).toHaveValue(EXAMPLE_WALLET_ADDRESS);
    expect(screen.getByRole("button", { name: /analyze wallet/i })).toBeEnabled();
  });
});

describe("recent wallets", () => {
  it("shows nothing when there are none, and lets you pick one when there are", () => {
    const { unmount } = render(<WalletSearch />);
    expect(screen.queryByText(/recent:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no recent wallets yet/i)).not.toBeInTheDocument();
    unmount();

    localStorage.setItem(RECENT_WALLETS_STORAGE_KEY, JSON.stringify([WALLET]));
    render(<WalletSearch />);
    fireEvent.click(screen.getByRole("button", { name: "9WzD…AWWM" }));
    expect(screen.getByLabelText(/wallet address/i)).toHaveValue(WALLET);
  });
});

describe("address hints", () => {
  const baseProps = { status: "invalid" as const, onChange: vi.fn(), onSubmit: vi.fn(), onDismissError: vi.fn() };

  it("says Solana only for an Ethereum-style address, and a plain format message otherwise", () => {
    const { rerender } = render(<SearchCard {...baseProps} value="0x52908400098527886E0F7030069857D2E4169EE7" />);
    expect(screen.getByText(/ethereum-style address/i)).toBeInTheDocument();

    rerender(<SearchCard {...baseProps} value="not-an-address!!" />);
    expect(screen.getByText(/doesn't look like a valid solana wallet address/i)).toBeInTheDocument();
  });
});

describe("backend warm-up", () => {
  it("pings /api/health once on mount, and only shows the waking notice if it is slow", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.useFakeTimers();
    let answer: () => void = () => {};
    const fetchMock = vi.fn(() => new Promise((resolve) => { answer = () => resolve({ ok: true }); }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useBackendWarmup());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/health", { cache: "no-store" });
    expect(result.current.waking).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4100);
    });
    expect(result.current.waking).toBe(true);

    await act(async () => {
      answer();
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(result.current.waking).toBe(false);
  });

  it("never shows the notice when the server answers quickly, and survives a failed request", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const { result } = renderHook(() => useBackendWarmup());
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(result.current.waking).toBe(false);
  });
});
