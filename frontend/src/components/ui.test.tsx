import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AddressLink, CopyLinkButton, ErrorState, StatusBadge } from "./ui";

/**
 * jsdom ships no clipboard implementation, so the copy tests stub one. Without
 * the stub the write is a silent no-op and a button that never touches the
 * clipboard would still pass.
 */
function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true, writable: true });
}

describe("StatusBadge", () => {
  it("renders the status with a status-specific class", () => {
    render(<StatusBadge status="Rejected" />);
    const badge = screen.getByText("Rejected");
    expect(badge).toHaveClass("badge", "badge-rejected");
  });
});

describe("ErrorState", () => {
  it("shows the error and calls onRetry", () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new Error("RPC timed out")} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("RPC timed out");
    screen.getByRole("button", { name: "Retry" }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("explains common RPC failures in plain language", () => {
    const { container } = render(<ErrorState error={new TypeError("Failed to fetch")} />);
    const alert = within(container).getByRole("alert");
    expect(alert).toHaveTextContent("Can't reach the Stellar network.");
    expect(alert).not.toHaveTextContent("Failed to fetch");
  });
});

describe("AddressLink", () => {
  const ADDRESS = "GCFFP6RU6C3JOZBIUNZN2ELJAITUZ3HWEOUUCFXIAHE6M2GHVHZB4D6A";

  it("renders no copy button by default", () => {
    render(<MemoryRouter><AddressLink address={ADDRESS} /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: "Copy address" })).toBeNull();
  });

  it("copies the full address with the copy option", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    render(<MemoryRouter><AddressLink address={ADDRESS} copy /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Copy address" }));
    expect(writeText).toHaveBeenCalledWith(ADDRESS);
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });
});

describe("CopyLinkButton", () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    stubClipboard(writeText);
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
    Reflect.deleteProperty(navigator, "clipboard");
  });

  function renderOnPage(path: string) {
    window.history.replaceState({}, "", path);
    render(<CopyLinkButton />);
  }

  function clickCopy() {
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
  }

  it("copies the browser URL of the page it is on", () => {
    renderOnPage("/bounties/7");
    clickCopy();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(window.location.href);
  });

  it("copies the URL the page is on now, not the one it mounted with", () => {
    renderOnPage("/bounties/7");
    window.history.replaceState({}, "", "/bounties/8?ref=share");
    clickCopy();

    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain("/bounties/8?ref=share");
    expect(copied).not.toContain("/bounties/7");
  });

  it("labels the button Copied after a successful write", async () => {
    renderOnPage("/bounties/7");
    clickCopy();
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("labels the button Copy failed when the write is rejected", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    renderOnPage("/bounties/7");
    clickCopy();
    expect(await screen.findByText("Copy failed")).toBeInTheDocument();
  });

  it("labels the button Copy failed when the browser has no clipboard", async () => {
    Reflect.deleteProperty(navigator, "clipboard");
    renderOnPage("/bounties/7");
    clickCopy();
    expect(await screen.findByText("Copy failed")).toBeInTheDocument();
  });
});
