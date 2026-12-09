interface AcceptPart {
  type: string;
  q: number;
}

function parts(accept: string): AcceptPart[] {
  return accept.split(",").flatMap((raw) => {
    const [typeRaw, ...params] = raw.split(";");
    const type = typeRaw?.trim().toLowerCase() ?? "";
    if (!type) return [];
    const qParam = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    return [{ type, q: Number.isFinite(q) ? q : 0 }];
  });
}

/** True when text/markdown is present and not outranked by text/html. */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const parsed = parts(accept);
  const markdown = parsed.find((part) => part.type === "text/markdown");
  if (!markdown || markdown.q <= 0) return false;
  const html = parsed.find((part) => part.type === "text/html");
  if (!html) return true;
  return markdown.q >= html.q;
}
