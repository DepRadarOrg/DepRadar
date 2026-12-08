import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { About } from "./About";
import { DRIPS_PROJECT_URL, fetchDripsFunding } from "../lib/drips";

vi.mock("../lib/contract", () => ({
  getAdmin: vi.fn(async () => "GADMIN123"),
  getPendingAdmin: vi.fn(async () => null),
  CONTRACT_ID: "CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ",
  NETWORK: "testnet",
}));

vi.mock("../lib/drips", () => ({
  DRIPS_PROJECT_URL: "https://www.drips.network/app/projects/github/DepRadarOrg/DepRadar",
  fetchDripsFunding: vi.fn(),
}));

const mockedFetchDripsFunding = vi.mocked(fetchDripsFunding);

describe("About page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the Drips project link and mocked funding splits", async () => {
    mockedFetchDripsFunding.mockResolvedValue({
      projectUrl: DRIPS_PROJECT_URL,
      splits: [
        { recipient: "0xMaintainer", category: "maintainers", percentage: 60 },
        { recipient: "stellar/rs-soroban-sdk", category: "dependencies", percentage: 40 },
      ],
    });

    render(<About />);

    const link = await screen.findByTestId("drips-project-link");
    expect(link).toHaveAttribute("href", DRIPS_PROJECT_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");

    const splitsList = await screen.findByTestId("drips-splits");
    expect(within(splitsList).getByText("0xMaintainer")).toBeInTheDocument();
    expect(within(splitsList).getByText(/60%/)).toBeInTheDocument();
    expect(within(splitsList).getByText("stellar/rs-soroban-sdk")).toBeInTheDocument();
    expect(within(splitsList).getByText(/40%/)).toBeInTheDocument();
  });

  it("shows an empty state when no splits are published", async () => {
    mockedFetchDripsFunding.mockResolvedValue({
      projectUrl: DRIPS_PROJECT_URL,
      splits: [],
    });

    render(<About />);

    expect(await screen.findByTestId("drips-splits-empty")).toBeInTheDocument();
    expect(screen.getByTestId("drips-project-link")).toHaveAttribute("href", DRIPS_PROJECT_URL);
  });

  it("renders a graceful fallback when the Drips API fails", async () => {
    mockedFetchDripsFunding.mockRejectedValue(new Error("network timeout"));

    render(<About />);

    expect(await screen.findByTestId("drips-splits-fallback")).toBeInTheDocument();
    expect(screen.getByTestId("drips-project-link")).toHaveAttribute("href", DRIPS_PROJECT_URL);
  });

  it("displays contract metadata alongside the funding section", async () => {
    mockedFetchDripsFunding.mockResolvedValue({
      projectUrl: DRIPS_PROJECT_URL,
      splits: [],
    });

    render(<About />);

    expect(screen.getByTestId("contract-id")).toHaveTextContent(
      "CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ",
    );
    expect(screen.getByTestId("network")).toHaveTextContent("testnet");
    expect(await screen.findByTestId("current-admin")).toHaveTextContent("GADMIN123");
  });
});
