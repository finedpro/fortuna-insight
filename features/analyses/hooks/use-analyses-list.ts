import { useCallback, useEffect, useReducer } from "react";
import { getAnalysis, AnalysisApiError, type AnalysisPollResult } from "@/lib/api/analysis-client";
import { readMyAnalyses, removeMyAnalysis, type MyAnalysisRecord } from "@/lib/my-analyses";
import type { AnalysisListItem } from "@/lib/api/types";

export type AnalysesListPhase = "loading" | "loaded" | "empty" | "error";

export interface AnalysesListState {
  phase: AnalysesListPhase;
  items: AnalysisListItem[];
  total: number;
  limit: number;
  offset: number;
  errorMessage: string | null;
}

type Action =
  | { type: "LOADING" }
  | { type: "LOADED"; items: AnalysisListItem[]; total: number; limit: number; offset: number }
  | { type: "ERROR"; message: string };

function reducer(state: AnalysesListState, action: Action): AnalysesListState {
  switch (action.type) {
    case "LOADING":
      return { ...state, phase: "loading", errorMessage: null };
    case "LOADED":
      return {
        phase: action.items.length === 0 ? "empty" : "loaded",
        items: action.items,
        total: action.total,
        limit: action.limit,
        offset: action.offset,
        errorMessage: null,
      };
    case "ERROR":
      return { ...state, phase: "error", errorMessage: action.message };
    default:
      return state;
  }
}

function initialState(limit: number): AnalysesListState {
  return { phase: "loading", items: [], total: 0, limit, offset: 0, errorMessage: null };
}

/**
 * Turns one locally remembered analysis into a list row by asking the
 * backend for its current status (the same endpoint the report page
 * polls). `null` means the server no longer has it. Failed and cancelled
 * analyses have no meaningful stage, so the final stage is shown.
 */
function toListItem(record: MyAnalysisRecord, poll: AnalysisPollResult): AnalysisListItem | null {
  const base = { id: record.id, walletAddress: record.walletAddress, network: record.network, createdAt: record.createdAt };
  switch (poll.kind) {
    case "not_found":
      return null;
    case "completed":
      return { ...base, status: "completed", stage: "completed", updatedAt: record.createdAt, healthScore: poll.data.result.healthResult?.healthScore ?? null };
    case "failed":
      return { ...base, status: "failed", stage: "completed", updatedAt: record.createdAt, healthScore: null };
    case "cancelled":
      return { ...base, status: "cancelled", stage: "completed", updatedAt: record.createdAt, healthScore: null };
    case "in_progress":
      return { ...base, status: poll.data.status, stage: poll.data.stage, updatedAt: poll.data.updatedAt, healthScore: null };
  }
}

/**
 * One page of the analyses run in THIS browser (see lib/my-analyses.ts),
 * newest first. Used both by the dashboard's small "Recent Analyses" list
 * (limit 5, no pagination controls) and the full `/analyses` page
 * (paginated). Never lists anyone else's analyses.
 */
export function useAnalysesList(limit: number) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(limit));

  const load = useCallback(
    (offset: number) => {
      dispatch({ type: "LOADING" });
      void (async () => {
        try {
          const records = readMyAnalyses();
          const page = records.slice(offset, offset + limit);
          const polled = await Promise.all(page.map(async (record) => ({ record, poll: await getAnalysis(record.id) })));

          const items: AnalysisListItem[] = [];
          let dropped = 0;
          for (const { record, poll } of polled) {
            const item = toListItem(record, poll);
            if (item) items.push(item);
            else {
              removeMyAnalysis(record.id);
              dropped += 1;
            }
          }
          dispatch({ type: "LOADED", items, total: records.length - dropped, limit, offset });
        } catch (err) {
          const message = err instanceof AnalysisApiError ? err.message : "An unexpected error occurred.";
          dispatch({ type: "ERROR", message });
        }
      })();
    },
    [limit],
  );

  useEffect(() => {
    load(0);
  }, [load]);

  return {
    state,
    reload: () => load(state.offset),
    nextPage: () => load(state.offset + limit),
    prevPage: () => load(Math.max(0, state.offset - limit)),
  };
}
