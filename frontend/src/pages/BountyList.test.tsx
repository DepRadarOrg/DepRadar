import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BountyList } from "./BountyList";
import { listBountiesPage } from "../lib/contract";
import type { Bounty } from "../lib/types";
import { NATIVE_XLM_SAC } from "../config";

vi.mock("../components/Radar", () => ({ Radar: () => null }));
vi.mock("../components/Activity", () => ({ Activity: () => null }));

const bounty = (id: number, issueRef: string): Bounty => ({
  id,
  creator: "GCREATOR",
  issueRef,
  amount: 50_000_000n,
  token: NATIVE_XLM_SAC,
  status: "Open",
  createdAt: 1_700_000_000,
  deadline: 1_900_000_000,
  claimCount: 0,
  pendingClaims: 0,
});

const fixtures = [bounty(1, "npm:lodash typosquat"), bounty(2, "npm:express typosquat")];

vi.mock("../lib/contract", () => ({
  listBountiesPage: vi.fn(),
}));

const mockedListBountiesPage = vi.mocked(listBountiesPage);

function renderList() {
  return render(
    <MemoryRouter>
      <BountyList />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListBountiesPage.mockResolvedValue({ bounties: fixtures, nextBeforeId: null });
});

describe("BountyList states", () => {
  it("renders loading skeletons while bounties are loading", () => {
    mockedListBountiesPage.mockReturnValue(new Promise(() => {}));
    const { container } = renderList();

    expect(container.querySelectorAll(".grid > *").length).toBe(3);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders empty state when no bounties exist", async () => {
    mockedListBountiesPage.mockResolvedValue({ bounties: [], nextBeforeId: null });
    const { container } = renderList();

    await waitFor(() => expect(container.querySelector(".empty-cta")).not.toBeNull());
    expect(screen.queryByText(/lodash/)).toBeNull();
  });

  it("renders error state and retries when loading fails", async () => {
    mockedListBountiesPage.mockRejectedValueOnce(new Error("RPC unavailable"));
    renderList();

    expect(await screen.findByText(/RPC unavailable/)).toBeInTheDocument();

    mockedListBountiesPage.mockResolvedValueOnce({ bounties: fixtures, nextBeforeId: null });
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    expect(await screen.findAllByText(/lodash/)).not.toHaveLength(0);
    expect(mockedListBountiesPage).toHaveBeenCalledTimes(2);
  });

  it("renders bounty cards and hero stats when data loads", async () => {
    renderList();

    expect((await screen.findAllByText(/lodash/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/express/).length).toBeGreaterThan(0);
    expect(screen.getByText("Bounties funded").previousElementSibling).toHaveTextContent("2");
  });
});

describe("BountyList search", () => {
  it("keeps only bounties whose issueRef matches the query", async () => {
    renderList();
    await screen.findAllByText(/express/);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "LODASH" } });

    await waitFor(() => expect(screen.queryByText(/express/)).toBeNull());
    expect(screen.getAllByText(/lodash/).length).toBeGreaterThan(0);
  });

  it("shows 'No matches' when nothing matches", async () => {
    renderList();
    await screen.findAllByText(/express/);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz-no-such-package" } });

    expect(await screen.findByText("No matches")).toBeInTheDocument();
  });

  it("clears the query and restores the full list", async () => {
    renderList();
    await screen.findAllByText(/express/);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz-no-such-package" } });
    await screen.findByText("No matches");

    fireEvent.click(screen.getAllByRole("button", { name: "Clear search" })[0]);

    expect(screen.getByRole("searchbox")).toHaveValue("");
    await waitFor(() => expect(screen.getAllByText(/express/).length).toBeGreaterThan(0));
    expect(screen.queryByText("No matches")).toBeNull();
  });
});
