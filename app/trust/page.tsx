import type { Metadata } from "next";
import Link from "next/link";
import { InfoList, InfoPage, InfoSection } from "@/components/common/info-page";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "How it works — Fortuna Insight",
  description: "What Fortuna Insight reads, how the wallet health score is calculated, what it does not do, and where it can be wrong.",
};

export default function TrustPage() {
  return (
    <InfoPage
      eyebrow="How it works"
      title="What Fortuna Insight does, and what it doesn't"
      intro="Fortuna Insight turns public blockchain data into a plain-language report about a Solana wallet. This page explains where the numbers come from, so you can judge them yourself."
    >
      <InfoSection title="What it reads">
        <p>
          You paste a public Solana wallet address. Fortuna reads public blockchain data about that address through a Solana RPC
          service: the SOL balance, the token accounts it holds, its most recent transactions (the latest 20), and its staking.
        </p>
        <p>
          Nothing needs to be connected or signed. Fortuna never asks for a private key, a seed phrase or a wallet connection, and it
          cannot move anything in a wallet.
        </p>
      </InfoSection>

      <InfoSection title="How the health score is calculated">
        <p>The wallet health score is a number from 0 to 100. It is the plain average of five equally weighted factors:</p>
        <InfoList
          items={[
            "Wallet age: how long ago the earliest activity Fortuna could observe happened. This is a best-effort estimate, not a verified creation date.",
            "Activity: how many transactions the wallet has made over its lifetime.",
            "Portfolio: how many different assets it holds. This counts assets, not their value; Fortuna does not use price data.",
            "Usage: whether the wallet currently holds anything, as opposed to having been emptied or never used.",
            "Recent activity: how recently the wallet did something.",
          ]}
        />
        <p>
          Every factor is shown with its own score and a one-line explanation, so you can always see why the total is what it is. A
          confidence level tells you how complete the data was. If part of the data could not be read, the report says so instead of
          guessing.
        </p>
        <p>
          The score describes how a wallet has behaved on-chain. It is not a verdict on whether a wallet or its owner is trustworthy or
          safe, and it is not a measure of investment quality.
        </p>
      </InfoSection>

      <InfoSection title="Where the written report comes from">
        <p>
          The written report is assembled from the evidence in the analysis using fixed rules. It does not use a generative AI model to
          write facts, and it does not add numbers or claims that are not in the evidence. Because it is built this way, the same data
          always produces the same report.
        </p>
      </InfoSection>

      <InfoSection title="What Fortuna Insight does not do">
        <InfoList
          items={[
            "It does not predict prices and does not tell you what to buy, sell or hold.",
            "It does not give financial, legal or tax advice.",
            "It does not hold, move or sign anything for you.",
            "Fortuna Markets uses virtual points only. Points have no monetary value and cannot be bought, withdrawn or exchanged.",
          ]}
        />
      </InfoSection>

      <InfoSection title="Where it can be wrong">
        <InfoList
          items={[
            "Solana only for now. Addresses from other networks are not analyzed.",
            "It relies on a public RPC service, which can be slow or rate-limited. When something could not be checked, such as token names or staking, the report says “could not be checked” rather than “none found”.",
            "Token names come from on-chain data written by whoever created the token. A name can imitate a well-known token, so check the token address before trusting a name.",
            "Recent transactions show only the latest 20, not the full history.",
            "Staking covers native stake accounts and the liquid staking tokens Fortuna recognizes. Other forms of staking may not appear.",
          ]}
        />
      </InfoSection>

      <div>
        <Link href={ROUTES.dashboard} className={buttonVariants({ variant: "gold" })}>
          Analyze a wallet
        </Link>
      </div>
    </InfoPage>
  );
}
