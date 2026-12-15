import contentIndex from "../generated/content-index.json";
import { searchMarkdown } from "../search";

export async function loader({ request }: { request: Request }) {
  const term = new URL(request.url).searchParams.get("q") ?? "";
  const body = await searchMarkdown(contentIndex.pages, term);
  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}
