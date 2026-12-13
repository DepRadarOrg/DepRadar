import type { Bounty, BountyStatus } from "./types";

/**
 * Narrows a list to one status. A missing status means "no filter", which is
 * what the All chip passes: the function returns the same array rather than a
 * copy, so a caller can compare identity when nothing was filtered.
 */
export function filterByStatus(bounties: Bounty[], status?: BountyStatus): Bounty[] {
  if (status === undefined) return bounties;
  return bounties.filter((bounty) => bounty.status === status);
}
