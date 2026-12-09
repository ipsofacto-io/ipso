import contentIndex from "../generated/content-index.json";
import { llmsFull } from "../llms";

export function loader() {
  return new Response(llmsFull(contentIndex.pages), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
