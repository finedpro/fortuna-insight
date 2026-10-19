"use client";

import { useWalletSearch } from "../hooks/use-wallet-search";
import { SearchCard } from "./search-card";
import { LoadingCard } from "./loading-card";
import { useRecentWallets } from "../hooks/use-recent-wallets";
import { useBackendWarmup } from "../hooks/use-backend-warmup";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/constants/example-wallet";

/**
 * Entry point for the wallet search experience. Owns no UI of its own —
 * just wires the state machine (useWalletSearch) to whichever card the
 * current status calls for, so only one of the two is ever mounted.
 */
export function WalletSearch() {
  const { state, onChange, submit, reset, loadingSteps } = useWalletSearch();
  const recentWallets = useRecentWallets();
  const { waking } = useBackendWarmup();
  const isInFlight = state.status === "loading" || state.status === "success";

  if (isInFlight) {
    return (
      <LoadingCard
        key="loading"
        steps={loadingSteps}
        currentStepIndex={state.stepIndex}
        isComplete={state.status === "success"}
      />
    );
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-3">
      <SearchCard
        key="search"
        value={state.value}
        status={state.status}
        errorMessage={state.errorMessage}
        onChange={onChange}
        onSubmit={submit}
        onDismissError={reset}
        recentWallets={recentWallets}
        onPickWallet={onChange}
        onTryExample={() => onChange(EXAMPLE_WALLET_ADDRESS)}
      />
      {waking && (
        <p role="status" className="text-center text-xs text-muted-foreground">
          Waking up the Fortuna server - the first analysis can take up to a minute.
        </p>
      )}
    </div>
  );
}
