import { describe, expect, it } from "vitest";

import { addDiscoveryHeaders, docsUrl } from "./discovery";
import contentIndex from "./generated/content-index.json";
import { prefersMarkdown } from "./negotiate";
import { markdownResponse, requestedPage } from "./markdown-response";
import { llmsFull, llmsIndex } from "./llms";
import { loader as agentSearch } from "./routes/agent-search";
import { loader as robots } from "./routes/robots";
import { loader as sitemap } from "./routes/sitemap";
import { searchMarkdown, searchPages, type IndexedPage } from "./search";
import { applySecurityHeaders } from "./security";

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

  it("returns the title, canonical source and intact body only for indexed reads", async () => {
    const url = "https://preview.example/tutorials/quickstart/?campaign=demo";
    const headers = { accept: "text/markdown" };
    const negotiate = (request: Request) => markdownResponse(requestedPage(pages, request), request);
    const response = negotiate(new Request(url, { headers }));
    expect(response?.headers.get("content-type")).toContain("text/markdown");
    expect(await response?.text()).toBe("# Five-minute quickstart\n\nSource: https://docs.ipsoplatform.io/tutorials/quickstart\n\nRun ipso check after init.\n");
    expect(negotiate(new Request("https://docs.ipsoplatform.io/api/search", { headers }))).toBeNull();
    expect(negotiate(new Request(url, { headers: { accept: "text/html" } }))).toBeNull();
    expect(negotiate(new Request(url, { headers, method: "POST" }))).toBeNull();
    expect(negotiate(new Request(url, { headers, method: "HEAD" }))?.body).toBeNull();
  });
});

describe("docs discovery", () => {
  it("links both entry points to searchable evaluation guides and keeps the EDR archive", async () => {
    const docs = contentIndex.pages;
    const byUrl = new Map(docs.map((page) => [page.url, page.markdown]));
    const index = llmsIndex(docs);
    for (const [slug, term] of [["adr-to-edr", "recordEntry"], ["architecture", "offline"], ["alternatives", "Archgate"]]) {
      const url = `/explanation/${slug}`;
      for (const entry of ["/", "/explanation"]) expect(byUrl.get(entry)).toContain(`](${url})`);
      expect(index).toContain(docsUrl(url));
      expect((await searchPages(docs, term)).map((hit) => hit.url)).toContain(url);
    }
    for (const version of ["1.2", "1.1", "1.0", "0.2"]) {
      expect(byUrl.has(`/reference/edr/v${version}`)).toBe(true);
      expect(byUrl.get("/reference/edr/schemas")).toContain(`/schema/edr-v${version}.schema.json`);
    }
  });

  it("keeps CSP, Vary and existing links while advertising both representations and search", () => {
    const nonce = "abcdefghijklmnopqrstuvwx";
    const response = applySecurityHeaders(new Response(null, { headers: { Vary: "Origin", Link: "</font>; rel=preload" } }), nonce);
    addDiscoveryHeaders(response.headers, "//reference//api/resolve/?query=test#example");
    expect(response.headers.get("content-security-policy")).toContain(`'nonce-${nonce}'`);
    expect(response.headers.get("vary")).toBe("Origin, Accept");
    expect(response.headers.get("content-signal")).toBe("search=yes, ai-input=yes, ai-train=no");
    const links = response.headers.get("link");
    expect(links).toContain("</font>; rel=preload");
    expect(links).toContain('<https://docs.ipsoplatform.io/reference/api/resolve>; rel="canonical"');
    expect(links).toContain('rel="alternate"; type="text/markdown"');
    expect(links).toContain('<https://docs.ipsoplatform.io/.well-known/search>; rel="search"');
    expect(links).toContain("/llms.txt");
    expect(links).toContain("/llms-full.txt");
    expect(docsUrl("/")).toBe("https://docs.ipsoplatform.io/");
  });

  it("lists all indexed docs and API operations in the sitemap and declares crawler preferences", async () => {
    const rules = await robots().text();
    expect(rules).toContain("User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /");
    expect(rules).toContain("Sitemap: https://docs.ipsoplatform.io/sitemap.xml");
    const response = sitemap();
    expect(response.headers.get("content-type")).toContain("application/xml");
    const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
    const locations = Array.from(xml.querySelectorAll("loc"), (element) => element.textContent);
    expect(locations).toEqual(contentIndex.pages.map((page) => docsUrl(page.url)));
    expect(locations).toContain("https://docs.ipsoplatform.io/reference/api/resolve");
  });
});

describe("search and llms", () => {
  it("finds a page by title", async () => {
    const hits = await searchPages(pages, "quickstart");
    expect(hits).toEqual([{ url: "/tutorials/quickstart", title: "Five-minute quickstart", description: "Install and check" }]);
    expect(await searchPages(pages, "q")).toEqual([]);
    const capped = await searchPages(pages, `quickstart ${"x".repeat(200)}`);
    expect(capped.map((hit) => hit.url)).toContain("/tutorials/quickstart");
    const long = `${"intro ".repeat(900)}Crockford base32`;
    const later = await searchPages([{ url: "/reference/edr/v1.1", title: "EDR", description: "Spec", markdown: long }], "Crockford");
    expect(later.map((hit) => hit.url)).toEqual(["/reference/edr/v1.1"]);
  });

  it("provides search usage without a query, and does not echo arbitrary terms", async () => {
    const request = new Request("https://preview.example/.well-known/search?q=");
    const response = await agentSearch({ request });
    expect(response.headers.get("content-type")).toContain("text/markdown");
    expect(await response.text()).toContain("GET https://docs.ipsoplatform.io/.well-known/search?q=quickstart");
    const none = await searchMarkdown(pages, "zzzzzzzzzzzzzz");
    expect(none).toContain("No results");
    expect(none).not.toContain("zzzzzzzzzzzzzz");
  });

  it("returns bounded excerpts from matching chunks with one citation per page", async () => {
    const markdown = `${"intro ".repeat(900)}Crockford \`base32\` [example](/example) ${"text ".repeat(100)}Crockford`;
    const docs = Array.from({ length: 12 }, (_, i) => ({ ...pages[0], url: `/tutorials/${i}`, markdown }));
    const results = await searchMarkdown(docs, "Crockford");
    const sources = results.match(/https:\/\/docs\.ipsoplatform\.io\/tutorials\/\d+/g) ?? [];
    expect(sources).toHaveLength(8);
    expect(new Set(sources).size).toBe(8);
    expect(results).toContain("Crockford base32 example");
    expect(results).not.toContain("/example");
    expect(results.length).toBeLessThan(3000);
  });

  it("lists every page and concatenates the bodies", () => {
    const index = llmsIndex(pages);
    expect(index).toContain("[Five-minute quickstart](https://docs.ipsoplatform.io/tutorials/quickstart)");
    expect(index).toContain("https://docs.ipsoplatform.io/.well-known/search?q=quickstart");
    expect(index).toContain("https://docs.ipsoplatform.io/llms-full.txt");
    expect(llmsFull(pages)).toContain("Run ipso check after init.");
    expect(llmsFull(pages)).toContain("Source: https://docs.ipsoplatform.io/reference/api/resolve");
  });
});
