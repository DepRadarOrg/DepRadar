/**
 * Drips funding metadata and optional live splits lookup for DepRadar.
 *
 * The Drips project page link is always available; current splits are fetched
 * opportunistically from the public Drips GraphQL API with graceful fallback
 * when offline or rate-limited.
 */

export const DRIPS_PROJECT_URL: string =
  import.meta.env.VITE_DRIPS_PROJECT_URL ??
  "https://www.drips.network/app/projects/github/DepRadarOrg/DepRadar";

const DRIPS_REPO_URL =
  import.meta.env.VITE_DRIPS_REPO_URL ??
  "https://github.com/DepRadarOrg/DepRadar";

const DRIPS_API_URL: string =
  import.meta.env.VITE_DRIPS_API_URL ??
  "https://drips-api.drips.network/graphql";

const TOTAL_SPLIT_WEIGHT = 1_000_000;

export interface DripsSplit {
  recipient: string;
  category: "maintainers" | "dependencies";
  /** Percentage of total splits, 0–100 rounded to 2 decimals. */
  percentage: number;
}

export interface DripsFundingInfo {
  projectUrl: string;
  splits: DripsSplit[];
}

interface RawReceiver {
  weight?: number;
  account?: { address?: string };
  project?: {
    source?: { ownerName?: string; repoName?: string };
  };
}

interface DripsGraphQLResponse {
  data?: {
    projectByUrl?: {
      chainData?: Array<{
        splits?: {
          maintainers?: RawReceiver[];
          dependencies?: RawReceiver[];
        };
      }>;
    } | null;
  };
  errors?: Array<{ message?: string }>;
}

const PROJECT_SPLITS_QUERY = `
  query ProjectSplits($url: String!) {
    projectByUrl(url: $url) {
      chainData {
        ... on ClaimedProjectData {
          splits {
            maintainers {
              weight
              account { address }
            }
            dependencies {
              weight
              project {
                source { ownerName repoName }
              }
            }
          }
        }
      }
    }
  }
`;

function formatRecipient(receiver: RawReceiver): string {
  const source = receiver.project?.source;
  if (source?.ownerName && source?.repoName) {
    return `${source.ownerName}/${source.repoName}`;
  }
  if (receiver.account?.address) {
    return receiver.account.address;
  }
  return "Unknown recipient";
}

function toPercentage(weight: number | undefined): number {
  if (typeof weight !== "number" || !Number.isFinite(weight) || weight <= 0) {
    return 0;
  }
  return Math.round((weight / TOTAL_SPLIT_WEIGHT) * 10_000) / 100;
}

export async function fetchDripsFunding(
  fetchImpl: typeof fetch = fetch,
): Promise<DripsFundingInfo> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);

  try {
    const response = await fetchImpl(DRIPS_API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: PROJECT_SPLITS_QUERY,
        variables: { url: DRIPS_REPO_URL },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Drips API responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as DripsGraphQLResponse;
    if (payload.errors && payload.errors.length > 0) {
      throw new Error(payload.errors[0]?.message ?? "Drips API error");
    }

    const chainEntry = payload.data?.projectByUrl?.chainData?.find(
      (entry) => entry.splits !== undefined,
    );

    const splits: DripsSplit[] = [];
    for (const item of chainEntry?.splits?.maintainers ?? []) {
      const percentage = toPercentage(item.weight);
      if (percentage > 0) {
        splits.push({
          recipient: formatRecipient(item),
          category: "maintainers",
          percentage,
        });
      }
    }
    for (const item of chainEntry?.splits?.dependencies ?? []) {
      const percentage = toPercentage(item.weight);
      if (percentage > 0) {
        splits.push({
          recipient: formatRecipient(item),
          category: "dependencies",
          percentage,
        });
      }
    }

    return {
      projectUrl: DRIPS_PROJECT_URL,
      splits,
    };
  } finally {
    clearTimeout(timeout);
  }
}
