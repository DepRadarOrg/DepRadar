import { describe, expect, it } from "vitest";
import { availableEcosystems, filterByEcosystem, resolveBountyEcosystem } from "./bountyEcosystem";
import type { Bounty } from "./types";

const bounty = (overrides: Partial<Bounty> & { id: number }): Bounty => ({
  creator: "GCREATOR",
  issueRef: `npm:pkg-${overrides.id}`,
  amount: 10n,
  token: "NATIVE",
  status: "Open",
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 0,
  pendingClaims: 0,
  ...overrides,
});

describe("bountyEcosystem", () => {
  it("prefers explicit ecosystem metadata and falls back to issueRef prefix", () => {
    expect(resolveBountyEcosystem(bounty({ id: 1, ecosystem: "PyPI", issueRef: "other" }))).toBe("pypi");
    expect(resolveBountyEcosystem(bounty({ id: 2, issueRef: "crates:serde" }))).toBe("crates");
    expect(resolveBountyEcosystem(bounty({ id: 3, issueRef: "generic issue" }))).toBeNull();
  });

  it("returns sorted distinct ecosystems", () => {
    const list = [
      bounty({ id: 1, ecosystem: "pypi" }),
      bounty({ id: 2, ecosystem: "npm" }),
      bounty({ id: 3, issueRef: "crates:tokio" }),
      bounty({ id: 4, ecosystem: "npm" }),
    ];
    expect(availableEcosystems(list)).toEqual(["crates", "npm", "pypi"]);
  });

  it("filters bounties by ecosystem and returns all when unset", () => {
    const list = [
      bounty({ id: 1, ecosystem: "npm" }),
      bounty({ id: 2, ecosystem: "pypi" }),
      bounty({ id: 3, issueRef: "crates:regex" }),
    ];
    expect(filterByEcosystem(list, null).map((b) => b.id)).toEqual([1, 2, 3]);
    expect(filterByEcosystem(list, "all").map((b) => b.id)).toEqual([1, 2, 3]);
    expect(filterByEcosystem(list, "PYPI").map((b) => b.id)).toEqual([2]);
    expect(filterByEcosystem(list, "crates").map((b) => b.id)).toEqual([3]);
  });
});
