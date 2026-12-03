import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FollowWalletCard } from "../follow-wallet-card";
import { AnalysisApiError } from "@/lib/api/analysis-client";

vi.mock("@/lib/api/notifications-client", () => ({
  fetchNotificationsAvailable: vi.fn(),
  connectTelegram: vi.fn(),
  fetchNotificationStatus: vi.fn(),
  followWallet: vi.fn(),
  unfollowWallet: vi.fn(),
}));
import {
  connectTelegram,
  fetchNotificationStatus,
  fetchNotificationsAvailable,
  followWallet,
  unfollowWallet,
} from "@/lib/api/notifications-client";

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const CONNECTION = {
  targetId: "t1",
  managementToken: "secret",
  deepLink: "https://t.me/FortunaBot?start=abc",
  expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
};

describe("FollowWalletCard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    vi.mocked(fetchNotificationsAvailable).mockResolvedValue(true);
  });

  it("renders nothing when the server has no Telegram bot", async () => {
    vi.mocked(fetchNotificationsAvailable).mockResolvedValue(false);
    const { container } = render(<FollowWalletCard walletAddress={WALLET} />);
    await waitFor(() => expect(fetchNotificationsAvailable).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when availability cannot be checked", async () => {
    vi.mocked(fetchNotificationsAvailable).mockRejectedValue(new AnalysisApiError("NETWORK_ERROR", "down", 0));
    const { container } = render(<FollowWalletCard walletAddress={WALLET} />);
    await waitFor(() => expect(fetchNotificationsAvailable).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("connects, shows the Telegram link, then offers Follow once Telegram is linked", async () => {
    const user = userEvent.setup();
    vi.mocked(connectTelegram).mockResolvedValue(CONNECTION);
    vi.mocked(fetchNotificationStatus).mockResolvedValue({ status: "active", following: [] });
    vi.mocked(followWallet).mockResolvedValue({ walletId: "w1", walletAddress: WALLET });

    render(<FollowWalletCard walletAddress={WALLET} />);
    await user.click(await screen.findByRole("button", { name: "Get Telegram alerts" }));

    const open = await screen.findByRole("link", { name: "Open Telegram" });
    expect(open).toHaveAttribute("href", CONNECTION.deepLink);
    expect(JSON.parse(localStorage.getItem("fortuna-telegram-connection")!)).toMatchObject({ targetId: "t1", managementToken: "secret" });

    // The 3 s poll sees the chat become active.
    await user.click(await screen.findByRole("button", { name: "Follow this wallet" }, { timeout: 5000 }));
    expect(followWallet).toHaveBeenCalledWith(expect.objectContaining({ targetId: "t1" }), WALLET);
    expect(await screen.findByText("Following")).toBeInTheDocument();
    expect(screen.getByText(/Following 1 of 10 wallets/)).toBeInTheDocument();
  }, 15_000);

  it("restores a saved connection, shows Following, and unfollows", async () => {
    const user = userEvent.setup();
    localStorage.setItem("fortuna-telegram-connection", JSON.stringify(CONNECTION));
    vi.mocked(fetchNotificationStatus).mockResolvedValue({ status: "active", following: [{ walletId: "w1", walletAddress: WALLET }] });
    vi.mocked(unfollowWallet).mockResolvedValue({ unfollowed: true });

    render(<FollowWalletCard walletAddress={WALLET} />);
    await user.click(await screen.findByRole("button", { name: "Stop following" }));
    expect(unfollowWallet).toHaveBeenCalledWith(expect.objectContaining({ targetId: "t1" }), "w1");
    expect(await screen.findByRole("button", { name: "Follow this wallet" })).toBeInTheDocument();
  });

  it("drops a connection the server no longer accepts and offers to start again", async () => {
    localStorage.setItem("fortuna-telegram-connection", JSON.stringify(CONNECTION));
    vi.mocked(fetchNotificationStatus).mockRejectedValue(new AnalysisApiError("UNAUTHORIZED", "no", 401));

    render(<FollowWalletCard walletAddress={WALLET} />);
    expect(await screen.findByRole("button", { name: "Get Telegram alerts" })).toBeInTheDocument();
    expect(localStorage.getItem("fortuna-telegram-connection")).toBeNull();
  });

  it("shows the server's message when following fails", async () => {
    const user = userEvent.setup();
    localStorage.setItem("fortuna-telegram-connection", JSON.stringify(CONNECTION));
    vi.mocked(fetchNotificationStatus).mockResolvedValue({ status: "active", following: [] });
    vi.mocked(followWallet).mockRejectedValue(new AnalysisApiError("LIMIT_REACHED", "You can follow up to 10 wallets.", 409));

    render(<FollowWalletCard walletAddress={WALLET} />);
    await user.click(await screen.findByRole("button", { name: "Follow this wallet" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can follow up to 10 wallets.");
  });
});
