import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { NotFound } from "./NotFound";

function renderRoute(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<div>Bounty Board Home</div>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("NotFound page", () => {
  it("renders a styled 404 page with a link back to the board for unknown routes", () => {
    renderRoute("/definitely-not-a-real-route");

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    const backLink = screen.getByRole("link", { name: /Back to all bounties/i });
    expect(backLink).toHaveAttribute("href", "/");
  });

  it("navigates back to the board when the return link is clicked", () => {
    renderRoute("/unknown/nested/path");

    fireEvent.click(screen.getByRole("link", { name: /Back to all bounties/i }));
    expect(screen.getByText("Bounty Board Home")).toBeInTheDocument();
  });
});
