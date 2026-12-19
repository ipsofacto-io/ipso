import { docsUrl } from "./discovery";
import type { IndexedPage } from "./search";

export function llmsIndex(pages: IndexedPage[]): string {
  const lines = [
    "# ipso",
    "",
    "> Connect engineering decisions to checks that run locally and in CI.",
    "",
    "Request any page with `Accept: text/markdown` for its text and source URL.",
    "",
    `- [Search the docs](${docsUrl("/.well-known/search")}?q=quickstart): replace the \`q\` value with your search terms.`,
    `- [Full documentation](${docsUrl("/llms-full.txt")})`,
    "",
    "## Docs",
    "",
  ];
  for (const page of pages) {
    const description = page.description ? `: ${page.description}` : "";
    lines.push(`- [${page.title}](${docsUrl(page.url)})${description}`);
  }
  return `${lines.join("\n")}\n`;
}

export function pageMarkdown(page: IndexedPage): string {
  return `# ${page.title}\n\nSource: ${docsUrl(page.url)}\n\n${page.markdown}`;
}

export function llmsFull(pages: IndexedPage[]): string {
  return `${pages.map(pageMarkdown).join("\n\n")}\n`;
}
