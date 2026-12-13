import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyLinkButton } from "./BountyDetail";

/**
 * The clipboard has to be mocked: jsdom ships no implementation, and a test that
 * silently skips the write would pass even if the button did nothing.
 */
describe("CopyLinkButton", () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes the current page URL to the clipboard", async () => {
    render(<CopyLinkButton />);
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it("confirms the copy in the button text", async () => {
    render(<CopyLinkButton />);
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("Copied"));
  });

  it("degrades to a failure label when the clipboard rejects", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    render(<CopyLinkButton />);
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("Copy failed"));
  });

  it("degrades when the clipboard API is missing entirely", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    render(<CopyLinkButton />);
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("Copy failed"));
  });
});

/**
 * CopyLinkButton reads window.location.href, not the router's location: it copies
 * whatever URL the browser is on. MemoryRouter cannot move window.location, so
 * these tests mount the button inside the route and move jsdom's URL with
 * history.replaceState. That is as close to "the URL of this page" as a jsdom
 * test gets — the route object never reaches the component.
 */
describe("CopyLinkButton page URL", () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  function renderOnBountyPage(path: string) {
    window.history.replaceState({}, "", path);
    return render(
      <MemoryRouter initialEntries={[path]}>
        <CopyLinkButton />
      </MemoryRouter>,
    );
  }

  it("copies the bounty page URL it is rendered on", async () => {
    renderOnBountyPage("/bounties/7");
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain("/bounties/7");
    expect(copied).toBe(window.location.href);
  });

  it("follows the URL instead of a hardcoded string", async () => {
    renderOnBountyPage("/bounties/7");
    window.history.replaceState({}, "", "/bounties/8?ref=share");
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain("/bounties/8?ref=share");
    expect(copied).not.toContain("/bounties/7");
  });
});
