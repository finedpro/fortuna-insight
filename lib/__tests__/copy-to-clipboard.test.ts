import { describe, it, expect, vi, afterEach } from "vitest";
import { copyToClipboard } from "../copy-to-clipboard";

afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(navigator, { clipboard: undefined });
  // @ts-expect-error - remove the test double
  delete document.execCommand;
});

describe("copyToClipboard", () => {
  it("uses the Clipboard API when it works", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    expect(await copyToClipboard("hello")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand when the Clipboard API is blocked", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    document.execCommand = vi.fn().mockReturnValue(true);
    expect(await copyToClipboard("hello")).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("falls back to execCommand when there is no Clipboard API at all", async () => {
    Object.assign(navigator, { clipboard: undefined });
    document.execCommand = vi.fn().mockReturnValue(true);
    expect(await copyToClipboard("hello")).toBe(true);
  });

  it("returns false (never throws) when nothing works", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    document.execCommand = vi.fn().mockReturnValue(false);
    expect(await copyToClipboard("hello")).toBe(false);
  });
});
