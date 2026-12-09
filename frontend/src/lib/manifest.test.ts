import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const PUBLIC_DIR = resolve(__dirname, "../../public");
const INDEX_HTML_PATH = resolve(__dirname, "../../index.html");

interface WebAppIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface WebAppManifest {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: WebAppIcon[];
}

describe("PWA web app manifest and icons (#413)", () => {
  const manifest = JSON.parse(
    readFileSync(resolve(PUBLIC_DIR, "manifest.webmanifest"), "utf8"),
  ) as WebAppManifest;

  it("includes required Lighthouse installable manifest fields", () => {
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBe("/");
    expect(["standalone", "fullscreen", "minimal-ui"]).toContain(manifest.display);
    expect(manifest.background_color).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(manifest.theme_color).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it("declares 192x192 and 512x512 PNG icons that exist with valid PNG headers", () => {
    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");

    for (const icon of manifest.icons) {
      const filePath = resolve(PUBLIC_DIR, icon.src.replace(/^\//, ""));
      const bytes = readFileSync(filePath);
      expect(bytes.byteLength).toBeGreaterThan(0);
      if (icon.type === "image/png") {
        expect(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
      }
    }
  });

  it("links the manifest and apple-touch-icon in index.html", () => {
    const html = readFileSync(INDEX_HTML_PATH, "utf8");
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('href="/icon-192.png"');
  });
});
