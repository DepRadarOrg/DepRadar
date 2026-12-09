/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { resolveCspConnectOrigins, type CspEnv } from "./src/lib/csp.ts";

/**
 * Fills `%SITE_URL%` in index.html with `VITE_SITE_URL` (with a trailing
 * slash), so social-preview tags get the absolute image URL crawlers need.
 * Unset, the tags fall back to a path relative to the page.
 */
function siteUrl(url: string | undefined): Plugin {
  const prefix = url ? url.replace(/\/*$/, "/") : "";
  return {
    name: "site-url",
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", prefix),
  };
}


/**
 * Fills `%CSP_CONNECT_SRC%` in index.html with the configured Soroban RPC
 * origin(s) so the built site enforces a strict CSP without blocking RPC calls
 * or the typosquat WASM module.
 */
function contentSecurityPolicy(env: CspEnv): Plugin {
  const connectOrigins = resolveCspConnectOrigins(env).join(" ");
  return {
    name: "content-security-policy",
    transformIndexHtml: (html) => html.replaceAll("%CSP_CONNECT_SRC%", connectOrigins),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
  plugins: [react(), siteUrl(env.VITE_SITE_URL), contentSecurityPolicy(env)],
  // Relative asset paths so the build can be served from any sub-path.
  base: "./",
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    pool: "threads",
  },
  };
});
