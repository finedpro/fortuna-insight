import type { Metadata } from "next";
import Link from "next/link";
import { InfoList, InfoPage, InfoSection } from "@/components/common/info-page";
import { FORTUNA_CHAIN, ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy — Fortuna Insight",
  description: "What Fortuna Insight stores, what stays in your browser, and who can see a report.",
};

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy"
      title="What Fortuna Insight stores, and who can see it"
      intro="Fortuna Insight has no accounts, no wallet connection and no payments. This page lists what is kept, where, and who can see it. Last updated: October 2026."
    >
      <InfoSection title="Wallet reports">
        <p>
          When you analyze a wallet, the address is sent to Fortuna&apos;s server so it can read public blockchain data. The finished report,
          including the wallet address, is stored on the server under a random link.
        </p>
        <InfoList
          items={[
            "Anyone who has a report's link can open it, including the wallet address it shows. Share a link only if you are comfortable with that.",
            "Reports are not listed anywhere on the site, and report pages ask search engines not to index them.",
            "The history on the Analyses page is kept only in your own browser. Nobody else sees it.",
          ]}
        />
      </InfoSection>

      <InfoSection title="Watchlist">
        <p>
          The watchlist is an early feature. The wallets you add are stored on Fortuna&apos;s server, linked to a random ID in your browser.
          The watchlist is currently shared: everyone using Fortuna Insight can see the wallets on it. Only add wallets you are fine with
          others seeing.
        </p>
      </InfoSection>

      <InfoSection title="Telegram alerts">
        <p>
          If you choose &ldquo;Get Telegram alerts&rdquo; and press Start in the Fortuna bot, Fortuna stores your Telegram chat ID and the
          wallet addresses you follow, so it can message you when those wallets move something. Followed wallets are not shown on the public
          watchlist. Alerts are sent only to that chat.
        </p>
        <InfoList
          items={[
            "Send /stop to the bot, or press Stop following on a report, to end alerts. Stopping removes the link between your chat and that wallet.",
            "Telegram itself sees the messages the bot sends you.",
            "Fortuna never asks for keys or seed phrases, and alerts cannot trade or move funds.",
          ]}
        />
      </InfoSection>

      <InfoSection title="Stored in your browser only">
        <p>These items stay in this browser&apos;s local storage and are never tied to an account. Fortuna does not set cookies.</p>
        <InfoList
          items={[
            "A random browser ID, used for Fortuna Markets and the watchlist.",
            "If you use Telegram alerts: a connection ID and secret that let this browser manage your alerts.",
            "A random ID for anonymous usage events (see below).",
            "Your display preferences from Settings.",
            "The last few wallet addresses you analyzed, and your analysis history.",
          ]}
        />
        <p>
          You can clear the recent wallets and the analysis history in <Link href={ROUTES.settings} className="font-medium text-gold hover:underline">Settings</Link>,
          and everything else by clearing this site&apos;s data in your browser.
        </p>
      </InfoSection>

      <InfoSection title="Anonymous usage events">
        <p>
          Fortuna records which page or step was reached, such as “wallet analysis started”, “completed” or “failed”, to learn where the
          product is confusing. Each event carries only the random ID above. Events do not contain wallet addresses, names or email
          addresses.
        </p>
      </InfoSection>

      <InfoSection title="Who handles the data">
        <InfoList
          items={[
            "Netlify hosts the website, Render runs the server, and Supabase stores the database.",
            "A public Solana RPC service answers the blockchain lookups, so it receives the wallet addresses being looked up.",
            "There are no advertising or tracking services, and fonts are served from Fortuna itself.",
          ]}
        />
      </InfoSection>

      <InfoSection title="Fortuna Markets">
        <p>Fortuna Markets uses virtual points only. No real money or crypto is involved, and points have no monetary value.</p>
      </InfoSection>

      <InfoSection title="Questions">
        <p>
          Fortuna Insight is built by{" "}
          <a href={FORTUNA_CHAIN.href} target="_blank" rel="noopener noreferrer" className="font-medium text-gold hover:underline">
            {FORTUNA_CHAIN.name}
          </a>
          . This page is a plain-language description of how the product works today, not legal advice, and it will change as the product does.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
