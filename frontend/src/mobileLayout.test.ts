import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("mobile responsive layout CSS", () => {
  it("defines <=640px responsive rules with 44px minimum touch targets and single-column grid", () => {
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("min-height: 44px;");
    expect(css).toContain("grid-template-columns: 1fr;");
  });
});
