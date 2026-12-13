import { describe, expect, it } from "vitest";
import { ecosystemsOf, filterByEcosystem } from "./ecoFilter";
import type { Bounty } from "./types";

const bounty = (id: number, issueRef: string): Bounty => ({
  id,
  creator: "GCREATOR",
  issueRef,
  amount: 50_000_000n,
  token: "CTOKEN",
  status: "Open",
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 0,
  pendingClaims: 0,
});

const all = [
  bounty(1, "npm:expresss@1.0.0#typosquat:express"),
  bounty(2, "pypi:requests@2.19.0#vulnerability:GHSA-x84v"),
  bounty(3, "npm:@babel/core@7.0.0#deprecated"),
  bounty(4, "crates.io:some-crate@0.1.0#license:GPL-3.0-only"),
  bounty(5, "GHSA-1234 free-form ref"),
];

describe("filterByEcosystem", () => {
  it("returns the list untouched when no ecosystem is given", () => {
    expect(filterByEcosystem(all)).toBe(all);
  });

  it("keeps only bounties from the requested ecosystem", () => {
    expect(filterByEcosystem(all, "npm").map((b) => b.id)).toEqual([1, 3]);
    expect(filterByEcosystem(all, "pypi").map((b) => b.id)).toEqual([2]);
    expect(filterByEcosystem(all, "crates.io").map((b) => b.id)).toEqual([4]);
  });

  it("never matches a URL whose scheme looks like a prefix", () => {
    expect(ecosystemsOf(all)).not.toContain("https");
    expect(filterByEcosystem([bounty(6, "https://github.com/DepRadarOrg/DepRadar")], "https")).toEqual([]);
  });

  it("matches the ecosystem case-insensitively", () => {
    expect(filterByEcosystem(all, "PyPI").map((b) => b.id)).toEqual([2]);
  });

  it("returns an empty list rather than throwing when nothing matches", () => {
    expect(filterByEcosystem(all, "maven")).toEqual([]);
    expect(filterByEcosystem([], "npm")).toEqual([]);
  });

  it("does not mutate the input", () => {
    const input = [bounty(1, "npm:expresss#typosquat:express"), bounty(2, "pypi:requests#deprecated")];
    filterByEcosystem(input, "npm");
    expect(input).toHaveLength(2);
    expect(input.map((b) => b.id)).toEqual([1, 2]);
  });
});

describe("ecosystemsOf", () => {
  it("deduplicates and sorts the ecosystems it finds", () => {
    expect(ecosystemsOf(all)).toEqual(["crates.io", "npm", "pypi"]);
  });

  it("ignores refs without an ecosystem prefix", () => {
    expect(ecosystemsOf([bounty(1, "owner/repo#12"), bounty(2, "https://example.test/1")])).toEqual([]);
  });
});
