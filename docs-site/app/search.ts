import { docsUrl } from "./discovery";

export interface IndexedPage {
  url: string;
  title: string;
  description: string;
  markdown: string;
}

export interface SearchHit {
  url: string;
  title: string;
  description: string;
}

interface SearchDocument extends SearchHit {
  content: string;
}

type OramaDb = Awaited<ReturnType<typeof buildIndex>>;

const QUERY_MAX = 100;
const RESULT_LIMIT = 8;
const EXCERPT_LENGTH = 240;

let cachedPages: IndexedPage[] | null = null;
let cachedIndex: Promise<OramaDb> | null = null;

function pieces(markdown: string): string[] {
  const size = 3500;
  if (markdown.length <= size) return [markdown];
  const parts: string[] = [];
  let start = 0;
  while (start < markdown.length) {
    let end = Math.min(markdown.length, start + size);
    if (end < markdown.length) {
      const space = markdown.lastIndexOf(" ", end);
      if (space > start) end = space;
    }
    const piece = markdown.slice(start, end).trim();
    if (piece) parts.push(piece);
    if (end <= start) break;
    start = end;
  }
  return parts;
}

async function buildIndex(pages: IndexedPage[]) {
  const { create, insertMultiple } = await import("@orama/orama");
  const db = create({
    schema: {
      title: "string",
      description: "string",
      url: "string",
      content: "string",
    },
  });
  await insertMultiple(
    db,
    pages.flatMap((page) =>
      pieces(page.markdown).map((content) => ({
        title: page.title,
        description: page.description,
        url: page.url,
        content,
      })),
    ),
  );
  return db;
}

function indexFor(pages: IndexedPage[]): Promise<OramaDb> {
  if (cachedPages !== pages || !cachedIndex) {
    cachedPages = pages;
    cachedIndex = buildIndex(pages);
  }
  return cachedIndex;
}

function query(term: string): string {
  return term.trim().slice(0, QUERY_MAX);
}

async function searchDocuments(pages: IndexedPage[], term: string, limit: number): Promise<SearchDocument[]> {
  if (term.length < 2) return [];
  const { search } = await import("@orama/orama");
  const db = await indexFor(pages);
  const { hits } = await search(db, { term, limit: limit * 4 });
  const seen = new Set<string>();
  const results: SearchDocument[] = [];
  for (const hit of hits) {
    const document = hit.document;
    if (!document?.url || !document.title || seen.has(document.url)) continue;
    seen.add(document.url);
    results.push(document);
    if (results.length === limit) break;
  }
  return results;
}

export async function searchPages(pages: IndexedPage[], term: string, limit = RESULT_LIMIT): Promise<SearchHit[]> {
  const hits = await searchDocuments(pages, query(term), limit);
  return hits.map(({ url, title, description }) => ({ url, title, description }));
}

function inlineText(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(/[\\`*_[\]<>~|]/g, "\\$&");
}

function excerpt(hit: SearchDocument, term: string): string {
  const text = hit.content
    .replace(/^ *(`{3,}|~{3,}).*$/gm, "")
    .replace(/^ *#{1,6} +/gm, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const lower = text.toLowerCase();
  const phrase = term.toLowerCase();
  const match = [phrase, ...phrase.split(/\s+/)].find((word) => word.length >= 2 && lower.includes(word));
  if (!match) return inlineText((hit.description || text).slice(0, EXCERPT_LENGTH));
  const start = Math.max(0, lower.indexOf(match) - 80);
  const end = start + EXCERPT_LENGTH;
  return `${start ? "..." : ""}${inlineText(text.slice(start, end))}${end < text.length ? "..." : ""}`;
}

export async function searchMarkdown(pages: IndexedPage[], term: string): Promise<string> {
  const q = query(term);
  const lines = ["# ipso docs search", ""];
  if (q.length < 2) {
    lines.push(`Usage: GET ${docsUrl("/.well-known/search")}?q=quickstart`, "", `Use 2 to ${QUERY_MAX} characters. Returns up to ${RESULT_LIMIT} pages with excerpts.`, "");
  } else {
    const hits = await searchDocuments(pages, q, RESULT_LIMIT);
    if (!hits.length) lines.push("No results found.", "");
    for (const hit of hits) {
      lines.push(`## [${inlineText(hit.title)}](${docsUrl(hit.url)})`, "", excerpt(hit, q), "");
    }
  }
  return lines.join("\n");
}
