import { USE_CASE_ID, USE_CASE_TITLE } from "../components/use-case/model";
import { pageLinks, socialMeta } from "../discovery";
import reference from "../generated/openapi.json";
import { ApiOperationDetail } from "../openapi/ApiReference";
import type { ApiReferenceData } from "../openapi/model";
import { groupUrl, operationUrl, pager } from "../openapi/navigation";
import { ServerLicense } from "../openapi/ServerLicense";
import { DocsShell, type TocItem } from "../shell/DocsShell";
import { source } from "../source";

const toc: TocItem[] = [
  { title: USE_CASE_TITLE, url: `#${USE_CASE_ID}`, depth: 2 },
  { title: "What the call does", url: "#call", depth: 2 },
  { title: "Auth and role", url: "#auth", depth: 2 },
  { title: "Parameters", url: "#parameters", depth: 2 },
  { title: "Body", url: "#body", depth: 2 },
  { title: "Responses", url: "#responses", depth: 2 },
  { title: "curl", url: "#curl", depth: 2 },
  { title: "License", url: "#license", depth: 2 },
];

export function loader({ params }: { params: { operationId?: string } }) {
  const { groups, operations } = reference as ApiReferenceData;
  const operation = operations.find((item) => item.operationId === params.operationId);
  const group = groups.find((item) => item.id === operation?.group);
  if (!operation || !group) throw new Response("Not found", { status: 404 });
  return { operation, group, ...pager(operations, operation.operationId) };
}

type LoaderData = ReturnType<typeof loader>;

export function meta({ loaderData }: { loaderData: LoaderData | undefined }) {
  if (!loaderData) return [{ title: "Not found | ipso docs" }];
  const { operation } = loaderData;
  return [
    { title: `${operation.summary} | ipso docs` },
    { name: "description", content: `${operation.method.toUpperCase()} ${operation.path}` },
    ...socialMeta(`/reference/api/${operation.operationId}`, operation.summary, `${operation.method.toUpperCase()} ${operation.path}`),
    ...pageLinks(`/reference/api/${operation.operationId}`),
  ];
}

export default function ApiOperationPage({ loaderData }: { loaderData: LoaderData }) {
  const { operation, group, previous, next } = loaderData;
  return (
    <DocsShell
      title={operation.summary}
      url={operationUrl(operation)}
      tree={source.pageTree}
      toc={toc}
      crumbs={[{ label: group.title, href: groupUrl(group) }]}
      previous={previous}
      next={next}
    >
      <ApiOperationDetail operation={operation} group={group} />
      <ServerLicense />
    </DocsShell>
  );
}
