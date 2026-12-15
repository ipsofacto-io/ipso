import contentIndex from "../generated/content-index.json";
import { llmsIndex } from "../llms";

export function loader() {
  return new Response(llmsIndex(contentIndex.pages), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
