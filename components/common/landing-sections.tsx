import Link from "next/link";
import { Activity, Coins, Gauge } from "lucide-react";
import { Section } from "@/components/common/section";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants";

const WHAT_YOU_GET = [
  {
    icon: Gauge,
    title: "A wallet health score",
    body: "A 0 to 100 score built from five factors, each with its own score and a one-line explanation, plus a confidence level.",
  },
  {
    icon: Coins,
    title: "Holdings and staking",
    body: "The tokens a wallet holds, with names where they can be found, and its native and liquid staking.",
  },
  {
    icon: Activity,
    title: "Recent activity",
    body: "The wallet's latest transactions, each linked to the public block explorer so you can check it yourself.",
  },
] as const;

const STEPS = [
  "Paste a public Solana wallet address, or try the example.",
  "Fortuna reads the public blockchain data. It never needs a key or a wallet connection.",
  "You get the evidence and a written report, and decide for yourself.",
] as const;

const FAQ = [
  {
    q: "Do I need to connect my wallet?",
    a: "No. Fortuna only reads public data for an address you paste. It never asks for a private key or seed phrase and cannot move anything.",
  },
  {
    q: "Is this financial advice?",
    a: "No. It describes what a wallet has done on-chain. It does not predict prices or tell you what to buy, sell or hold.",
  },
  {
    q: "Who can see my report?",
    a: "Anyone who has its link, so share it only if you are comfortable with that. Reports are not listed on the site, and your history stays in your browser.",
  },
  {
    q: "Which blockchains are supported?",
    a: "Solana only for now.",
  },
] as const;

/** Plain explanation under the search box: what the visitor gets, how it works, and the questions people ask first. No example data is shown - everything real comes from analyzing a real address. */
export function LandingSections() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-16 pb-8">
      <Section eyebrow="What you get" title="One address in, the evidence out" className="gap-6">
        <div className="grid gap-4 md:grid-cols-3">
          {WHAT_YOU_GET.map(({ icon: Icon, title, body }) => (
            <Card key={title} className="flex flex-col gap-3 p-6">
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section eyebrow="How it works" title="Three steps" className="gap-6">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-6">
              <span className="font-mono text-xs uppercase tracking-widest text-gold">Step {index + 1}</span>
              <p className="text-sm text-foreground">{step}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted-foreground">
          Want the details?{" "}
          <Link href={ROUTES.trust} className="font-medium text-gold hover:underline">
            See how the score is calculated and where it can be wrong
          </Link>
          .
        </p>
      </Section>

      <Section eyebrow="Questions" title="Before you try it" className="gap-4">
        <div className="flex flex-col gap-3">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-lg border border-border bg-surface p-4">
              <summary className="cursor-pointer list-none text-sm font-medium text-foreground marker:content-none">{q}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </Section>
    </div>
  );
}
