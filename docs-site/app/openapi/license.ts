export type LicenseBlock =
  | { kind: "title"; text: string }
  | { kind: "heading"; level: 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "link"; url: string }
  | { kind: "list"; items: string[] };

// The FSL text uses headings, paragraphs, and numbered lists only.
export function licenseBlocks(source: string): LicenseBlock[] {
  const blocks: LicenseBlock[] = [];
  for (const chunk of source.trim().split(/\n\s*\n/)) {
    const text = chunk.replace(/\s*\n\s*/g, " ").trim();
    const heading = /^(#{1,3}) (.+)$/.exec(text);
    if (heading) {
      const depth = heading[1].length;
      blocks.push(depth === 1 ? { kind: "title", text: heading[2] } : { kind: "heading", level: depth === 2 ? 3 : 4, text: heading[2] });
      continue;
    }
    const item = /^\d+\. (.+)$/.exec(text);
    if (item) {
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(item[1]);
      else blocks.push({ kind: "list", items: [item[1]] });
      continue;
    }
    if (/^https?:\/\/\S+$/.test(text)) {
      blocks.push({ kind: "link", url: text });
      continue;
    }
    blocks.push({ kind: "paragraph", text });
  }
  return blocks;
}
