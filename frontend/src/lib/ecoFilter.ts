import { splitIssueRef } from "./format";
import type { Bounty } from "./types";

/** `https://github.com/…` is a link, not an ecosystem: the `https` before the colon is not a prefix. */
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;

/**
 * The ecosystem a bounty pays for, read from its `issue_ref` prefix:
 * `npm:expresss@1.0.0#typosquat:express` is `npm`. Free-form refs and URLs have
 * no prefix and yield null, so they never match a chip.
 */
export function ecosystemOf(bounty: Pick<Bounty, "issueRef">): string | null {
  const ref = bounty.issueRef.trim();
  if (URL_SCHEME.test(ref)) return null;
  return splitIssueRef(ref).ecosystem;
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
 * Narrows a list to one ecosystem. A missing ecosystem means "no filter", which
 * is what the All chip passes: the function returns the same array rather than a
 * copy, so a caller can compare identity when nothing was filtered.
 */
export function filterByEcosystem(bounties: Bounty[], eco?: string): Bounty[] {
  if (eco === undefined) return bounties;
  const wanted = eco.trim().toLowerCase();
  if (wanted === "") return bounties;
  return bounties.filter((bounty) => ecosystemOf(bounty) === wanted);
}
