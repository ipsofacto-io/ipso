import { findNeighbour } from "fumadocs-core/page-tree";

import { pageLinks, socialMeta } from "../discovery";
import operations from "../generated/openapi.json";
import { ApiReference } from "../openapi/ApiReference";
import { ServerLicense } from "../openapi/ServerLicense";
import { DocsShell } from "../shell/DocsShell";
import { source } from "../source";

export function meta() {
  return [
    { title: "Control plane API | ipso docs" },
    { name: "description", content: "HTTP API of the ipso control plane." },
    ...socialMeta("/reference/api", "Control plane API", "HTTP API of the ipso control plane."),
    ...pageLinks("/reference/api"),
  ];
}

export default function ApiIndex() {
  const neighbours = findNeighbour(source.pageTree, "/reference/api");
  return (
    <DocsShell
      title="Control plane API"
      description="HTTP API of the ipso control plane."
      url="/reference/api"
      tree={source.pageTree}
      previous={neighbours.previous && typeof neighbours.previous.name === "string" ? { name: neighbours.previous.name, url: neighbours.previous.url } : undefined}
      next={neighbours.next && typeof neighbours.next.name === "string" ? { name: neighbours.next.name, url: neighbours.next.url } : undefined}
    >
      <ServerLicense />
      <ApiReference operations={operations} />
    </DocsShell>
  );
}
