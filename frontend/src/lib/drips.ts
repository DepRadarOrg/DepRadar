export interface DripsSplit {
  recipient: string;
  percent: number;
  kind: "address" | "project" | "dripList";
}

export interface DripsFunding {
  projectUrl: string;
  splits: DripsSplit[];
}

export const DRIPS_REPO_URL = "https://github.com/DepRadarOrg/DepRadar";
export const DRIPS_PROJECT_URL =
  import.meta.env.VITE_DRIPS_PROJECT_URL ??
  "https://www.drips.network/app/projects/github/DepRadarOrg/DepRadar";
export const DRIPS_API_URL =
  import.meta.env.VITE_DRIPS_API_URL ?? "https://drips-api.drips.network/graphql";

const WEIGHT_SCALE = 1_000_000;

interface RawSplit {
  __typename?: string;
  weight?: number;
  account?: { address?: string; accountId?: string };
  project?: { source?: { ownerName?: string; repoName?: string } };
  dripList?: { name?: string; account?: { accountId?: string } };
}

interface DripsGraphQlResponse {
  data?: {
    projectByUrl?: {
      chainData?: Array<{
        splits?: {
          maintainers?: RawSplit[];
          dependencies?: RawSplit[];
        };
      }>;
    } | null;
  };
}

function parseSplit(raw: RawSplit): DripsSplit | null {
  const weight = typeof raw.weight === "number" ? raw.weight : 0;
  if (weight <= 0) return null;
  const percent = Math.round((weight / WEIGHT_SCALE) * 10000) / 100;

  if (raw.project?.source?.ownerName && raw.project?.source?.repoName) {
    return {
      recipient: `${raw.project.source.ownerName}/${raw.project.source.repoName}`,
      percent,
      kind: "project",
    };
  }
  if (raw.dripList) {
    return {
      recipient: raw.dripList.name ?? raw.dripList.account?.accountId ?? "Drip List",
      percent,
      kind: "dripList",
    };
  }
  const addr = raw.account?.address ?? raw.account?.accountId;
  if (!addr) return null;
  return { recipient: addr, percent, kind: "address" };
}

const PROJECT_SPLITS_QUERY = `
  query ProjectSplits($url: String!) {
    projectByUrl(url: $url) {
      chainData {
        ... on ClaimedProjectData {
          splits {
            maintainers {
              __typename
              weight
              account { address accountId }
            }
            dependencies {
              __typename
              weight
              ... on AddressReceiver { account { address accountId } }
              ... on ProjectReceiver { project { source { ownerName repoName } } }
              ... on DripListReceiver { dripList { name account { accountId } } }
            }
          }
        }
      }
    }
  }
`;

export async function getDripsFunding(): Promise<DripsFunding> {
  const res = await fetch(DRIPS_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: PROJECT_SPLITS_QUERY,
      variables: { url: DRIPS_REPO_URL },
    }),
  });
  if (!res.ok) {
    throw new Error(`Drips API responded with HTTP ${res.status}`);
  }
  const payload = (await res.json()) as DripsGraphQlResponse;
  const chainEntries = payload.data?.projectByUrl?.chainData ?? [];
  const splits: DripsSplit[] = [];

  for (const entry of chainEntries) {
    const rawList = [
      ...(entry.splits?.maintainers ?? []),
      ...(entry.splits?.dependencies ?? []),
    ];
    for (const raw of rawList) {
      const parsed = parseSplit(raw);
      if (parsed) splits.push(parsed);
    }
  }

  splits.sort((a, b) => b.percent - a.percent);
  return { projectUrl: DRIPS_PROJECT_URL, splits };
}
