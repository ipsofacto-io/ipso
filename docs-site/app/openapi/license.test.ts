import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { licenseBlocks } from "./license";

describe("license blocks", () => {
  it("turns markdown headings, wrapped paragraphs, numbered lists, and bare URLs into blocks", () => {
    const blocks = licenseBlocks("# Title\n\n## Part\n\n### Clause\n\nOne line\nwrapped.\n\n1. first;\n\n2. second\n   wrapped.\n\nhttps://example.com/terms\n");
    expect(blocks).toEqual([
      { kind: "title", text: "Title" },
      { kind: "heading", level: 3, text: "Part" },
      { kind: "heading", level: 4, text: "Clause" },
      { kind: "paragraph", text: "One line wrapped." },
      { kind: "list", items: ["first;", "second wrapped."] },
      { kind: "link", url: "https://example.com/terms" },
    ]);
  });

  it("leaves no markdown markers in the pinned server license", () => {
    const source = readFileSync(join(process.cwd(), "content/synced/ipso-server/LICENSE"), "utf8");
    const text = licenseBlocks(source).flatMap((block) => (block.kind === "list" ? block.items : block.kind === "link" ? [block.url] : [block.text]));
    expect(text.filter((line) => /^(#|\d+\. )/.test(line))).toEqual([]);
    expect(text).toContain("FSL-1.1-ALv2");
  });
});
