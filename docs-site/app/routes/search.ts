import contentIndex from "../generated/content-index.json";
import { searchPages } from "../search";

export async function loader({ request }: { request: Request }) {
  const term = new URL(request.url).searchParams.get("q") ?? "";
  const results = await searchPages(contentIndex.pages, term);
  return Response.json({ results });
}
