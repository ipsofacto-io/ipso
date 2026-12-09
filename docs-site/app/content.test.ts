import { describe, expect, it } from "vitest";

import { prefersMarkdown } from "./negotiate";
import { markdownResponse } from "./markdown-response";
import { llmsFull, llmsIndex } from "./llms";
import { searchPages, type IndexedPage } from "./search";

const pages: IndexedPage[] = [
  { url: "/tutorials/quickstart", title: "Five-minute quickstart", description: "Install and check", markdown: "Run ipso check after init.\n" },
  { url: "/reference/api/resolve", title: "Resolve decisions", description: "POST /v1/resolve", markdown: "A check request names the repo.\n" },
];

describe("markdown negotiation", () => {
  it("prefers markdown only when it is not outranked", () => {
    expect(prefersMarkdown(null)).toBe(false);
    expect(prefersMarkdown("text/html")).toBe(false);
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/html, text/markdown;q=0.1")).toBe(false);
    expect(prefersMarkdown("text/markdown, text/html;q=0.8")).toBe(true);
  });

  it("returns the indexed page and skips the search route", () => {
    const response = markdownResponse(pages, new Request("https://docs.ipsoplatform.io/tutorials/quickstart", { headers: { accept: "text/markdown" } }));
    expect(response?.headers.get("content-type")).toContain("text/markdown");
    expect(markdownResponse(pages, new Request("https://docs.ipsoplatform.io/api/search", { headers: { accept: "text/markdown" } }))).toBeNull();
    expect(markdownResponse(pages, new Request("https://docs.ipsoplatform.io/tutorials/quickstart", { headers: { accept: "text/html" } }))).toBeNull();
  });
});

describe("search and llms", () => {
  it("finds a page by title", async () => {
    const hits = await searchPages(pages, "quickstart");
    expect(hits.map((hit) => hit.url)).toContain("/tutorials/quickstart");
    expect(await searchPages(pages, "q")).toEqual([]);
    const capped = await searchPages(pages, `quickstart ${"x".repeat(200)}`);
    expect(capped.map((hit) => hit.url)).toContain("/tutorials/quickstart");
    const long = `${"intro ".repeat(900)}Crockford base32`;
    const later = await searchPages([{ url: "/reference/edr/v1.1", title: "EDR", description: "Spec", markdown: long }], "Crockford");
    expect(later.map((hit) => hit.url)).toEqual(["/reference/edr/v1.1"]);
  });

  it("lists every page and concatenates the bodies", () => {
    const index = llmsIndex(pages, "https://docs.ipsoplatform.io");
    expect(index).toContain("[Five-minute quickstart](https://docs.ipsoplatform.io/tutorials/quickstart)");
    expect(llmsFull(pages)).toContain("Run ipso check after init.");
  });
});
