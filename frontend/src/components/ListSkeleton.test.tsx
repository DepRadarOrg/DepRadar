import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListSkeleton } from "./ui";

describe("ListSkeleton", () => {
  it("renders accessible loading skeleton rows bounded between 1 and 12", () => {
    render(<ListSkeleton rows={5} />);
    const container = screen.getByRole("status", { name: "Loading content" });
    expect(container).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll(".skeleton-row")).toHaveLength(5);
  });

  it("clamps invalid row counts safely", () => {
    const { container } = render(<ListSkeleton rows={0} />);
    expect(container.querySelectorAll(".skeleton-row")).toHaveLength(1);
  });
});
