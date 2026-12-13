import { splitIssueRef } from "./format";
import type { Bounty } from "./types";

/**
 * `?eco=` is absent or blank when no ecosystem is selected, and both mean "All".
 * Normalising here keeps the page and the filter from deciding that separately.
 */
export function parseEcosystemParam(raw: string | null): string | undefined {
  const eco = raw?.trim().toLowerCase() ?? "";
  return eco === "" ? undefined : eco;
}

/**
 * The ecosystem a bounty pays for, read from its `issue_ref` prefix — the same
 * prefix the card badge shows, so the chip and the badge cannot disagree.
 * Free-form refs and URLs have no prefix and yield null, so they never match a
 * chip.
 */
export function ecosystemOf(bounty: Pick<Bounty, "issueRef">): string | null {
  return splitIssueRef(bounty.issueRef.trim()).ecosystem;
}

/**
 * Every ecosystem present in `bounties`, deduplicated and sorted, which is the
 * order the chips are rendered in. Free-form refs contribute nothing.
 */
export function ecosystemsOf(bounties: Bounty[]): string[] {
  const found = new Set<string>();
  for (const bounty of bounties) {
    const eco = ecosystemOf(bounty);
    if (eco !== null) found.add(eco);
  }
  return [...found].sort();
}

/**
 * Narrows a list to one ecosystem. No ecosystem (or a blank one) means "no
 * filter", which is what the All chip passes: the function returns the same
 * array rather than a copy, so a caller can compare identity when nothing was
 * filtered.
 */
export function filterByEcosystem(bounties: Bounty[], eco?: string): Bounty[] {
  const wanted = parseEcosystemParam(eco ?? null);
  if (wanted === undefined) return bounties;
  return bounties.filter((bounty) => ecosystemOf(bounty) === wanted);
}
