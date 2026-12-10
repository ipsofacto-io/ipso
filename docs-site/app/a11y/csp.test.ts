import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { applySecurityHeaders, contentSecurityPolicy } from "../security";

const root = process.cwd();

function files(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.endsWith(".test.ts") || entry.endsWith(".test.tsx")) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else if (/\.(tsx?|css)$/.test(entry)) out.push(full);
  }
  return out;
}

describe("content security policy", () => {
  it("matches the documented policy", () => {
    const nonce = "abcdefghijklmnopqrstuvwx";
    expect(contentSecurityPolicy(nonce)).toBe(
      `default-src 'none'; script-src 'self' 'nonce-${nonce}'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
    );
    expect(contentSecurityPolicy(nonce)).not.toContain("unsafe-inline");
    expect(contentSecurityPolicy(nonce)).not.toContain("wasm-unsafe-eval");
    expect(contentSecurityPolicy(nonce, { development: true })).toContain("style-src 'self' 'unsafe-inline'");
    expect(contentSecurityPolicy(nonce, { development: true })).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(() => contentSecurityPolicy("not a nonce")).toThrow(/script nonce/);
    const response = applySecurityHeaders(new Response("ok", { headers: { "content-type": "text/html" } }), nonce);
    expect(response.headers.get("Vary")).toBe("Accept");
    expect(response.headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("has no inline style and no third-party origin in the shipped source", () => {
    const hits = files(join(root, "app")).concat(files(join(root, "workers"))).flatMap((file) => {
      const source = readFileSync(file, "utf8");
      const problems: string[] = [];
      if (source.includes("style=") || source.includes("style={{")) problems.push("inline style");
      if (/fonts\.googleapis|unpkg\.com|jsdelivr|cdnjs/.test(source)) problems.push("external origin");
      return problems.map((problem) => `${file}: ${problem}`);
    });
    expect(hits).toEqual([]);
  });

  it("does not ship the Google Fonts stylesheet", () => {
    expect(() => readFileSync(join(root, "app/brand/styles/fonts.css"), "utf8")).toThrow();
  });
});
