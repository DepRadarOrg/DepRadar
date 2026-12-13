import { describe, expect, it } from "vitest";
import { csvCell, csvDocument, csvRow, parseArgs } from "./index";

describe("--csv", () => {
  it("is off unless asked for", () => {
    expect(parseArgs([], {}).csv).toBe(false);
    expect(parseArgs(["--csv"], {}).csv).toBe(true);
  });

  it("leaves plain text unquoted", () => {
    expect(csvCell("open")).toBe("open");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(null)).toBe("");
  });

  it("quotes commas, quotes and newlines, doubling inner quotes", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("writes a header plus one row per bounty", () => {
    const doc = csvDocument([
      {
        bounty_id: 1,
        bounty: { status: "Open", amount: 100, token: "XLM", creator: "GABC", issue_ref: "repo#1, fixed", deadline: 99 },
        claims: [],
      } as never,
      {
        bounty_id: 2,
        bounty: null,
        claims: [],
        proof_ref: "ab".repeat(32),
      } as never,
    ]);
    const rows = doc.split("\n");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toBe("bounty_id,status,amount,token,creator,issue_ref,deadline,claims,proof_ref");
    expect(rows[1]).toContain('"repo#1, fixed"');
    // A missing bounty yields empty cells, not the string "undefined".
    expect(rows[2].startsWith("2,,,,,,,0,")).toBe(true);
    expect(doc).not.toContain("undefined");
  });

  it("joins cells with commas", () => {
    expect(csvRow([1, "a", null])).toBe("1,a,");
  });
});
