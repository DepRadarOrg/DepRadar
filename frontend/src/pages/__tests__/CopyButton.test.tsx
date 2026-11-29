import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CopyButton } from "../../../components/ui";

describe("CopyButton", () => {
  const testValue = "https://example.com/bounty/123";

  beforeAll(() => {
    // Mock the clipboard API
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });
  });

  it("copies the provided value to clipboard and shows feedback", async () => {
    render(<CopyButton value={testValue} label="Copy bounty link" />);

    const button = screen.getByRole("button", { name: /Copy bounty link/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent("Copy");

    await userEvent.click(button);

    // Verify clipboard.writeText was called with the correct value
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(testValue);

    // After click, the button should show "Copied"
    await waitFor(() => expect(button).toHaveTextContent("Copied"));
  });
});