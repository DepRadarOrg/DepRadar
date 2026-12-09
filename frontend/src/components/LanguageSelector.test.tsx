import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import i18n from "../i18n";
import { LANGUAGE_STORAGE_KEY, LanguageSelector } from "./LanguageSelector";

describe("LanguageSelector", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders configured languages and persists selection to localStorage", () => {
    render(<LanguageSelector />);
    const select = screen.getByRole("combobox", { name: "Select language" });
    expect(select).toHaveValue(i18n.resolvedLanguage || "en");

    fireEvent.change(select, { target: { value: "en" } });
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
  });
});
