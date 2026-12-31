export function cleanMarkdown(source: string): string {
  const lines = normalizeNewlines(source).split("\n");
  let body = lines;
  if (lines[0] === "---") {
    const end = lines.findIndex((line, index) => index > 0 && line === "---");
    if (end > 0) body = lines.slice(end + 1);
  }
  const out: string[] = [];
  let fence: Fence | null = null;
  for (const line of body) {
    const next = stepFence(line, fence);
    fence = next.fence;
    if (!fence && !next.marker && /^<\/?[A-Z][A-Za-z0-9]*(\s|\/?>)/.test(line.trim())) continue;
    // The words after the language are for scripts/run-commands.mjs, not for the reader.
    out.push(fence && next.opened ? line.replace(/^(\s*[`~]{3,}\S*).*$/, "$1") : line);
  }
  return `${out
    .join("\n")
    .replace(/^\n+/, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/<code>\{("(?:\\.|[^"\\])*")\}<\/code>/g, (_match, json: string) => {
      try {
        const value = JSON.parse(json) as string;
        const longest = value.match(/`+/g)?.reduce((max, run) => Math.max(max, run.length), 0) ?? 0;
        const ticks = "`".repeat(Math.max(1, longest + 1));
        const needsPad = value.startsWith("`") || value.endsWith("`") || value.startsWith(" ") || value.endsWith(" ");
        return needsPad ? `${ticks} ${value} ${ticks}` : `${ticks}${value}${ticks}`;
      } catch {
        return _match;
      }
    })
    .replace(/&#123;/g, "{")
    .replace(/&#60;/g, "<")
    .replace(/\\\{/g, "{")
    .replace(/\\</g, "<")
    .replace(/\\(import|export)\b/g, "$1")
    .trim()}\n`;
}

export function pageUrl(relativePath: string): string {
  const without = relativePath.replace(/\.mdx$/, "").replace(/(^|\/)index$/, "");
  if (without === "" || without === "/") return "/";
  return `/${without.replace(/^\//, "").replace(/\/$/, "")}`;
}

export interface WrappedDoc {
  title: string;
  description: string;
  body: string;
}

export interface DocLinkContext {
  sourcePath: string;
  repository: string;
  commit: string;
  pages: ReadonlyMap<string, string>;
  /** Only local images selected for this guide are published. */
  image?: (href: string) => string;
  preface?: string;
  /** License text that follows the page, so the chapters stay first. */
  closing?: string;
  /** What the page is for. The first paragraph tells a case, so it can't describe the page. */
  description?: string;
}

function plainText(value: string): string {
  return value
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`+/g, "")
    .replace(/\*\*|__|\*|_/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function blurb(value: string): string {
  const flat = plainText(value);
  if (flat.length <= 180) return flat;
  const cut = flat.slice(0, 180);
  const space = cut.lastIndexOf(" ");
  let short = (space > 80 ? cut.slice(0, space) : cut).trim();
  const open = short.lastIndexOf("[");
  const close = short.lastIndexOf("]");
  if (open > close) short = short.slice(0, open).trim();
  return short.replace(/[[(:]$/, "").trim();
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function fence(source: string): string {
  const longest = source.match(/`+/g)?.reduce((max, run) => Math.max(max, run.length), 0) ?? 0;
  const ticks = "`".repeat(Math.max(3, longest + 1));
  return `${ticks}markdown\n${source.replace(/\n$/, "")}\n${ticks}`;
}

function normalizeNewlines(source: string): string {
  return source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export function wrapMarkdown(source: string, mode: "doc" | "example", links?: DocLinkContext): string {
  const text = normalizeNewlines(source);
  if (mode === "example") {
    const titleLine = text.match(/^title:\s*(.+)$/m);
    const title = titleLine?.[1] ? unquote(titleLine[1]) : "Example";
    const wrapped: WrappedDoc = {
      title,
      description: title,
      body: `${fence(text)}\n`,
    };
    return frontmatter(wrapped);
  }
  const lines = text.split("\n");
  let start = 0;
  let title = "Untitled";
  if (lines[0] === "---") {
    const end = lines.findIndex((line, index) => index > 0 && line === "---");
    if (end > 0) {
      const titleLine = lines.slice(1, end).join("\n").match(/^title:\s*(.+)$/m);
      if (titleLine?.[1]) title = unquote(titleLine[1]);
      start = end + 1;
    }
  }
  while (start < lines.length && lines[start]?.trim() === "") start += 1;
  if (lines[start]?.startsWith("# ")) {
    title = lines[start]?.slice(2).trim() || title;
    start += 1;
  }
  const rest = lines.slice(start).join("\n").replace(/^\n+/, "");
  const linked = links ? rewriteDocLinks(rest, links) : rest;
  const paragraph = linked
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith("#") && !block.startsWith("|") && !block.startsWith("```") && !block.startsWith(">") && !block.startsWith("-") && !block.startsWith("<!--"));
  const description = links?.description ?? blurb(paragraph ?? title);
  const preface = links?.preface ? `${links.preface.trim()}\n\n` : "";
  const closing = links?.closing ? `\n\n${links.closing.trim()}\n` : "";
  return frontmatter({ title, description, body: `${escapeMdx(`${preface}${linked}${closing}`).trim()}\n` });
}

function escapePlain(text: string): string {
  return text.replace(/\\?\{/g, "&#123;").replace(/\\?</g, "&#60;");
}

function neutralizeEsm(line: string): string {
  return line.replace(/^( {0,3})(import|export)\b/, "$1\\$2");
}

function isEscaped(source: string, index: number): boolean {
  let count = 0;
  for (let cursor = index - 1; cursor >= 0 && source[cursor] === "\\"; cursor -= 1) count += 1;
  return count % 2 === 1;
}

function codeSpanClose(source: string, from: number, length: number): number {
  for (let index = from; index < source.length; index += 1) {
    if (source[index] !== "`") continue;
    let end = index;
    while (end < source.length && source[end] === "`") end += 1;
    if (end - index === length) return index;
    index = end - 1;
  }
  return -1;
}

function nextBareTick(line: string, from: number): number {
  for (let cursor = from; cursor < line.length; cursor += 1) {
    if (line[cursor] === "`" && !isEscaped(line, cursor)) return cursor;
  }
  return -1;
}

function renderSpan(ticks: string, content: string): string {
  if (!/[{<]/.test(content)) return `${ticks}${content}${ticks}`;
  const json = JSON.stringify(content).replaceAll("`", "\\u0060");
  return `<code>{${json}}</code>`;
}

/** Inline code with { or < becomes a safe JSX <code> string. Everything else outside fences is entity-encoded. */
function escapeLine(line: string): string {
  let out = "";
  let index = 0;
  while (index < line.length) {
    if (line[index] === "`" && !isEscaped(line, index)) {
      const start = index;
      while (index < line.length && line[index] === "`") index += 1;
      const length = index - start;
      const end = codeSpanClose(line, index, length);
      if (end === -1) {
        out += "&#96;".repeat(length);
        continue;
      }
      out += renderSpan(line.slice(start, index), line.slice(index, end));
      index = end + length;
      continue;
    }
    const next = nextBareTick(line, index);
    const chunk = line.slice(index, next === -1 ? line.length : next);
    out += escapePlain(neutralizeEsm(chunk));
    index = next === -1 ? line.length : next;
  }
  return out;
}

function escapeProse(source: string): string {
  return source.split("\n").map(escapeLine).join("\n");
}

interface Fence {
  char: "`" | "~";
  length: number;
}

function openingFence(line: string): Fence | null {
  const match = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
  if (!match) return null;
  const marker = match[2] ?? "";
  const info = match[3] ?? "";
  const char = marker[0];
  if (char !== "`" && char !== "~") return null;
  if (char === "`" && info.includes("`")) return null;
  return { char, length: marker.length };
}

function closingFence(line: string, open: Fence): boolean {
  const match = /^[ \t]*(`+|~+)[ \t]*$/.exec(line);
  if (!match) return false;
  const marker = match[1] ?? "";
  return marker[0] === open.char && marker.length >= open.length;
}

function stepFence(line: string, open: Fence | null): { fence: Fence | null; marker: boolean; opened: boolean } {
  if (open) return { fence: closingFence(line, open) ? null : open, marker: true, opened: false };
  const next = openingFence(line);
  return { fence: next, marker: next !== null, opened: next !== null };
}

/** Synced prose is Markdown, not MDX. Escape tags, expressions, and ESM outside real fences. */
export function escapeMdx(body: string): string {
  const lines = normalizeNewlines(body).split("\n");
  const out: string[] = [];
  let fence: Fence | null = null;
  let comment = false;
  let prose: string[] = [];
  const flush = () => {
    if (prose.length === 0) return;
    out.push(escapeProse(prose.join("\n")));
    prose = [];
  };
  for (const line of lines) {
    const next = stepFence(line, fence);
    if (next.marker) {
      flush();
      fence = next.fence;
      out.push(line);
      comment = false;
      continue;
    }
    fence = next.fence;
    let text = line;
    if (comment) {
      const end = text.indexOf("-->");
      if (end === -1) continue;
      text = text.slice(end + 3);
      comment = false;
    }
    text = text.replace(/<!--[\s\S]*?-->/g, "");
    if (text.includes("<!--")) {
      comment = true;
      text = text.slice(0, text.indexOf("<!--"));
    }
    prose.push(text);
  }
  flush();
  return out.join("\n");
}

function resolvePath(sourcePath: string, href: string): string {
  const dir = sourcePath.split("/").slice(0, -1);
  const stack = [...dir];
  for (const part of href.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(decodeURIComponent(part));
  }
  return stack.join("/");
}

function decodeFully(value: string): string {
  let current = value;
  for (let step = 0; step < 4; step += 1) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

function pathHasTraversal(path: string): boolean {
  return decodeFully(path).split(/[/\\]/).includes("..");
}

function ipv4MappedHost(host: string): string | null {
  const dotted = host.match(/^::ffff:((?:\d{1,3}\.){3}\d{1,3})$/i);
  if (dotted?.[1]) return dotted[1];
  const hex = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (!hex?.[1] || !hex[2]) return null;
  const high = Number.parseInt(hex[1], 16);
  const low = Number.parseInt(hex[2], 16);
  if (Number.isNaN(high) || Number.isNaN(low)) return null;
  return `${(high >> 8) & 255}.${high & 255}.${(low >> 8) & 255}.${low & 255}`;
}

function isPrivateOrLoopbackHost(host: string): boolean {
  const normalized = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (normalized === "localhost" || normalized === "::1" || normalized.endsWith(".local")) return true;
  const mapped = ipv4MappedHost(normalized);
  const candidate = mapped ?? normalized;
  if (/^127\./.test(candidate)) return true;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|169\.254\.)/.test(candidate)) return true;
  return false;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed === "" || trimmed.startsWith("#") || trimmed.startsWith("mailto:")) return true;
  if (/^(file|data|javascript|vbscript):/i.test(trimmed)) return false;
  if (trimmed.startsWith("//")) return false;
  if (trimmed.startsWith("/")) {
    const path = trimmed.split(/[?#]/, 1)[0] ?? trimmed;
    return !pathHasTraversal(path);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return !isPrivateOrLoopbackHost(url.hostname);
    } catch {
      return false;
    }
  }
  return true;
}

export function resolveDocHref(href: string, links: DocLinkContext): string {
  if (!isSafeHref(href)) return "#";
  if (href.startsWith("https://") || href.startsWith("http://") || href.startsWith("mailto:") || href.startsWith("#") || href.startsWith("/")) return href;
  const hashAt = href.indexOf("#");
  const path = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  if (path === "") return href;
  const resolved = resolvePath(links.sourcePath, path);
  if (resolved.split("/").includes("..")) return "#";
  // A guide links the source of a site page, so the link opens on GitHub too.
  const written = links.repository === "ipsofacto-io/ipso" && /^docs-site\/content\/docs\/(.+\.mdx)$/.exec(resolved)?.[1];
  const page = links.pages.get(resolved) ?? (written ? pageUrl(written) : undefined);
  if (page) return `${page}${hash}`;
  if (resolved === "api/openapi.yaml" || resolved.endsWith("/api/openapi.yaml")) return `/reference/api${hash}`;
  const kind = /\.[A-Za-z0-9]+$/.test(resolved) ? "blob" : "tree";
  const encoded = resolved.split("/").map((part) => encodeURIComponent(part)).join("/");
  return `https://github.com/${links.repository}/${kind}/${links.commit}/${encoded}${hash}`;
}

function rewriteChunk(chunk: string, links: DocLinkContext): string {
  return chunk.replace(/(!?\[[^\]]*])\(([^)\s]+)\)/g, (match, label: string, href: string) => {
    if (label.startsWith("!")) {
      const alt = label.slice(2, -1).trim();
      if (!isSafeHref(href) || !links.image) return alt || "image";
      if (!alt) throw new Error(`Missing diagram description in ${links.sourcePath}`);
      return `${label}(${links.image(href)})`;
    }
    if (!isSafeHref(href)) return `${label}(#)`;
    const resolved = resolveDocHref(href, links);
    return resolved === href ? match : `${label}(${resolved})`;
  });
}

function rewriteLine(line: string, links: DocLinkContext): string {
  const definition = /^(\s*\[([^\]]+)\]:\s*)(\S+)(.*)$/.exec(line);
  if (definition) {
    const prefix = definition[1] ?? "";
    const target = definition[3] ?? "";
    const rest = definition[4] ?? "";
    if (!isSafeHref(target)) return `${prefix}#${rest}`;
    const resolved = resolveDocHref(target, links);
    return resolved === target ? line : `${prefix}${resolved}${rest}`;
  }
  return rewriteChunk(line, links);
}

export function rewriteDocLinks(body: string, links: DocLinkContext): string {
  const lines = body.split("\n");
  const out: string[] = [];
  let fence: Fence | null = null;
  for (const line of lines) {
    const next = stepFence(line, fence);
    fence = next.fence;
    out.push(next.marker || fence ? line : rewriteLine(line, links));
  }
  return out.join("\n");
}

function frontmatter(doc: WrappedDoc): string {
  return `---\ntitle: ${JSON.stringify(doc.title)}\ndescription: ${JSON.stringify(doc.description)}\n---\n\n${doc.body}`;
}
