import { normalizedPath } from "./discovery";
import { pageMarkdown } from "./llms";
import { prefersMarkdown } from "./negotiate";
import type { IndexedPage } from "./search";

export function requestedPage(pages: IndexedPage[], request: Request): IndexedPage | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const path = normalizedPath(new URL(request.url).pathname);
  return pages.find((item) => item.url === path);
}

export function markdownResponse(page: IndexedPage | undefined, request: Request): Response | null {
  if (!page) return null;
  if (!prefersMarkdown(request.headers.get("accept"))) return null;
  return new Response(request.method === "HEAD" ? null : pageMarkdown(page), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
