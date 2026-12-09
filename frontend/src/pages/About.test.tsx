import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../i18n";
import { About } from "./About";
import { DRIPS_PROJECT_URL, getDripsFunding } from "../lib/drips";

vi.mock("../lib/contract", () => ({
  CONTRACT_ID: "CDTESTCONTRACTID",
  NETWORK: "TESTNET",
  getAdmin: vi.fn(async () => "GADMINADDRESS"),
  getPendingAdmin: vi.fn(async () => null),
}));

vi.mock("../lib/drips", () => ({
  DRIPS_PROJECT_URL: "https://www.drips.network/app/projects/github/DepRadarOrg/DepRadar",
  getDripsFunding: vi.fn(),
}));

const mockedGetDripsFunding = vi.mocked(getDripsFunding);

describe("About page Drips funding section", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("links the Drips project page and renders mocked funding splits", async () => {
    mockedGetDripsFunding.mockResolvedValueOnce({
      projectUrl: DRIPS_PROJECT_URL,
      splits: [
        { recipient: "GMAINTAINER1", percent: 60, kind: "address" },
        { recipient: "DepRadarOrg/typosquat-rules", percent: 40, kind: "project" },
      ],
    });

    render(<About />);

    const link = screen.getByTestId("drips-project-link");
    expect(link).toHaveAttribute("href", DRIPS_PROJECT_URL);

    const list = await screen.findByTestId("drips-splits-list");
    expect(within(list).getByText("GMAINTAINER1")).toBeInTheDocument();
    expect(within(list).getByText("60%")).toBeInTheDocument();
    expect(within(list).getByText("DepRadarOrg/typosquat-rules")).toBeInTheDocument();
    expect(within(list).getByText("40%")).toBeInTheDocument();
  });

  it("shows empty state while keeping the Drips project link when no splits exist", async () => {
    mockedGetDripsFunding.mockResolvedValueOnce({
      projectUrl: DRIPS_PROJECT_URL,
      splits: [],
    });

    render(<About />);

    expect(screen.getByTestId("drips-project-link")).toHaveAttribute("href", DRIPS_PROJECT_URL);
    expect(await screen.findByTestId("drips-splits-empty")).toBeInTheDocument();
  });

  it("falls back gracefully when the Drips API is unavailable", async () => {
    mockedGetDripsFunding.mockRejectedValueOnce(new Error("network down"));

    render(<About />);

    expect(screen.getByTestId("drips-project-link")).toHaveAttribute("href", DRIPS_PROJECT_URL);
    expect(await screen.findByTestId("drips-splits-error")).toBeInTheDocument();
  });
});
