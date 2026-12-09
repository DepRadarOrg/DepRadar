import type { Bounty } from "./types";

const KNOWN_PREFIXES = ["npm", "pypi", "crates", "cargo", "go", "rubygems", "maven", "nuget"];

/** Returns a normalised ecosystem identifier (e.g. "npm", "pypi", "crates") if present on the bounty. */
export function resolveBountyEcosystem(bounty: Pick<Bounty, "ecosystem" | "issueRef">): string | null {
  const explicit = bounty.ecosystem?.trim().toLowerCase();
  if (explicit) return explicit;
  const match = /^([a-z0-9_-]+):/i.exec(bounty.issueRef.trim());
  if (!match) return null;
  const prefix = match[1].toLowerCase();
  return KNOWN_PREFIXES.includes(prefix) ? prefix : null;
}

/** Collects sorted distinct ecosystems across the given bounties. */
export function availableEcosystems(bounties: readonly Bounty[]): string[] {
  const seen = new Set<string>();
  for (const b of bounties) {
    const eco = resolveBountyEcosystem(b);
    if (eco) seen.add(eco);
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

/** Filters bounties by ecosystem (case-insensitive). Empty/"all" returns all bounties unchanged. */
export function filterByEcosystem(bounties: readonly Bounty[], ecosystem: string | null | undefined): Bounty[] {
  const target = ecosystem?.trim().toLowerCase();
  if (!target || target === "all") return [...bounties];
  return bounties.filter((b) => resolveBountyEcosystem(b) === target);
}
