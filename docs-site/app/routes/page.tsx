import { findNeighbour } from "fumadocs-core/page-tree";
import { useLoaderData } from "react-router";

import { guides } from "../components/diagrams/guides";
import type { Diagram } from "../components/diagrams/model";
import { reference } from "../components/diagrams/reference";
import { USE_CASE_TITLE } from "../components/use-case/model";
import { caseToc, pageCases } from "../components/use-case/pages";
import { PageCaseIntro } from "../components/use-case/UseCase";
import { pageLinks, socialMeta } from "../discovery";
import contentIndex from "../generated/content-index.json";
import { MdxContent } from "../mdx";
import { DocsShell, type Neighbour, type TocItem } from "../shell/DocsShell";
import { textOf } from "../shell/toc";
import { source } from "../source";

interface LoaderData {
  url: string;
  title: string;
  description: string;
  diagram?: Diagram;
}

function slugsFrom(url: string): string[] {
  if (url === "/") return [];
  return url.slice(1).split("/").filter(Boolean);
}

export function loader({ params }: { params: Record<string, string | undefined> }): LoaderData {
  const raw = params["*"] ?? "";
  const slugs = raw.split("/").filter(Boolean);
  const page = source.getPage(slugs);
  if (!page) throw new Response("Not found", { status: 404 });
  // A future sync can bring a shared figure with the guide. Prefer that revision's artwork.
  const supplement = guides[page.url] ?? reference[page.url];
  const shared = supplement && contentIndex.pages.find(({ url }) => url === page.url)?.markdown.includes("](/diagrams/");
  return {
    url: page.url,
    title: page.data.title,
    description: page.data.description ?? "",
    diagram: shared ? undefined : supplement,
  };
}

export function meta({ loaderData }: { loaderData: LoaderData | undefined }) {
  if (!loaderData) return [{ title: "Not found | ipso docs" }];
  return [
    { title: `${loaderData.title} | ipso docs` },
    { name: "description", content: loaderData.description },
    ...socialMeta(loaderData.url, loaderData.title, loaderData.description),
    ...pageLinks(loaderData.url),
  ];
}

function asNeighbour(item: { name: unknown; url: string } | undefined): Neighbour | undefined {
  if (!item) return undefined;
  return { name: typeof item.name === "string" ? item.name : "Page", url: item.url };
}

/** The chapter that ends the case: the solution of a guide, or the lookup of a reference page. */
function chapterAfterCase(toc: TocItem[]): string | undefined {
  const chapters = toc.filter((item) => item.depth === 2);
  const at = chapters.findIndex((item) => item.title === USE_CASE_TITLE);
  const chapter = at >= 0 ? chapters[at + 1] : chapters.find((item) => ["Solution", "How it works"].includes(item.title));
  return chapter?.url.slice(1);
}

export default function DocsPage() {
  const data = useLoaderData() as LoaderData;
  const page = source.getPage(slugsFrom(data.url));
  if (!page) return null;
  const neighbours = findNeighbour(source.pageTree, page.url);
  const pageCase = pageCases[page.url];
  const chapters: TocItem[] = page.data.toc.flatMap((item) => {
    const title = textOf(item.title).replace(/\s+/g, " ").trim();
    return title ? [{ title, url: item.url, depth: item.depth }] : [];
  });
  return (
    <DocsShell
      title={data.title}
      description={data.description}
      url={page.url}
      tree={source.pageTree}
      toc={[...caseToc(page.url), ...chapters]}
      previous={asNeighbour(neighbours.previous)}
      next={asNeighbour(neighbours.next)}
    >
      {pageCase ? <PageCaseIntro {...pageCase} /> : null}
      <MdxContent Content={page.data.body} diagram={data.diagram} figureBefore={pageCase ? undefined : chapterAfterCase(chapters)} />
    </DocsShell>
  );
}
