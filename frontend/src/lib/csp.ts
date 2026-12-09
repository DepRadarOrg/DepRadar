export const DEFAULT_TESTNET_RPC_ORIGIN = "https://soroban-testnet.stellar.org";
export const DEFAULT_MAINNET_RPC_ORIGIN = "https://mainnet.sorobanrpc.com";

export interface CspEnv {
  VITE_RPC_URL?: string;
  VITE_MAINNET_RPC_URL?: string;
  VITE_MAINNET_CONTRACT_ID?: string;
}

function toOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the space-separated list of allowed RPC origins for CSP `connect-src`.
 * Always includes the configured testnet RPC origin (defaulting to Stellar testnet),
 * and adds the mainnet RPC origin when mainnet is configured.
 */
export function resolveCspConnectOrigins(env: CspEnv = {}): string[] {
  const origins = new Set<string>();
  origins.add(toOrigin(env.VITE_RPC_URL) ?? DEFAULT_TESTNET_RPC_ORIGIN);

  if (env.VITE_MAINNET_RPC_URL || env.VITE_MAINNET_CONTRACT_ID) {
    origins.add(toOrigin(env.VITE_MAINNET_RPC_URL) ?? DEFAULT_MAINNET_RPC_ORIGIN);
  }

  return Array.from(origins);
}

/**
 * Builds the strict Content-Security-Policy string for the built dashboard.
 * Allows `'self'`, `'wasm-unsafe-eval'` for the typosquat WASM module, inline
 * styles used by React components, and `connect-src` restricted to `'self'`
 * plus the configured Soroban RPC origin(s).
 */
export function buildCspPolicy(env: CspEnv = {}): string {
  const connectSources = ["'self'", ...resolveCspConnectOrigins(env)].join(" ");
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
