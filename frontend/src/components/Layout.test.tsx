import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Layout } from "./Layout";

const isPausedMock = vi.fn<() => Promise<boolean>>();

vi.mock("../lib/contract", () => ({
  isPaused: () => isPausedMock(),
}));

vi.mock("../wallet/WalletButton", () => ({
  WalletButton: () => <button type="button">Wallet</button>,
}));

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<div>Board</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("Layout contract pause banner", () => {
  it("shows a warning banner when the contract is paused", async () => {
    isPausedMock.mockResolvedValueOnce(true);
    renderLayout();
    expect(await screen.findByRole("alert")).toHaveTextContent(/currently paused/i);
  });

  it("hides the warning banner when the contract is active", async () => {
    isPausedMock.mockResolvedValueOnce(false);
    renderLayout();
    await waitFor(() => expect(isPausedMock).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
