import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();
const tokens = readFileSync(join(root, "app/brand/styles/tokens.css"), "utf8");
const docs = readFileSync(join(root, "app/styles/docs.css"), "utf8");

function block(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(selector);
  if (start < 0) throw new Error(`missing ${selector}`);
  const body = source.slice(start, source.indexOf("}", start));
  const found: Record<string, string> = {};
  for (const match of body.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    const name = match[1];
    const raw = match[2];
    if (name === undefined || raw === undefined) continue;
    found[name] = raw.trim();
  }
  return found;
}

function resolve(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  const value = (name: string, seen: string[]): string => {
    if (out[name]) return out[name];
    const declared = raw[name];
    if (!declared) throw new Error(`missing ${name}`);
    const ref = declared.match(/^var\((--[a-z0-9-]+)\)$/);
    if (!ref) return declared;
    const next = ref[1];
    if (next === undefined || seen.includes(name)) throw new Error(`cycle at ${name}`);
    return value(next, [...seen, name]);
  };
  for (const name of Object.keys(raw)) out[name] = value(name, []);
  return out;
}

const light = resolve(block(tokens, ':root, [data-theme="light"]'));
const dark = resolve(block(tokens, '[data-theme="dark"]'));

function channel(hex: string, index: number): number {
  const value = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function paint(theme: Record<string, string>, foreground: string, background: string): number {
  const fg = theme[foreground];
  const bg = theme[background];
  if (!fg?.startsWith("#") || !bg?.startsWith("#")) throw new Error(`${foreground} on ${background} is not a hex pair`);
  return contrast(fg, bg);
}

const text: [string, string, string][] = [
  ["body", "--ink", "--surface"],
  ["cards", "--ink", "--surface-raised"],
  ["links", "--link", "--surface"],
  ["links in a card", "--link", "--surface-raised"],
  ["rejected status", "--carminio", "--carminio-soft"],
  ["verified status", "--on-menta", "--menta"],
  ["primary button and skip link", "--on-action", "--action"],
  ["callout and search hover", "--ink", "--rosa-soft"],
  ["current navigation item", "--link", "--rosa-soft"],
  ["sidebar text", "--ink", "--surface-sunken"],
  ["code comments and sidebar labels", "--ink-muted", "--surface-sunken"],
  ["sidebar pages", "--ink-muted", "--surface-sunken"],
  ["search results and code headings", "--ink-muted", "--surface-raised"],
  ["empty table of contents", "--ink-muted", "--surface"],
  ["GET and code", "--ink", "--surface-sunken"],
  ["write method badge", "--fucsia", "--rosa-soft"],
  ["delete method badge", "--carminio", "--carminio-soft"],
  ["filter placeholder", "--ink-muted", "--surface-raised"],
  ["filter count and group intro", "--ink-muted", "--surface"],
  ["verified notice", "--menta-strong", "--menta-soft"],
  ["valid-time label", "--surface", "--ink"],
];

const ui: [string, string, string][] = [
  ["focus ring", "--focus", "--surface"],
  ["search and copy focus", "--focus", "--surface-raised"],
  ["sidebar and code focus", "--focus", "--surface-sunken"],
  ["border", "--line-strong", "--surface-raised"],
  ["selected theme", "--fucsia", "--rosa-soft"],
  ["selection check", "--on-rosa", "--rosa"],
];

describe("contrast of the paints the docs use", () => {
  for (const theme of [
    ["light", light],
    ["dark", dark],
  ] as const) {
    const [name, colors] = theme;
    it(`keeps text at 4.5:1 in the ${name} theme`, () => {
      const short = text.flatMap(([label, fg, bg]) => (paint(colors, fg, bg) >= 4.5 ? [] : [`${label}: ${paint(colors, fg, bg).toFixed(2)}`]));
      expect(short).toEqual([]);
    });
    it(`keeps boundaries at 3:1 in the ${name} theme`, () => {
      const short = ui.flatMap(([label, fg, bg]) => (paint(colors, fg, bg) >= 3 ? [] : [`${label}: ${paint(colors, fg, bg).toFixed(2)}`]));
      expect(short).toEqual([]);
    });
  }

  it("uses theme tokens instead of fixed colours, including in terminals", () => {
    expect(docs).not.toMatch(/#[0-9a-fA-F]{3,8}|\brgba?\(/i);
  });

  it("keeps verification colours off code, decorations and HTTP methods", () => {
    for (const [, selectors, declarations] of docs.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\.docs-(?:term|code|tok|method)|\.sc-(?:tl|key|tick|term)/.test(selectors ?? "")) {
        expect(declarations, selectors).not.toMatch(/--(?:on-)?menta\b/);
      }
    }
  });

  it("shows keyboard focus on the visible mobile menu label and keeps search focus", () => {
    expect(docs).toMatch(/\.docs-nav-check:focus-visible\s*~\s*\.docs-topbar\s+\.docs-nav-toggle\s*\{[^}]*outline: 2px solid var\(--focus\)/);
    expect(docs).not.toMatch(/\.docs-search input:focus(?:-visible)?\s*\{[^}]*outline:\s*(?:none|0)/);
  });
});
