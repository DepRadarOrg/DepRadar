import type { Bounty, BountyStatus } from "./types";

export interface StatusFilterOption {
  key: string;
  label: string;
  status?: BountyStatus;
}

export const STATUS_FILTERS: readonly StatusFilterOption[] = [
  { key: "all", label: "filters.all" },
  { key: "open", label: "filters.open", status: "Open" },
  { key: "paid", label: "filters.paid", status: "Released" },
  { key: "refunded", label: "filters.refunded", status: "Cancelled" },
];

const ALIASES: Record<string, string> = {
  released: "paid",
  cancelled: "refunded",
  canceled: "refunded",
};

/** Resolves a `?status=` query parameter (including canonical status aliases) to a filter option. */
export function resolveStatusFilter(param: string | null | undefined): StatusFilterOption {
  const normalized = param?.trim().toLowerCase() ?? "";
  const key = ALIASES[normalized] ?? normalized;
  return STATUS_FILTERS.find((f) => f.key === key) ?? STATUS_FILTERS[0];
}

/** Filters bounties by the selected status option, returning a shallow copy when "all" is active. */
export function filterByStatus(bounties: readonly Bounty[], filter: StatusFilterOption): Bounty[] {
  if (!filter.status) return [...bounties];
  return bounties.filter((b) => b.status === filter.status);
}
