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

interface OramaHit {
  document?: {
    url?: string;
    title?: string;
    description?: string;
  };
}

type OramaDb = Awaited<ReturnType<typeof buildIndex>>;

const QUERY_MAX = 100;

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

export async function searchPages(pages: IndexedPage[], term: string, limit = 8): Promise<SearchHit[]> {
  const trimmed = term.trim().slice(0, QUERY_MAX);
  if (trimmed.length < 2) return [];
  const { search } = await import("@orama/orama");
  const db = await indexFor(pages);
  const found = await search(db, { term: trimmed, limit: limit * 4 });
  const hits = (found as { hits?: OramaHit[] }).hits ?? [];
  const seen = new Set<string>();
  const results: SearchHit[] = [];
  for (const hit of hits) {
    const document = hit.document;
    if (!document?.url || !document.title || seen.has(document.url)) continue;
    seen.add(document.url);
    results.push({ url: document.url, title: document.title, description: document.description ?? "" });
    if (results.length === limit) break;
  }
  return results;
}
