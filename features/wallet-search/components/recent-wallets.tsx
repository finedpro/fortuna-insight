import { Clock } from "lucide-react";
import { shortenWallet } from "@/lib/recent-wallets";

export interface RecentWalletsProps {
  wallets: string[];
  onPick: (address: string) => void;
}

/** Wallets analyzed earlier in this browser. Renders nothing when there are none. */
export function RecentWallets({ wallets, onPick }: RecentWalletsProps) {
  if (wallets.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Recent:</span>
      {wallets.map((address) => (
        <button
          key={address}
          type="button"
          onClick={() => onPick(address)}
          title={address}
          className="rounded-md border border-border px-2 py-1 font-mono text-xs text-foreground transition-colors hover:border-gold/60 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        >
          {shortenWallet(address)}
        </button>
      ))}
    </div>
  );
}
