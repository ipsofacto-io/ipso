import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import type { ApiOperation, ApiReferenceData } from "../app/openapi/model.ts";
import type { IndexedPage } from "../app/search.ts";
import { cleanMarkdown, pageUrl } from "./markdown.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = join(root, "content/docs");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith(".mdx")) out.push(full);
  }
  return out;
}

function frontmatter(source: string): { title: string; description: string; body: string } {
  const cleaned = cleanMarkdown(source);
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  const block = match?.[1] ?? "";
  const title = block.match(/^title:\s*(.+)$/m)?.[1] ?? '"Untitled"';
  const description = block.match(/^description:\s*(.+)$/m)?.[1] ?? '""';
  return {
    title: JSON.parse(title) as string,
    description: JSON.parse(description) as string,
    body: cleaned,
  };
}

function operationMarkdown(operation: ApiOperation): string {
  const lines = [
    operation.summary,
    "",
    `\`${operation.method.toUpperCase()} ${operation.path}\``,
    "",
    operation.description,
    "",
    `Auth: ${operation.auth}`,
    "",
    `Role: ${operation.role}`,
    "",
  ];
  if (operation.parameters.length > 0) {
    lines.push("Parameters:", "");
    for (const parameter of operation.parameters) {
      lines.push(`- \`${parameter.name}\` (${parameter.in}${parameter.required ? ", required" : ""}): ${parameter.description || parameter.schema}`);
    }
    lines.push("");
  }
  if (operation.body) lines.push(`Body: \`${operation.body}\``, "");
  if (operation.responses.length > 0) {
    lines.push("Responses:", "");
    for (const response of operation.responses) {
      lines.push(`- \`${response.status}\`: ${response.description}${response.schema ? ` (${response.schema})` : ""}`);
    }
    lines.push("");
  }
  lines.push("```bash", operation.curl, "```", "");
  return lines.join("\n");
}

const pages: IndexedPage[] = walk(docsDir).map((file) => {
  const source = readFileSync(file, "utf8");
  const doc = frontmatter(source);
  const url = pageUrl(relative(docsDir, file));
  return { url, title: doc.title, description: doc.description, markdown: doc.body };
});

const license = readFileSync(join(root, "content/synced/ipso-server/LICENSE"), "utf8").trim();
const notice = `Copyright 2026 Luca Bertelli.\n\nThis page is generated from a pinned copy of \`api/openapi.yaml\` in ipsofacto-io/ipso-server. It is licensed under the Functional Source License, Version 1.1, ALv2 Future License. It is not covered by the Apache-2.0 license of ipso. The terms are:\n\n${license}\n\n`;
const { groups, operations } = JSON.parse(readFileSync(join(root, "app/generated/openapi.json"), "utf8")) as ApiReferenceData;
const listing = groups.map((group) => {
  const items = operations.filter((operation) => operation.group === group.id).map((operation) => `- [\`${operation.method.toUpperCase()} ${operation.path}\`](/reference/api/${operation.operationId}): ${operation.summary}`);
  return [`## ${group.title}`, "", ...(group.description ? [group.description, ""] : []), ...items].join("\n");
});
for (const operation of operations) {
  pages.push({
    url: `/reference/api/${operation.operationId}`,
    title: operation.summary,
    description: `${operation.method.toUpperCase()} ${operation.path}`,
    markdown: `${notice}${operationMarkdown(operation)}`,
  });
}
pages.push({
  url: "/reference/api",
  title: "Control plane API",
  description: "HTTP API of the ipso control plane.",
  markdown: `${notice}${listing.join("\n\n")}\n`,
});
pages.sort((a, b) => a.url.localeCompare(b.url));

const target = join(root, "app/generated/content-index.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify({ pages }, null, 2)}\n`);
console.log(`content index: ${pages.length} pages`);
