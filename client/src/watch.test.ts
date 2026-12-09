import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_WATCH_INTERVAL_MS,
  parseArgs,
  pollNewBounties,
  watchBounties,
  type BountyResult,
  type ContractQueryClient,
} from "./index";

describe("bounty --watch mode", () => {
  it("parses --watch and --interval flags and rejects invalid intervals", () => {
    const defaults = parseArgs([], {});
    expect(defaults.watch).toBe(false);
    expect(defaults.intervalMs).toBe(DEFAULT_WATCH_INTERVAL_MS);

    const custom = parseArgs(["--watch", "--interval", "1500", "--json"], {});
    expect(custom.watch).toBe(true);
    expect(custom.intervalMs).toBe(1500);
    expect(custom.json).toBe(true);

    expect(() => parseArgs(["--watch", "--interval", "0"], {})).toThrow("--interval must be a positive integer");
    expect(() => parseArgs(["--watch", "--interval", "abc"], {})).toThrow("--interval must be a positive integer");
  });

  it("pollNewBounties returns empty when count is unchanged and fetches newly created bounties", async () => {
    const digest = Uint8Array.from({ length: 32 }, () => 7);
    const queryContract = vi.fn(async (_contractId: string, method: string, args: Record<string, unknown>) => {
      if (method === "bounty_count") return { result: 3n };
      if (method === "get_bounty") {
        const id = Number(args.bounty_id);
        return { result: { id, creator: `G${id}`, claim_count: id === 3 ? 1 : 0 } };
      }
      if (method === "get_claim") {
        return { result: { claim_id: args.claim_id, claimant: "GCLAIMANT" } };
      }
      if (method === "bounty_proof") {
        return { result: digest };
      }
      throw new Error(`Unexpected method: ${method}`);
    });
    const mockClient: ContractQueryClient = { queryContract };

    const none = await pollNewBounties(mockClient, "CTEST", 3, false);
    expect(none.count).toBe(3);
    expect(none.newBounties).toEqual([]);

    const delta = await pollNewBounties(mockClient, "CTEST", 1, true);
    expect(delta.count).toBe(3);
    expect(delta.newBounties).toHaveLength(2);
    expect(delta.newBounties[0].bounty_id).toBe(2);
    expect(delta.newBounties[0].claims).toEqual([]);
    expect(delta.newBounties[0].proof_ref).toBe("07".repeat(32));
    expect(delta.newBounties[1].bounty_id).toBe(3);
    expect(delta.newBounties[1].claims).toHaveLength(1);
  });

  it("watchBounties polls on an interval and emits new bounties as bounty_count grows", async () => {
    const counts = [2n, 2n, 4n];
    let pollIdx = 0;
    const queryContract = vi.fn(async (_contractId: string, method: string, args: Record<string, unknown>) => {
      if (method === "bounty_count") {
        const current = counts[Math.min(pollIdx, counts.length - 1)];
        pollIdx += 1;
        return { result: current };
      }
      if (method === "get_bounty") {
        return { result: { issue_ref: `repo#${args.bounty_id}`, claim_count: 0 } };
      }
      throw new Error(`Unexpected method: ${method}`);
    });
    const mockClient: ContractQueryClient = { queryContract };

    const seen: BountyResult[] = [];
    const sleep = vi.fn(async () => {});

    const finalCount = await watchBounties(mockClient, {
      contractId: "CTEST",
      initialCount: 2,
      intervalMs: 250,
      maxPolls: 3,
      sleep,
      onBounty: (b) => seen.push(b),
    });

    expect(finalCount).toBe(4);
    expect(sleep).toHaveBeenCalledTimes(3);
    expect(seen.map((b) => b.bounty_id)).toEqual([3, 4]);
  });

  it("watchBounties stops immediately when AbortSignal is aborted", async () => {
    const controller = new AbortController();
    const queryContract = vi.fn(async () => ({ result: 5n }));
    const seen: BountyResult[] = [];

    const finalCount = await watchBounties(
      { queryContract },
      {
        contractId: "CTEST",
        initialCount: 1,
        intervalMs: 500,
        signal: controller.signal,
        sleep: async () => {
          controller.abort();
        },
        onBounty: (b) => seen.push(b),
      },
    );

    expect(finalCount).toBe(1);
    expect(queryContract).not.toHaveBeenCalled();
    expect(seen).toEqual([]);
  });
});
