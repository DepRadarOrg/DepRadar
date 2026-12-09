import { describe, expect, it } from "vitest";
import { STATUS_FILTERS, filterByStatus, resolveStatusFilter } from "./bountyStatusFilter";
import type { Bounty } from "./types";

const bounty = (id: number, status: Bounty["status"]): Bounty => ({
  id,
  creator: "GCREATOR",
  issueRef: `npm:pkg-${id}`,
  amount: 10n,
  token: "NATIVE",
  status,
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 0,
  pendingClaims: 0,
});

describe("bountyStatusFilter", () => {
  it("resolves canonical keys, status aliases, and falls back to all", () => {
    expect(resolveStatusFilter(null).key).toBe("all");
    expect(resolveStatusFilter("open").status).toBe("Open");
    expect(resolveStatusFilter("released").status).toBe("Released");
    expect(resolveStatusFilter("paid").status).toBe("Released");
    expect(resolveStatusFilter("cancelled").status).toBe("Cancelled");
    expect(resolveStatusFilter("refunded").status).toBe("Cancelled");
    expect(resolveStatusFilter("unknown").key).toBe("all");
  });

  it("filters bounties by Open, Released, Cancelled, and All", () => {
    const list = [
      bounty(1, "Open"),
      bounty(2, "Released"),
      bounty(3, "Cancelled"),
      bounty(4, "Open"),
    ];
    expect(filterByStatus(list, STATUS_FILTERS[0]).map((b) => b.id)).toEqual([1, 2, 3, 4]);
    expect(filterByStatus(list, resolveStatusFilter("open")).map((b) => b.id)).toEqual([1, 4]);
    expect(filterByStatus(list, resolveStatusFilter("released")).map((b) => b.id)).toEqual([2]);
    expect(filterByStatus(list, resolveStatusFilter("cancelled")).map((b) => b.id)).toEqual([3]);
  });
});
