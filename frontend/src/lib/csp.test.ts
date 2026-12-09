import { describe, expect, it } from "vitest";
import indexHtml from "../../index.html?raw";
import {
  buildCspPolicy,
  DEFAULT_MAINNET_RPC_ORIGIN,
  DEFAULT_TESTNET_RPC_ORIGIN,
  resolveCspConnectOrigins,
} from "./csp";

describe("Content Security Policy", () => {
  it("defaults connect-src to the Stellar testnet RPC origin", () => {
    expect(resolveCspConnectOrigins({})).toEqual([DEFAULT_TESTNET_RPC_ORIGIN]);
    const policy = buildCspPolicy({});
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(policy).toContain(`connect-src 'self' ${DEFAULT_TESTNET_RPC_ORIGIN}`);
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).not.toContain("frame-ancestors");
  });

  it("uses custom VITE_RPC_URL origin and strips paths/queries", () => {
    const origins = resolveCspConnectOrigins({
      VITE_RPC_URL: "https://rpc.example.org/soroban/v1?key=abc",
    });
    expect(origins).toEqual(["https://rpc.example.org"]);
  });

  it("includes mainnet RPC origin when mainnet is configured", () => {
    const origins = resolveCspConnectOrigins({
      VITE_MAINNET_CONTRACT_ID: "CMAINNET123",
    });
    expect(origins).toEqual([DEFAULT_TESTNET_RPC_ORIGIN, DEFAULT_MAINNET_RPC_ORIGIN]);
  });

  it("declares the CSP meta tag in frontend/index.html with wasm-unsafe-eval and connect-src placeholder", () => {
    expect(indexHtml).toContain('http-equiv="Content-Security-Policy"');
    expect(indexHtml).toContain("'wasm-unsafe-eval'");
    expect(indexHtml).toContain("%CSP_CONNECT_SRC%");
  });
});
