import { describe, expect, it } from "vitest";
import { ecosystemsOf, filterByEcosystem, parseEcosystemParam } from "./ecoFilter";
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

const urlRef = bounty(6, "https://github.com/DepRadarOrg/DepRadar");

const cases: [string, number[]][] = [
  ["npm", [1, 3]],
  ["pypi", [2]],
  ["crates.io", [4]],
];

describe("filterByEcosystem", () => {
  it("returns the list untouched when no ecosystem is given", () => {
    expect(filterByEcosystem(all)).toBe(all);
  });

  it.each(cases)("keeps only the %s bounties", (eco, ids) => {
    expect(filterByEcosystem(all, eco).map((b) => b.id)).toEqual(ids);
  });

  it("matches the ecosystem case-insensitively", () => {
    expect(filterByEcosystem(all, "PyPI").map((b) => b.id)).toEqual([2]);
  });

  it("returns an empty list rather than throwing when nothing matches", () => {
    expect(filterByEcosystem(all, "maven")).toEqual([]);
  });

  it("returns an empty list for an empty board", () => {
    expect(filterByEcosystem([], "npm")).toEqual([]);
  });

  it("does not read a URL scheme as an ecosystem", () => {
    expect(filterByEcosystem([urlRef], "https")).toEqual([]);
  });

  it("does not remove or reorder the input", () => {
    const input = [bounty(1, "npm:expresss#typosquat:express"), bounty(2, "pypi:requests#deprecated")];

    filterByEcosystem(input, "npm");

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

  it("does not list a URL scheme as an ecosystem", () => {
    expect(ecosystemsOf([...all, urlRef])).toEqual(["crates.io", "npm", "pypi"]);
  });
});

describe("parseEcosystemParam", () => {
  it("treats a missing or blank parameter as no filter", () => {
    expect(parseEcosystemParam(null)).toBeUndefined();
    expect(parseEcosystemParam("   ")).toBeUndefined();
  });

  it("normalises padding and case so the value matches a chip", () => {
    expect(parseEcosystemParam(" PyPI ")).toBe("pypi");
  });
});
