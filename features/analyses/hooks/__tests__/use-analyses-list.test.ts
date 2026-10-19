import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useAnalysesList } from "../use-analyses-list";
import { MY_ANALYSES_STORAGE_KEY } from "@/lib/my-analyses";

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function seed(count: number) {
  const records = Array.from({ length: count }, (_, i) => ({
    id: id(i + 1),
    walletAddress: WALLET,
    network: "solana",
    createdAt: `2026-01-0${(i % 9) + 1}T00:00:00.000Z`,
  }));
  localStorage.setItem(MY_ANALYSES_STORAGE_KEY, JSON.stringify(records));
}

/** Answers GET /api/analysis/{id} per id; anything not listed is 404. */
function mockBackend(byId: Record<string, { status: number; body: unknown }>) {
  const fn = vi.fn(async (url: string) => {
    const key = decodeURIComponent(String(url).split("/").pop() ?? "");
    const entry = byId[key] ?? { status: 404, body: { success: false, data: null, error: { code: "NOT_FOUND", message: "no" }, meta: {} } };
    return { ok: entry.status >= 200 && entry.status < 300, status: entry.status, json: async () => entry.body } as Response;
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const completed = (n: number, score: number) => ({
  status: 200,
  body: { success: true, data: { id: id(n), status: "completed", stage: "completed", result: { success: true, healthResult: { healthScore: score } } }, error: null, meta: {} },
});

describe("useAnalysesList (history kept in this browser)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("is empty, and never calls the backend, when this browser has run no analyses", async () => {
    const fetchMock = mockBackend({});
    const { result } = renderHook(() => useAnalysesList(5));
    await waitFor(() => expect(result.current.state.phase).toBe("empty"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists only this browser's analyses, with status and score from the backend", async () => {
    seed(2);
    mockBackend({
      [id(1)]: completed(1, 82),
      [id(2)]: { status: 200, body: { success: true, data: { id: id(2), status: "running", stage: "scoring_engine", updatedAt: "2026-01-02T00:00:00.000Z" }, error: null, meta: {} } },
    });
    const { result } = renderHook(() => useAnalysesList(5));

    expect(result.current.state.phase).toBe("loading");
    await waitFor(() => expect(result.current.state.phase).toBe("loaded"));
    expect(result.current.state.total).toBe(2);
    expect(result.current.state.items[0]).toMatchObject({ id: id(1), status: "completed", healthScore: 82, walletAddress: WALLET });
    expect(result.current.state.items[1]).toMatchObject({ id: id(2), status: "running", stage: "scoring_engine", healthScore: null });
  });

  it("shows failed analyses as failed and drops (and forgets) ones the server no longer has", async () => {
    seed(2);
    mockBackend({
      [id(1)]: { status: 422, body: { success: false, data: null, error: { code: "ANALYSIS_FAILED", message: "boom" }, meta: {} } },
      // id(2) -> 404
    });
    const { result } = renderHook(() => useAnalysesList(5));

    await waitFor(() => expect(result.current.state.phase).toBe("loaded"));
    expect(result.current.state.items.map((item) => [item.id, item.status])).toEqual([[id(1), "failed"]]);
    expect(result.current.state.total).toBe(1);
    expect(JSON.parse(localStorage.getItem(MY_ANALYSES_STORAGE_KEY) ?? "[]")).toHaveLength(1);
  });

  it("transitions to error when the backend cannot be reached", async () => {
    seed(1);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const { result } = renderHook(() => useAnalysesList(5));
    await waitFor(() => expect(result.current.state.phase).toBe("error"));
    expect(result.current.state.errorMessage).toMatch(/could not reach fortuna/i);
  });

  it("nextPage/prevPage move through the local history by the page size", async () => {
    seed(7);
    const byId: Record<string, { status: number; body: unknown }> = {};
    for (let n = 1; n <= 7; n += 1) byId[id(n)] = completed(n, 50 + n);
    const fetchMock = mockBackend(byId);
    const { result } = renderHook(() => useAnalysesList(5));
    await waitFor(() => expect(result.current.state.items).toHaveLength(5));
    expect(result.current.state.total).toBe(7);

    act(() => result.current.nextPage());
    await waitFor(() => expect(result.current.state.offset).toBe(5));
    await waitFor(() => expect(result.current.state.items).toHaveLength(2));
    expect(fetchMock).toHaveBeenCalledTimes(7);

    act(() => result.current.prevPage());
    await waitFor(() => expect(result.current.state.offset).toBe(0));
  });
});
