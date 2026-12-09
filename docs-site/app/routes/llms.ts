import contentIndex from "../generated/content-index.json";
import { llmsIndex } from "../llms";

export function loader({ request }: { request: Request }) {
  const origin = new URL(request.url).origin;
  return new Response(llmsIndex(contentIndex.pages, origin), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
