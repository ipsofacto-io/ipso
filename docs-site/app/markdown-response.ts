import type { IndexedPage } from "./search";
import { prefersMarkdown } from "./negotiate";

export function markdownResponse(pages: IndexedPage[], request: Request): Response | null {
  if (!prefersMarkdown(request.headers.get("accept"))) return null;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/") || url.pathname === "/llms.txt" || url.pathname === "/llms-full.txt") return null;
  const page = pages.find((item) => item.url === url.pathname);
  if (!page) return null;
  return new Response(page.markdown, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
