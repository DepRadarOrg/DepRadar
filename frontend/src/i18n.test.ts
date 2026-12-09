import { describe, expect, it } from "vitest";
import i18n from "./i18n";

describe("i18n keys", () => {
  it("defines hero stats and network switcher translations", () => {
    const keys = [
      "hero.stats.paidXlm",
      "hero.stats.lockedXlm",
      "hero.stats.funded",
      "hero.stats.claims",
      "network.label",
      "network.saveFailed",
    ];
    for (const key of keys) {
      const value = i18n.t(key);
      expect(value).not.toBe(key);
      expect(value.trim().length).toBeGreaterThan(0);
    }
  });
});
