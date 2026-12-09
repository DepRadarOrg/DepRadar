import { describe, expect, it } from "vitest";
import { parseArgs, proofHex } from "./index";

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

describe("npm CLI packaging", () => {
  it("parses default and override CLI flags cleanly", () => {
    const defaults = parseArgs([], {});
    expect(defaults.bountyId).toBe(1);
    expect(defaults.all).toBe(false);
    expect(defaults.json).toBe(false);

    const custom = parseArgs(["--all", "--json", "--bounty-id", "7"], {});
    expect(custom.all).toBe(true);
    expect(custom.json).toBe(true);
    expect(custom.bountyId).toBe(7);
  });
});
