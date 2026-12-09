import type { IndexedPage } from "./search";

const SITE = "https://docs.ipsoplatform.io";

export function llmsIndex(pages: IndexedPage[], origin = SITE): string {
  const lines = [
    "# ipso",
    "",
    "> Verifiable decisions for AI agents.",
    "",
    "## Docs",
    "",
  ];
  for (const page of pages) {
    const description = page.description ? `: ${page.description}` : "";
    lines.push(`- [${page.title}](${origin}${page.url})${description}`);
  }
  return `${lines.join("\n")}\n`;
}

export function llmsFull(pages: IndexedPage[]): string {
  return `${pages.map((page) => `# ${page.title}\n\nSource: ${SITE}${page.url}\n\n${page.markdown}`).join("\n\n")}\n`;
}
