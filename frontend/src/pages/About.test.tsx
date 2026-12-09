import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../i18n";
import type { TokenMinimum } from "../lib/contract";
import { About } from "./About";

const mockGetAdmin = vi.fn<() => Promise<string>>();
const mockGetPendingAdmin = vi.fn<() => Promise<string | null>>();
const mockListAllowedTokenMinimums = vi.fn<() => Promise<TokenMinimum[]>>();

vi.mock("../lib/contract", () => ({
  CONTRACT_ID: "CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ",
  NETWORK: "testnet",
  getAdmin: () => mockGetAdmin(),
  getPendingAdmin: () => mockGetPendingAdmin(),
  listAllowedTokenMinimums: () => mockListAllowedTokenMinimums(),
}));

describe("About page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAdmin.mockResolvedValue("GADMIN123");
    mockGetPendingAdmin.mockResolvedValue(null);
  });

  it("renders per-token minimum bounty amounts for allowed tokens", async () => {
    mockListAllowedTokenMinimums.mockResolvedValue([
      { token: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC", symbol: "XLM", decimals: 7, minAmount: 50_000_000n },
      { token: "CUSDC1234567890", symbol: "USDC", decimals: 7, minAmount: 100_000_000n },
      { token: "CZERO1234567890", symbol: "TEST", decimals: 7, minAmount: 0n },
    ]);

    render(<About />);

    expect(await screen.findByTestId("token-minimums")).toBeInTheDocument();
    expect(screen.getByText("5 XLM")).toBeInTheDocument();
    expect(screen.getByText("10 USDC")).toBeInTheDocument();
    expect(screen.getByText("No minimum")).toBeInTheDocument();
  });

  it("renders empty state when no allowed tokens are returned", async () => {
    mockListAllowedTokenMinimums.mockResolvedValue([]);

    render(<About />);

    expect(await screen.findByTestId("no-allowed-tokens")).toBeInTheDocument();
  });

  it("renders error alert when minimum amount read fails", async () => {
    mockListAllowedTokenMinimums.mockRejectedValue(new Error("RPC timeout"));

    render(<About />);

    expect(await screen.findByRole("alert")).toHaveTextContent("RPC timeout");
  });
});
