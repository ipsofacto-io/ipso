import { pageLinks, socialMeta } from "../discovery";
import operations from "../generated/openapi.json";
import { ApiReference } from "../openapi/ApiReference";
import { ServerLicense } from "../openapi/ServerLicense";
import type { ApiOperation } from "../openapi/model";
import { DocsShell, type TocItem } from "../shell/DocsShell";
import { source } from "../source";

const toc: TocItem[] = [
  { title: "Auth and role", url: "#auth", depth: 2 },
  { title: "Parameters", url: "#parameters", depth: 2 },
  { title: "Body", url: "#body", depth: 2 },
  { title: "Responses", url: "#responses", depth: 2 },
  { title: "curl", url: "#curl", depth: 2 },
];

export function loader({ params }: { params: { operationId?: string } }) {
  const operation = (operations as ApiOperation[]).find((item) => item.operationId === params.operationId);
  if (!operation) throw new Response("Not found", { status: 404 });
  return operation;
}

export function meta({ loaderData }: { loaderData: ApiOperation | undefined }) {
  if (!loaderData) return [{ title: "Not found | ipso docs" }];
  return [
    { title: `${loaderData.summary} | ipso docs` },
    { name: "description", content: `${loaderData.method.toUpperCase()} ${loaderData.path}` },
    ...socialMeta(`/reference/api/${loaderData.operationId}`, loaderData.summary, `${loaderData.method.toUpperCase()} ${loaderData.path}`),
    ...pageLinks(`/reference/api/${loaderData.operationId}`),
  ];
}

export default function ApiOperationPage({ loaderData }: { loaderData: ApiOperation }) {
  return (
    <DocsShell title={loaderData.summary} description={`${loaderData.method.toUpperCase()} ${loaderData.path}`} url={`/reference/api/${loaderData.operationId}`} tree={source.pageTree} toc={toc}>
      <ServerLicense />
      <ApiReference operation={loaderData} />
    </DocsShell>
  );
}
