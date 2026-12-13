import { describe, expect, it } from "vitest";
import { filterByStatus } from "./bountyFilter";
import type { Bounty } from "./types";

const bounty = (id: number, status: Bounty["status"]): Bounty => ({
  id,
  creator: "GCREATOR",
  issueRef: `npm:pkg-${id}`,
  amount: 50_000_000n,
  token: "CTOKEN",
  status,
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 0,
  pendingClaims: 0,
});

const all = [bounty(1, "Open"), bounty(2, "Released"), bounty(3, "Open"), bounty(4, "Cancelled")];

describe("filterByStatus", () => {
  it("returns the list untouched when no status is given", () => {
    expect(filterByStatus(all)).toBe(all);
  });

  it("keeps only bounties with the requested status", () => {
    expect(filterByStatus(all, "Open").map((b) => b.id)).toEqual([1, 3]);
    expect(filterByStatus(all, "Released").map((b) => b.id)).toEqual([2]);
    expect(filterByStatus(all, "Cancelled").map((b) => b.id)).toEqual([4]);
  });

  it("returns an empty list rather than throwing when nothing matches", () => {
    expect(filterByStatus([bounty(1, "Open")], "Cancelled")).toEqual([]);
  });

  it("does not mutate the input", () => {
    const input = [bounty(1, "Open"), bounty(2, "Released")];
    filterByStatus(input, "Open");
    expect(input).toHaveLength(2);
  });
});
