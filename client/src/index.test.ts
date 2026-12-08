import { describe, expect, it, vi } from "vitest";
import { isTransientRpcError, parseArgs, proofHex, withRetry } from "./index";

describe("bounty report proofs", () => {
  it("looks up the proof only when requested", () => {
    expect(parseArgs([], {}).proof).toBe(false);
    expect(parseArgs(["--proof", "--bounty-id", "2"], {}).proof).toBe(true);
  });

  it("formats a 32-byte digest and rejects malformed values", () => {
    expect(proofHex(Uint8Array.from({ length: 32 }, () => 42))).toBe("2a".repeat(32));
    expect(proofHex(null)).toBeNull();
    expect(() => proofHex(new Uint8Array(31))).toThrow("Invalid bounty proof digest");
  });
});

describe("withRetry", () => {
  it("retries transient errors with exponential backoff when the first two calls fail", async () => {
    const delays: number[] = [];
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("ECONNRESET: temporary RPC hiccup"))
      .mockRejectedValueOnce(Object.assign(new Error("Service Unavailable"), { status: 503 }))
      .mockResolvedValueOnce("ok");

    const result = await withRetry(fn, {
      baseDelayMs: 100,
      sleep: async (ms) => {
        delays.push(ms);
      },
    });

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(delays).toEqual([100, 200]);
  });

  it("stops after 3 retries and rethrows the last error", async () => {
    const delays: number[] = [];
    const fn = vi.fn<() => Promise<string>>().mockRejectedValue(new Error("timeout"));

    await expect(
      withRetry(fn, {
        maxRetries: 3,
        baseDelayMs: 50,
        sleep: async (ms) => {
          delays.push(ms);
        },
      }),
    ).rejects.toThrow("timeout");

    expect(fn).toHaveBeenCalledTimes(4);
    expect(delays).toEqual([50, 100, 200]);
  });

  it("does not retry non-transient 4xx errors", async () => {
    const delays: number[] = [];
    const err = Object.assign(new Error("Not Found"), { status: 404 });
    const fn = vi.fn<() => Promise<string>>().mockRejectedValue(err);

    await expect(
      withRetry(fn, {
        sleep: async (ms) => {
          delays.push(ms);
        },
      }),
    ).rejects.toThrow("Not Found");

    expect(fn).toHaveBeenCalledTimes(1);
    expect(delays).toEqual([]);
    expect(isTransientRpcError(err)).toBe(false);
    expect(isTransientRpcError(Object.assign(new Error("Rate limited"), { status: 429 }))).toBe(true);
  });
});
