import { findNeighbour } from "fumadocs-core/page-tree";

import { caseToc, pageCases } from "../components/use-case/pages";
import { PageCaseIntro } from "../components/use-case/UseCase";
import { pageLinks, socialMeta } from "../discovery";
import reference from "../generated/openapi.json";
import { ApiOperationList } from "../openapi/ApiReference";
import type { ApiReferenceData } from "../openapi/model";
import { listing } from "../openapi/navigation";
import { ServerLicense } from "../openapi/ServerLicense";
import { DocsShell, type TocItem } from "../shell/DocsShell";
import { source } from "../source";

export function loader() {
  const { groups, operations } = reference as ApiReferenceData;
  return { groups, operations: operations.map(listing) };
}

export function meta() {
  return [
    { title: "Control plane API | ipso docs" },
    { name: "description", content: "HTTP API of the ipso control plane." },
    ...socialMeta("/reference/api", "Control plane API", "HTTP API of the ipso control plane."),
    ...pageLinks("/reference/api"),
  ];
}

export default function ApiIndex({ loaderData }: { loaderData: ReturnType<typeof loader> }) {
  const { groups, operations } = loaderData;
  const neighbours = findNeighbour(source.pageTree, "/reference/api");
  const toc: TocItem[] = [...caseToc("/reference/api"), ...groups.map((group) => ({ title: group.title, url: `#${group.id}`, depth: 2 })), { title: "License", url: "#license", depth: 2 }];
  return (
    <DocsShell
      title="Control plane API"
      description="HTTP API of the ipso control plane."
      url="/reference/api"
      tree={source.pageTree}
      toc={toc}
      previous={neighbours.previous && typeof neighbours.previous.name === "string" ? { name: neighbours.previous.name, url: neighbours.previous.url } : undefined}
      next={neighbours.next && typeof neighbours.next.name === "string" ? { name: neighbours.next.name, url: neighbours.next.url } : undefined}
    >
      <PageCaseIntro {...pageCases["/reference/api"]!} />
      <ApiOperationList groups={groups} operations={operations} />
      <ServerLicense />
    </DocsShell>
  );
}
