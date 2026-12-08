import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NATIVE_XLM_SAC } from "../config";
import { getBounty, listClaims } from "../lib/contract";
import type { Bounty, Claim } from "../lib/types";
import { BountyDetail } from "./BountyDetail";

vi.mock("../components/AdminReview", () => ({
  AdminReview: () => null,
  TxLink: ({ hash }: { hash: string }) => <span>{hash}</span>,
}));
vi.mock("../components/CreatorCancel", () => ({ CreatorCancel: () => null }));
vi.mock("../components/ScannerDetection", () => ({ ScannerDetection: () => null }));
vi.mock("../components/SubmitClaim", () => ({ SubmitClaim: () => null }));
vi.mock("../lib/useTokenInfo", () => ({ useTokenInfo: () => null }));

vi.mock("../lib/contract", () => ({
  getBounty: vi.fn(),
  listClaims: vi.fn(),
}));

const mockedGetBounty = vi.mocked(getBounty);
const mockedListClaims = vi.mocked(listClaims);

const sampleBounty: Bounty = {
  id: 7,
  creator: "GCFFP6RU6C3JOZBIUNZN2ELJAITUZ3HWEOUUCFXIAHE6M2GHVHZB4D6A",
  issueRef: "npm:lodash-typosquat",
  amount: 120_000_000n,
  token: NATIVE_XLM_SAC,
  status: "Open",
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 1,
  pendingClaims: 1,
};

const sampleClaims: Claim[] = [
  {
    id: 0,
    bountyId: 7,
    claimant: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
    status: "Pending",
    submittedAt: 1_700_001_000,
    proofRef: "https://example.com/proof/7",
  },
];

function renderDetail(path = "/bounty/7") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/bounty/:id" element={<BountyDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("BountyDetail states", () => {
  it("renders loading skeleton while fetching the bounty", () => {
    mockedGetBounty.mockReturnValue(new Promise(() => {}));
    const { container } = renderDetail();

    expect(container.querySelector(".detail-hero")).not.toBeNull();
    expect(container.querySelector(".sk-h1")).not.toBeNull();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("renders empty state when the bounty does not exist", async () => {
    mockedGetBounty.mockResolvedValue(null);
    renderDetail("/bounty/99");

    await waitFor(() => expect(screen.getByText(/99/)).toBeInTheDocument());
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("renders error state and retries when fetching fails", async () => {
    mockedGetBounty.mockRejectedValueOnce(new Error("Network failure"));
    renderDetail();

    expect(await screen.findByText(/Network failure/)).toBeInTheDocument();

    mockedGetBounty.mockResolvedValueOnce(sampleBounty);
    mockedListClaims.mockResolvedValueOnce(sampleClaims);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    expect(await screen.findByRole("heading", { level: 1, name: "lodash-typosquat" })).toBeInTheDocument();
    expect(mockedGetBounty).toHaveBeenCalledTimes(2);
  });

  it("renders bounty details, reward, and claims timeline when data loads", async () => {
    mockedGetBounty.mockResolvedValue(sampleBounty);
    mockedListClaims.mockResolvedValue(sampleClaims);
    renderDetail();

    expect(await screen.findByRole("heading", { level: 1, name: "lodash-typosquat" })).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("https://example.com/proof/7")).toBeInTheDocument();
    expect(mockedGetBounty).toHaveBeenCalledWith(7);
    expect(mockedListClaims).toHaveBeenCalledWith(sampleBounty);
  });
});
