import { describe, expect, it } from "vitest";
import { explorerFor } from "./config";

describe("explorerFor", () => {
  it("builds testnet Stellar Expert URLs for contract, account, and tx", () => {
    const exp = explorerFor("testnet");
    expect(exp.contract("CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ")).toBe(
      "https://stellar.expert/explorer/testnet/contract/CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ",
    );
    expect(exp.account("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF")).toBe(
      "https://stellar.expert/explorer/testnet/account/GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
    );
    expect(exp.tx("abc123")).toBe("https://stellar.expert/explorer/testnet/tx/abc123");
  });

  it("builds public (mainnet) Stellar Expert URLs for contract, account, and tx", () => {
    const exp = explorerFor("public");
    expect(exp.contract("CMAINNETCONTRACT")).toBe(
      "https://stellar.expert/explorer/public/contract/CMAINNETCONTRACT",
    );
    expect(exp.account("GMAINNETACCOUNT")).toBe(
      "https://stellar.expert/explorer/public/account/GMAINNETACCOUNT",
    );
    expect(exp.tx("deadbeef")).toBe("https://stellar.expert/explorer/public/tx/deadbeef");
  });
});
