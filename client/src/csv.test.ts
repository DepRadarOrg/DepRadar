import { describe, expect, it } from "vitest";
import { escapeCsvField, formatBountiesCsv, parseArgs, type BountyResult } from "./index";

describe("bounty CSV export", () => {
  it("parses --csv flag with defaults and combinations", () => {
    expect(parseArgs([], {}).csv).toBe(false);
    const parsed = parseArgs(["--all", "--csv"], {});
    expect(parsed.all).toBe(true);
    expect(parsed.csv).toBe(true);
  });

  it("escapes commas, quotes, newlines, bigints, and enum tuples per RFC 4180", () => {
    expect(escapeCsvField("plain-value")).toBe("plain-value");
    expect(escapeCsvField("owner/repo#1, urgent")).toBe('"owner/repo#1, urgent"');
    expect(escapeCsvField('fix "quoted" bug, asap')).toBe('"fix ""quoted"" bug, asap"');
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField(100000000n)).toBe("100000000");
    expect(escapeCsvField(["Open"])).toBe("Open");
    expect(escapeCsvField(null)).toBe("");
  });

  it("formats one CSV row per bounty and preserves text containing commas", () => {
    const results: BountyResult[] = [
      {
        bounty_id: 1,
        bounty: {
          creator: "GCREATOR1",
          issue_ref: "DepRadarOrg/DepRadar#1, critical, high-priority",
          amount: 500000000n,
          token: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
          status: ["Open"],
          created_at: 1700000000n,
          deadline: 1700604800n,
          claim_count: 2,
          pending_claims: 1,
        },
        claims: [],
        proof_ref: "ab".repeat(32),
      },
      {
        bounty_id: 2,
        bounty: null,
        claims: [],
      },
      {
        bounty_id: 3,
        bounty: {
          creator: "GCREATOR3",
          issue_ref: 'Fix "parser", edge case',
          amount: 25000000n,
          token: "CTOKEN3",
          status: "Released",
          created_at: 1700001000,
          deadline: 1700700000,
          claim_count: 1,
          pending_claims: 0,
        },
        claims: [],
      },
    ];

    const csv = formatBountiesCsv(results);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      "bounty_id,creator,issue_ref,amount,token,status,created_at,deadline,claim_count,pending_claims,proof_ref",
    );
    expect(lines[1]).toBe(
      `1,GCREATOR1,"DepRadarOrg/DepRadar#1, critical, high-priority",500000000,CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC,Open,1700000000,1700604800,2,1,${"ab".repeat(32)}`,
    );
    expect(lines[2]).toBe(
      '3,GCREATOR3,"Fix ""parser"", edge case",25000000,CTOKEN3,Released,1700001000,1700700000,1,0,',
    );
  });
});
