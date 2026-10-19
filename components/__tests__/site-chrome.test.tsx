import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SiteFooter } from "../layout/site-footer";
import { Header } from "../layout/header";
import { Sidebar } from "../layout/sidebar";
import { LandingSections } from "../common/landing-sections";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import NotFound from "@/app/not-found";
import TrustPage from "@/app/trust/page";
import PrivacyPage from "@/app/privacy/page";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));

describe("footer", () => {
  it("shows no social icons until real URLs are configured (no dead # links)", () => {
    render(<SiteFooter />);
    for (const name of ["GitHub", "X", "Telegram", "Twitter"]) expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    expect(document.querySelectorAll('a[href="#"]')).toHaveLength(0);
  });

  it("links to How it works, Privacy and Fortuna Chain (opens safely in a new tab)", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/trust");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    const builder = screen.getByRole("link", { name: "Fortuna Chain" });
    expect(builder).toHaveAttribute("href", "https://fortunachain.xyz");
    expect(builder).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("app chrome", () => {
  it("has no dead Connect button in the header", () => {
    render(<Header />);
    expect(screen.queryByRole("button", { name: /connect/i })).not.toBeInTheDocument();
  });

  it("sidebar links to How it works and Privacy instead of a stale version label", () => {
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/trust");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.queryByText(/foundation/i)).not.toBeInTheDocument();
  });
});

describe("landing sections and info pages", () => {
  it("explains what you get, how it works and answers the first questions, without example data", () => {
    render(<LandingSections />);
    expect(screen.getByText("A wallet health score")).toBeInTheDocument();
    expect(screen.getByText(/three steps/i)).toBeInTheDocument();
    expect(screen.getByText(/do i need to connect my wallet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /how the score is calculated/i })).toHaveAttribute("href", "/trust");
  });

  it("the How it works page is honest about the report not using a generative model and about its limits", () => {
    render(<TrustPage />);
    expect(screen.getByText(/does not use a generative AI model/i)).toBeInTheDocument();
    expect(screen.getByText(/does not predict prices/i)).toBeInTheDocument();
    expect(screen.getByText(/solana only for now/i)).toBeInTheDocument();
  });

  it("the Privacy page states who can see a report and that the watchlist is shared", () => {
    render(<PrivacyPage />);
    expect(screen.getByText(/anyone who has a report's link can open it/i)).toBeInTheDocument();
    expect(screen.getByText(/currently shared/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  });

  it("404 page offers a way back", () => {
    render(<NotFound />);
    expect(screen.getByText("Page not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /analyze a wallet/i })).toHaveAttribute("href", "/dashboard");
  });
});

describe("robots and sitemap", () => {
  it("keeps report pages and the API out of search engines and lists the public pages", () => {
    const rules = robots().rules as { disallow: string[] };
    expect(rules.disallow).toEqual(expect.arrayContaining(["/analysis/", "/api/"]));
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.some((url) => url.endsWith("/trust"))).toBe(true);
    expect(urls.some((url) => url.includes("/analysis/"))).toBe(false);
  });
});
