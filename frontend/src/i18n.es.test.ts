import { describe, expect, it } from "vitest";
import i18n from "./i18n";

describe("Spanish (es) locale", () => {
  it("loads Spanish translations for core navigation, hero, board, and filters", async () => {
    await i18n.changeLanguage("es");
    expect(i18n.t("nav.about")).toBe("Acerca de");
    expect(i18n.t("board.title")).toBe("Recompensas");
    expect(i18n.t("filters.open")).toBe("Abiertas");
    expect(i18n.t("wallet.connect")).toBe("Conectar billetera");
    await i18n.changeLanguage("en");
  });
});
